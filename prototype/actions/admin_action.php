<?php
// ============================================================================
// شغلني (Shaghelny) — Reports, Notifications & Admin Actions
// ============================================================================

require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('../index.php');
}

$action = $_POST['action'] ?? '';
$user = requireAuth(null, '../login.php');
$pdo = getDB();

// 1. FILE A REPORT / DISPUTE (Worker or Store)
if ($action === 'file_report' && in_array($user['role'], ['worker', 'business'], true)) {
    $reportedId = (int)($_POST['reported_id'] ?? 0);
    $shiftId = !empty($_POST['shift_id']) ? (int)$_POST['shift_id'] : null;
    $reason = trim($_POST['reason'] ?? '');
    $details = trim($_POST['details'] ?? '');

    if ($reportedId <= 0 || $reportedId === $user['user_id'] || empty($reason)) {
        setFlash('error', 'Please select a valid report reason.');
        redirect('../' . dashboardPathForRole($user['role']));
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO reports (reporter_id, reported_id, shift_id, reason, details, status) VALUES (?, ?, ?, ?, ?, 'pending')")
            ->execute([$user['user_id'], $reportedId, $shiftId, $reason, $details ?: null]);

        // Notify admins
        $admins = $pdo->query("SELECT admin_id FROM admins")->fetchAll();
        foreach ($admins as $adm) {
            createNotification(
                $pdo,
                (int)$adm['admin_id'],
                'New User Report Filed',
                "{$user['display_name']} filed a report: {$reason}.",
                'system'
            );
        }

        $pdo->commit();
        setFlash('success', 'Your report has been submitted for admin review.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to file report: ' . $e->getMessage());
    }

    redirect('../' . dashboardPathForRole($user['role']));
}

// 2. MARK NOTIFICATION READ
if ($action === 'mark_notification_read') {
    $notifId = (int)($_POST['notification_id'] ?? 0);
    $pdo->prepare("UPDATE notifications SET is_read = TRUE WHERE notification_id = ? AND user_id = ?")
        ->execute([$notifId, $user['user_id']]);
    redirect('../notifications.php');
}

if ($action === 'mark_all_read') {
    $pdo->prepare("UPDATE notifications SET is_read = TRUE WHERE user_id = ?")
        ->execute([$user['user_id']]);
    setFlash('success', 'All notifications marked as read.');
    redirect('../notifications.php');
}

// === ADMIN ONLY ACTIONS BELOW ===
if ($user['role'] !== 'admin') {
    setFlash('error', 'Administrator access required.');
    redirect('../' . dashboardPathForRole($user['role']));
}

// 3. VERIFY / UNVERIFY STORE
if ($action === 'verify_store') {
    $businessId = (int)($_POST['business_id'] ?? 0);
    $verify = (int)($_POST['is_verified'] ?? 1) === 1 ? 1 : 0;

    $pdo->prepare("UPDATE businesses SET is_verified = ? WHERE business_id = ?")->execute([$verify, $businessId]);
    createNotification(
        $pdo,
        $businessId,
        $verify ? 'Store Account Verified!' : 'Store Verification Revoked',
        $verify ? 'An admin verified your store. You can now publish part-timer orders!' : 'Your store verification was revoked by an administrator.',
        'system'
    );

    setFlash('success', $verify ? 'Store approved and verified.' : 'Store verification revoked.');
    redirect('../admin_dashboard.php');
}

// 4. ACTIVATE / SUSPEND USER
if ($action === 'toggle_user_status') {
    $targetId = (int)($_POST['user_id'] ?? 0);
    $active = (int)($_POST['is_active'] ?? 1) === 1 ? 1 : 0;

    if ($targetId === $user['user_id']) {
        setFlash('error', 'You cannot suspend your own admin account.');
        redirect('../admin_dashboard.php');
    }

    $pdo->prepare("UPDATE users SET is_active = ? WHERE user_id = ? AND role != 'admin'")->execute([$active, $targetId]);
    if ($active) {
        createNotification($pdo, $targetId, 'Account Reactivated', 'Your account has been reactivated by an admin.', 'system');
    }

    setFlash('success', $active ? 'User account activated.' : 'User account suspended.');
    redirect('../admin_dashboard.php');
}

// 5. RESOLVE / UPDATE REPORT
if ($action === 'resolve_report') {
    $reportId = (int)($_POST['report_id'] ?? 0);
    $status = $_POST['status'] ?? 'reviewed';
    $notes = trim($_POST['admin_notes'] ?? '');

    if (!in_array($status, ['pending', 'reviewed', 'resolved', 'dismissed'], true)) {
        $status = 'reviewed';
    }

    $repStmt = $pdo->prepare("SELECT reporter_id, reason FROM reports WHERE report_id = ?");
    $repStmt->execute([$reportId]);
    $rep = $repStmt->fetch();

    if ($rep) {
        $pdo->prepare("UPDATE reports SET status = ?, admin_notes = ? WHERE report_id = ?")
            ->execute([$status, $notes ?: null, $reportId]);

        createNotification(
            $pdo,
            (int)$rep['reporter_id'],
            'Report Status Updated',
            "Your report ('{$rep['reason']}') status is now: " . ucfirst($status) . ".",
            'system'
        );
        setFlash('success', "Report #{$reportId} updated to '{$status}'.");
    }

    redirect('../admin_dashboard.php');
}

redirect('../admin_dashboard.php');
