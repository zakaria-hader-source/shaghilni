<?php
// ============================================================================
// شغلني (Shaghelny) — Job Orders & Applications Actions
// ============================================================================

require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('../index.php');
}

$action = $_POST['action'] ?? '';
$user = requireAuth(null, '../login.php');
$pdo = getDB();

// 1. STORE CREATES JOB ORDER ("Order a Part-Timer")
if ($action === 'create_job' && $user['role'] === 'business') {
    $storeStmt = $pdo->prepare("SELECT business_name, city, address, is_verified FROM businesses WHERE business_id = ?");
    $storeStmt->execute([$user['user_id']]);
    $store = $storeStmt->fetch();

    if (!$store || !(int)$store['is_verified']) {
        setFlash('error', 'Your store must be verified by an admin before posting part-timer orders.');
        redirect('../store_dashboard.php');
    }

    $title = trim($_POST['title'] ?? '');
    $categoryId = (int)($_POST['category_id'] ?? 1);
    $description = trim($_POST['description'] ?? '');
    $city = trim($_POST['city'] ?? $store['city']);
    $locationAddress = trim($_POST['location_address'] ?? $store['address']);
    $date = $_POST['date'] ?? date('Y-m-d');
    $startTime = $_POST['start_time'] ?? '';
    $endTime = $_POST['end_time'] ?? '';
    $hourlyPay = (float)($_POST['hourly_pay'] ?? 0);
    $slotsNeeded = (int)($_POST['slots_needed'] ?? 1);
    $requirements = trim($_POST['requirements'] ?? '');
    $genderPref = in_array($_POST['gender_preference'] ?? 'any', ['any', 'male', 'female'], true) ? $_POST['gender_preference'] : 'any';
    $langPref = trim($_POST['language_preference'] ?? '');
    $dressCode = trim($_POST['dress_code'] ?? '');
    $requiredSkills = $_POST['skills'] ?? [];

    if (empty($title) || empty($description) || empty($locationAddress) || empty($startTime) || empty($endTime) || $hourlyPay <= 0 || $slotsNeeded < 1) {
        setFlash('error', 'Please fill in all required job order fields with valid values.');
        redirect('../store_dashboard.php');
    }

    if ($date < date('Y-m-d')) {
        setFlash('error', 'Shift date must be today or in the future.');
        redirect('../store_dashboard.php');
    }

    if (strtotime($endTime) <= strtotime($startTime)) {
        setFlash('error', 'End time must be after start time.');
        redirect('../store_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("INSERT INTO job_posts 
            (business_id, category_id, title, description, city, location_address, date, start_time, end_time, hourly_pay, slots_needed, status, requirements, gender_preference, language_preference, dress_code)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)");
        $stmt->execute([
            $user['user_id'], $categoryId, $title, $description, $city, $locationAddress,
            $date, $startTime, $endTime, $hourlyPay, $slotsNeeded,
            $requirements ?: null, $genderPref, $langPref ?: null, $dressCode ?: null
        ]);
        $jobId = (int)$pdo->lastInsertId();

        if (is_array($requiredSkills) && !empty($requiredSkills)) {
            $jsStmt = $pdo->prepare("INSERT IGNORE INTO job_skills (job_id, skill_id) VALUES (?, ?)");
            foreach ($requiredSkills as $sid) {
                if ((int)$sid > 0) {
                    $jsStmt->execute([$jobId, (int)$sid]);
                }
            }
        }

        // Notify store's favorite workers first, then available workers in the same city
        $favWorkers = $pdo->prepare("SELECT worker_id FROM store_favorites WHERE business_id = ?");
        $favWorkers->execute([$user['user_id']]);
        $notifiedIds = [];
        foreach ($favWorkers->fetchAll() as $fw) {
            $wid = (int)$fw['worker_id'];
            $notifiedIds[$wid] = true;
            createNotification(
                $pdo,
                $wid,
                'Priority Shift Order from Favorite Store',
                "{$store['business_name']} needs '{$title}' on {$date} ({$hourlyPay} JOD/hr).",
                'system'
            );
        }

        $cityWorkers = $pdo->prepare("SELECT worker_id FROM workers WHERE city = ? AND availability_status = 'available'");
        $cityWorkers->execute([$city]);
        foreach ($cityWorkers->fetchAll() as $cw) {
            $wid = (int)$cw['worker_id'];
            if (!isset($notifiedIds[$wid])) {
                createNotification(
                    $pdo,
                    $wid,
                    'New Nearby Shift Order in ' . $city,
                    "{$store['business_name']} posted '{$title}' on {$date} for {$hourlyPay} JOD/hr.",
                    'system'
                );
            }
        }

        $pdo->commit();
        setFlash('success', 'Part-timer order published! Nearby & favorite workers have been notified.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to post job order: ' . $e->getMessage());
    }

    redirect('../store_dashboard.php');
}

// 2. STORE CANCELS JOB ORDER (Cascading Rule #14)
if ($action === 'cancel_job' && $user['role'] === 'business') {
    $jobId = (int)($_POST['job_id'] ?? 0);

    $stmt = $pdo->prepare("SELECT * FROM job_posts WHERE job_id = ? AND business_id = ?");
    $stmt->execute([$jobId, $user['user_id']]);
    $job = $stmt->fetch();

    if (!$job || in_array($job['status'], ['completed', 'cancelled'], true)) {
        setFlash('error', 'Job order cannot be cancelled.');
        redirect('../store_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE job_posts SET status = 'cancelled' WHERE job_id = ?")->execute([$jobId]);

        // Auto-reject pending applications and notify applicants
        $pendingApps = $pdo->prepare("SELECT worker_id FROM applications WHERE job_id = ? AND status = 'pending'");
        $pendingApps->execute([$jobId]);
        foreach ($pendingApps->fetchAll() as $pa) {
            createNotification($pdo, (int)$pa['worker_id'], 'Job Order Cancelled', "The job '{$job['title']}' was cancelled by the store.", 'application_update');
        }
        $pdo->prepare("UPDATE applications SET status = 'rejected', responded_at = NOW() WHERE job_id = ? AND status = 'pending'")->execute([$jobId]);

        // Cancel upcoming shifts and notify assigned workers
        $upcomingShifts = $pdo->prepare("SELECT worker_id FROM shifts WHERE job_id = ? AND status = 'upcoming'");
        $upcomingShifts->execute([$jobId]);
        foreach ($upcomingShifts->fetchAll() as $us) {
            createNotification($pdo, (int)$us['worker_id'], 'Upcoming Shift Cancelled', "Your upcoming shift for '{$job['title']}' was cancelled by the store.", 'shift_reminder');
        }
        $pdo->prepare("UPDATE shifts SET status = 'cancelled' WHERE job_id = ? AND status = 'upcoming'")->execute([$jobId]);

        $pdo->commit();
        setFlash('success', 'Job order cancelled. Pending applications and upcoming shifts were updated.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to cancel job order: ' . $e->getMessage());
    }

    redirect('../store_dashboard.php');
}

// 3. WORKER APPLIES TO JOB
if ($action === 'apply' && $user['role'] === 'worker') {
    $jobId = (int)($_POST['job_id'] ?? 0);
    $message = trim($_POST['message'] ?? '');

    $jobStmt = $pdo->prepare("SELECT job_id, business_id, title, status, slots_filled, slots_needed FROM job_posts WHERE job_id = ?");
    $jobStmt->execute([$jobId]);
    $job = $jobStmt->fetch();

    if (!$job || $job['status'] !== 'open' || $job['slots_filled'] >= $job['slots_needed']) {
        setFlash('error', 'This job order is no longer accepting applications.');
        redirect('../worker_dashboard.php');
    }

    $check = $pdo->prepare("SELECT application_id FROM applications WHERE job_id = ? AND worker_id = ?");
    $check->execute([$jobId, $user['user_id']]);
    if ($check->fetch()) {
        setFlash('error', 'You have already applied to this job order.');
        redirect('../worker_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("INSERT INTO applications (job_id, worker_id, status, message) VALUES (?, ?, 'pending', ?)");
        $stmt->execute([$jobId, $user['user_id'], $message ?: null]);

        createNotification(
            $pdo,
            (int)$job['business_id'],
            'New Applicant Received',
            "{$user['display_name']} applied to '{$job['title']}'.",
            'application_update'
        );

        $pdo->commit();
        setFlash('success', 'Application submitted successfully!');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to submit application: ' . $e->getMessage());
    }

    redirect('../worker_dashboard.php');
}

// 4. WORKER WITHDRAWS PENDING APPLICATION
if ($action === 'withdraw_application' && $user['role'] === 'worker') {
    $appId = (int)($_POST['application_id'] ?? 0);

    $stmt = $pdo->prepare("UPDATE applications SET status = 'withdrawn', responded_at = NOW() WHERE application_id = ? AND worker_id = ? AND status = 'pending'");
    $stmt->execute([$appId, $user['user_id']]);

    if ($stmt->rowCount() > 0) {
        setFlash('success', 'Application withdrawn.');
    } else {
        setFlash('error', 'Only pending applications can be withdrawn.');
    }

    redirect('../worker_dashboard.php');
}

// 5. STORE ACCEPTS OR REJECTS APPLICANT
if ($action === 'respond_application' && $user['role'] === 'business') {
    $appId = (int)($_POST['application_id'] ?? 0);
    $status = ($_POST['status'] ?? '') === 'accepted' ? 'accepted' : 'rejected';

    $stmt = $pdo->prepare("SELECT a.*, j.business_id, j.title, j.slots_needed, j.slots_filled, j.status AS job_status
        FROM applications a 
        JOIN job_posts j ON a.job_id = j.job_id 
        WHERE a.application_id = ?");
    $stmt->execute([$appId]);
    $app = $stmt->fetch();

    if (!$app || (int)$app['business_id'] !== $user['user_id'] || $app['status'] !== 'pending') {
        setFlash('error', 'Invalid or already processed application.');
        redirect('../store_dashboard.php');
    }

    if ($status === 'accepted' && ($app['slots_filled'] >= $app['slots_needed'] || $app['job_status'] === 'cancelled')) {
        setFlash('error', 'All slots for this job order are already filled.');
        redirect('../store_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $up = $pdo->prepare("UPDATE applications SET status = ?, responded_at = NOW() WHERE application_id = ?");
        $up->execute([$status, $appId]);

        if ($status === 'accepted') {
            $shiftStmt = $pdo->prepare("INSERT INTO shifts (job_id, worker_id, status) VALUES (?, ?, 'upcoming')");
            $shiftStmt->execute([$app['job_id'], $app['worker_id']]);

            $newSlots = (int)$app['slots_filled'] + 1;
            $newJobStatus = ($newSlots >= (int)$app['slots_needed']) ? 'filled' : 'open';
            $upJob = $pdo->prepare("UPDATE job_posts SET slots_filled = ?, status = ? WHERE job_id = ?");
            $upJob->execute([$newSlots, $newJobStatus, $app['job_id']]);

            createNotification(
                $pdo,
                (int)$app['worker_id'],
                'Shift Confirmed!',
                "Your application for '{$app['title']}' at {$user['display_name']} was accepted.",
                'application_update'
            );

            if ($newJobStatus === 'filled') {
                createNotification(
                    $pdo,
                    $user['user_id'],
                    'Order Fully Staffed',
                    "Your job order '{$app['title']}' is now fully staffed ({$newSlots}/{$app['slots_needed']}).",
                    'application_update'
                );
            }
        } else {
            createNotification(
                $pdo,
                (int)$app['worker_id'],
                'Application Update',
                "Your application for '{$app['title']}' was not selected.",
                'application_update'
            );
        }

        $pdo->commit();
        setFlash('success', "Applicant {$status} successfully.");
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to update application: ' . $e->getMessage());
    }

    redirect('../store_dashboard.php');
}

redirect('../index.php');
