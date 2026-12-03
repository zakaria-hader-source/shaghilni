<?php
// ============================================================================
// شغلني (Shaghelny) — Shift Time Tracking, Earnings & Early Dismiss Actions
// ============================================================================

require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('../index.php');
}

$action = $_POST['action'] ?? '';
$user = requireAuth(null, '../login.php');
$pdo = getDB();
$redirectPath = '../' . dashboardPathForRole($user['role']);

function loadAuthorizedShift(PDO $pdo, int $shiftId, array $user): ?array {
    $stmt = $pdo->prepare("SELECT s.*, j.business_id, j.title, j.hourly_pay, b.business_name, w.first_name, w.last_name
        FROM shifts s
        JOIN job_posts j ON s.job_id = j.job_id
        JOIN businesses b ON j.business_id = b.business_id
        JOIN workers w ON s.worker_id = w.worker_id
        WHERE s.shift_id = ?");
    $stmt->execute([$shiftId]);
    $shift = $stmt->fetch();

    if (!$shift) {
        return null;
    }
    if ((int)$shift['worker_id'] !== $user['user_id'] && (int)$shift['business_id'] !== $user['user_id']) {
        return null;
    }
    return $shift;
}

function calculateShiftPay(?string $checkInTime, float $hourlyPay): array {
    $checkIn = $checkInTime ? new DateTime($checkInTime) : new DateTime();
    $now = new DateTime();
    $diffMinutes = max(15, ($now->getTimestamp() - $checkIn->getTimestamp()) / 60);
    $totalHours = round($diffMinutes / 60, 2);
    $totalPay = round($totalHours * $hourlyPay, 2);
    return [$totalHours, $totalPay];
}

// 1. CHECK-IN
if ($action === 'check_in') {
    $shiftId = (int)($_POST['shift_id'] ?? 0);
    $shift = loadAuthorizedShift($pdo, $shiftId, $user);

    if (!$shift || $shift['status'] !== 'upcoming') {
        setFlash('error', 'Shift cannot be checked in.');
        redirect($redirectPath);
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE shifts SET check_in_time = NOW(), status = 'in_progress' WHERE shift_id = ?")
            ->execute([$shiftId]);
        $pdo->prepare("UPDATE job_posts SET status = 'in_progress' WHERE job_id = ? AND status IN ('open', 'filled')")
            ->execute([$shift['job_id']]);

        $workerName = $shift['first_name'] . ' ' . $shift['last_name'];
        createNotification(
            $pdo,
            (int)$shift['business_id'],
            'Shift Started',
            "{$workerName} checked in for '{$shift['title']}'.",
            'shift_reminder'
        );

        $pdo->commit();
        setFlash('success', 'Checked in successfully! Shift timer is now running.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Error checking in: ' . $e->getMessage());
    }

    redirect($redirectPath);
}

// 2. NORMAL CHECK-OUT (Shift Completion + Daily Earnings Summary)
if ($action === 'check_out') {
    $shiftId = (int)($_POST['shift_id'] ?? 0);
    $shift = loadAuthorizedShift($pdo, $shiftId, $user);

    if (!$shift || $shift['status'] !== 'in_progress' || empty($shift['check_in_time'])) {
        setFlash('error', 'Shift must be in progress with a check-in time to check out.');
        redirect($redirectPath);
    }

    [$totalHours, $totalPay] = calculateShiftPay($shift['check_in_time'], (float)$shift['hourly_pay']);

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE shifts SET check_out_time = NOW(), status = 'completed', total_hours = ?, total_pay = ? WHERE shift_id = ?")
            ->execute([$totalHours, $totalPay, $shiftId]);

        $pdo->prepare("UPDATE workers SET total_completed_shifts = total_completed_shifts + 1 WHERE worker_id = ?")
            ->execute([$shift['worker_id']]);

        // If no more upcoming or in-progress shifts on a filled job, mark job completed
        $activeLeft = $pdo->prepare("SELECT COUNT(*) FROM shifts WHERE job_id = ? AND status IN ('upcoming', 'in_progress')");
        $activeLeft->execute([$shift['job_id']]);
        if ((int)$activeLeft->fetchColumn() === 0) {
            $pdo->prepare("UPDATE job_posts SET status = 'completed' WHERE job_id = ? AND status IN ('filled', 'in_progress')")
                ->execute([$shift['job_id']]);
        }

        $workerName = $shift['first_name'] . ' ' . $shift['last_name'];
        createNotification(
            $pdo,
            (int)$shift['worker_id'],
            'Shift Completed — Earnings Summary',
            "You completed '{$shift['title']}' at {$shift['business_name']}. Worked: {$totalHours} hrs | Earned: {$totalPay} JOD.",
            'shift_reminder'
        );
        createNotification(
            $pdo,
            (int)$shift['business_id'],
            'Shift Completed — Pay Summary',
            "{$workerName} completed '{$shift['title']}'. Worked: {$totalHours} hrs | Amount Owed: {$totalPay} JOD.",
            'shift_reminder'
        );

        $pdo->commit();
        setFlash('success', "Shift completed! Total: {$totalHours} hrs | Earnings: {$totalPay} JOD.");
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Error completing shift: ' . $e->getMessage());
    }

    redirect($redirectPath);
}

// 3. EARLY DISMISS (Permanent Non-Editable Record)
if ($action === 'early_dismiss') {
    $shiftId = (int)($_POST['shift_id'] ?? 0);
    $reason = trim($_POST['early_dismiss_reason'] ?? '');
    $notes = trim($_POST['early_dismiss_notes'] ?? '');

    $shift = loadAuthorizedShift($pdo, $shiftId, $user);
    if (!$shift || $shift['status'] !== 'in_progress') {
        setFlash('error', 'Only active in-progress shifts can be dismissed early.');
        redirect($redirectPath);
    }

    if (empty($reason)) {
        setFlash('error', 'You must select a reason for early dismiss.');
        redirect($redirectPath);
    }
    if ($reason === 'Other' && empty($notes)) {
        setFlash('error', 'Notes are required when selecting "Other" as the early dismiss reason.');
        redirect($redirectPath);
    }

    $endedBy = ($user['role'] === 'business') ? 'store' : 'worker';
    [$totalHours, $totalPay] = calculateShiftPay($shift['check_in_time'], (float)$shift['hourly_pay']);

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE shifts SET 
            check_out_time = NOW(),
            status = 'dismissed_early',
            total_hours = ?,
            total_pay = ?,
            ended_early_by = ?,
            early_dismiss_reason = ?,
            early_dismiss_notes = ?
            WHERE shift_id = ?")
            ->execute([$totalHours, $totalPay, $endedBy, $reason, $notes ?: null, $shiftId]);

        $otherUserId = ($endedBy === 'store') ? (int)$shift['worker_id'] : (int)$shift['business_id'];

        // Permanent uneditable record in reports for legal/dispute accountability
        $pdo->prepare("INSERT INTO reports (reporter_id, reported_id, shift_id, reason, details, status, admin_notes)
            VALUES (?, ?, ?, ?, ?, 'pending', 'Auto-logged permanent Early Dismiss record.')")
            ->execute([$user['user_id'], $otherUserId, $shiftId, $reason, $notes ?: 'No additional notes provided.']);

        createNotification(
            $pdo,
            $otherUserId,
            'Shift Dismissed Early Logged',
            "Shift '{$shift['title']}' was dismissed early by {$endedBy}. Reason: {$reason}. Pro-rated pay: {$totalPay} JOD ({$totalHours} hrs).",
            'early_dismiss'
        );

        $pdo->commit();
        setFlash('success', "Early dismiss recorded permanently. Pro-rated: {$totalHours} hrs | {$totalPay} JOD.");
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to record early dismiss: ' . $e->getMessage());
    }

    redirect($redirectPath);
}

// 4. MARK NO-SHOW (Store only)
if ($action === 'mark_no_show' && $user['role'] === 'business') {
    $shiftId = (int)($_POST['shift_id'] ?? 0);
    $shift = loadAuthorizedShift($pdo, $shiftId, $user);

    if (!$shift || $shift['status'] !== 'upcoming') {
        setFlash('error', 'Only upcoming shifts can be marked as no-show.');
        redirect($redirectPath);
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE shifts SET status = 'no_show' WHERE shift_id = ?")->execute([$shiftId]);
        createNotification(
            $pdo,
            (int)$shift['worker_id'],
            'Marked as No-Show',
            "{$shift['business_name']} marked your upcoming shift '{$shift['title']}' as No-Show.",
            'warning'
        );
        $pdo->commit();
        setFlash('success', 'Shift marked as No-Show.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to update shift: ' . $e->getMessage());
    }

    redirect($redirectPath);
}

redirect($redirectPath);
