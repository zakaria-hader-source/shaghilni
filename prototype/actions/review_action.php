<?php
// ============================================================================
// شغلني (Shaghelny) — Reviews, Favorites & Permanent Offers Actions
// ============================================================================

require_once __DIR__ . '/../config/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('../index.php');
}

$action = $_POST['action'] ?? '';
$user = requireAuth(null, '../login.php');
$pdo = getDB();
$redirectPath = '../' . dashboardPathForRole($user['role']);

// 1. SUBMIT BIDIRECTIONAL REVIEW
if ($action === 'submit_review') {
    $shiftId = (int)($_POST['shift_id'] ?? 0);
    $rating = max(1, min(5, (int)($_POST['rating'] ?? 5)));
    $comment = trim($_POST['comment'] ?? '');

    $sStmt = $pdo->prepare("SELECT s.shift_id, s.worker_id, s.status, j.business_id, j.title
        FROM shifts s
        JOIN job_posts j ON s.job_id = j.job_id
        WHERE s.shift_id = ?");
    $sStmt->execute([$shiftId]);
    $shift = $sStmt->fetch();

    if (!$shift || !in_array($shift['status'], ['completed', 'dismissed_early'], true)) {
        setFlash('error', 'Reviews can only be submitted after a shift ends.');
        redirect($redirectPath);
    }

    if ((int)$shift['worker_id'] === $user['user_id']) {
        $revieweeId = (int)$shift['business_id'];
        $revieweeRole = 'business';
    } elseif ((int)$shift['business_id'] === $user['user_id']) {
        $revieweeId = (int)$shift['worker_id'];
        $revieweeRole = 'worker';
    } else {
        setFlash('error', 'You are not authorized to review this shift.');
        redirect($redirectPath);
    }

    $dup = $pdo->prepare("SELECT review_id FROM reviews WHERE shift_id = ? AND reviewer_id = ?");
    $dup->execute([$shiftId, $user['user_id']]);
    if ($dup->fetch()) {
        setFlash('error', 'You have already submitted a review for this shift.');
        redirect($redirectPath);
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO reviews (shift_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)")
            ->execute([$shiftId, $user['user_id'], $revieweeId, $rating, $comment ?: null]);

        $avgStmt = $pdo->prepare("SELECT AVG(rating) AS avg_rating, COUNT(review_id) AS total_rev FROM reviews WHERE reviewee_id = ?");
        $avgStmt->execute([$revieweeId]);
        $stats = $avgStmt->fetch();

        $avgRating = round((float)$stats['avg_rating'], 1);
        $totalRev = (int)$stats['total_rev'];

        if ($revieweeRole === 'worker') {
            $pdo->prepare("UPDATE workers SET average_rating = ? WHERE worker_id = ?")->execute([$avgRating, $revieweeId]);
        } else {
            $pdo->prepare("UPDATE businesses SET average_rating = ? WHERE business_id = ?")->execute([$avgRating, $revieweeId]);
        }

        createNotification(
            $pdo,
            $revieweeId,
            "New {$rating}★ Review Received",
            "{$user['display_name']} rated you {$rating}/5 stars for '{$shift['title']}'.",
            'new_review'
        );

        // Automatic Warning if rating falls below 2.0 after >= 5 ratings
        if ($avgRating < 2.0 && $totalRev >= 5) {
            createNotification(
                $pdo,
                $revieweeId,
                'System Warning: Low Rating',
                "Your average rating dropped to {$avgRating}★ across {$totalRev} reviews. Repeated warnings can lead to suspension by Admin.",
                'warning'
            );
        }

        $pdo->commit();
        setFlash('success', "Rating of {$rating}★ submitted successfully!");
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to submit review: ' . $e->getMessage());
    }

    redirect($redirectPath);
}

// 2. STORE ADDS WORKER TO FAVORITES
if ($action === 'add_favorite' && $user['role'] === 'business') {
    $workerId = (int)($_POST['worker_id'] ?? 0);

    // Ensure worker exists and has worked with store
    $chk = $pdo->prepare("SELECT COUNT(*) FROM shifts s JOIN job_posts j ON s.job_id = j.job_id WHERE j.business_id = ? AND s.worker_id = ?");
    $chk->execute([$user['user_id'], $workerId]);
    if ((int)$chk->fetchColumn() === 0) {
        setFlash('error', 'You can only favorite workers who have worked a shift at your store.');
        redirect('../store_dashboard.php');
    }

    $pdo->prepare("INSERT INTO store_favorites (business_id, worker_id, allow_direct_call)
        VALUES (?, ?, FALSE)
        ON DUPLICATE KEY UPDATE business_id = business_id")
        ->execute([$user['user_id'], $workerId]);

    createNotification(
        $pdo,
        $workerId,
        'Added to Store Favorites',
        "{$user['display_name']} added you to their favorites! You can enable Direct Call consent on your dashboard.",
        'system'
    );

    setFlash('success', 'Worker added to your favorites list.');
    redirect('../store_dashboard.php');
}

// 3. REMOVE FROM FAVORITES (Store OR Worker can remove)
if ($action === 'remove_favorite') {
    if ($user['role'] === 'business') {
        $workerId = (int)($_POST['worker_id'] ?? 0);
        $pdo->prepare("DELETE FROM store_favorites WHERE business_id = ? AND worker_id = ?")->execute([$user['user_id'], $workerId]);
        setFlash('success', 'Worker removed from favorites.');
        redirect('../store_dashboard.php');
    } elseif ($user['role'] === 'worker') {
        $businessId = (int)($_POST['business_id'] ?? 0);
        $pdo->prepare("DELETE FROM store_favorites WHERE business_id = ? AND worker_id = ?")->execute([$businessId, $user['user_id']]);
        setFlash('success', 'You removed yourself from that store\'s favorites list.');
        redirect('../worker_dashboard.php');
    }
}

// 4. WORKER TOGGLES DIRECT CALL CONSENT
if ($action === 'toggle_direct_call' && $user['role'] === 'worker') {
    $businessId = (int)($_POST['business_id'] ?? 0);
    $allow = (int)($_POST['allow_direct_call'] ?? 0) === 1 ? 1 : 0;

    $pdo->prepare("UPDATE store_favorites SET allow_direct_call = ? WHERE business_id = ? AND worker_id = ?")
        ->execute([$allow, $businessId, $user['user_id']]);

    setFlash('success', $allow ? 'Direct calls enabled for this store.' : 'Direct calls disabled for this store.');
    redirect('../worker_dashboard.php');
}

// 5. STORE SENDS PERMANENT OFFER (Eligibility Rule #11 enforced)
if ($action === 'send_offer' && $user['role'] === 'business') {
    $workerId = (int)($_POST['worker_id'] ?? 0);
    $jobTitle = trim($_POST['job_title'] ?? '');
    $salary = (float)($_POST['offered_salary'] ?? 0);
    $description = trim($_POST['description'] ?? '');

    if (empty($jobTitle) || $salary <= 0) {
        setFlash('error', 'Please enter a valid permanent job title and salary.');
        redirect('../store_dashboard.php');
    }

    $elig = $pdo->prepare("SELECT COUNT(*) FROM shifts s 
        JOIN job_posts j ON s.job_id = j.job_id 
        WHERE j.business_id = ? AND s.worker_id = ? AND s.status IN ('completed', 'dismissed_early')");
    $elig->execute([$user['user_id'], $workerId]);
    if ((int)$elig->fetchColumn() === 0) {
        setFlash('error', 'Permanent offers can only be sent to workers who completed at least one shift with your store.');
        redirect('../store_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO permanent_offers (business_id, worker_id, job_title, offered_salary, description, status) 
            VALUES (?, ?, ?, ?, ?, 'pending')")
            ->execute([$user['user_id'], $workerId, $jobTitle, $salary, $description ?: null]);

        createNotification(
            $pdo,
            $workerId,
            'Permanent Job Offer Received!',
            "{$user['display_name']} offered you a permanent position: '{$jobTitle}' ({$salary} JOD/month).",
            'permanent_offer'
        );

        $pdo->commit();
        setFlash('success', 'Permanent employment offer sent to worker!');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to send offer: ' . $e->getMessage());
    }

    redirect('../store_dashboard.php');
}

// 6. STORE WITHDRAWS PENDING PERMANENT OFFER
if ($action === 'withdraw_offer' && $user['role'] === 'business') {
    $offerId = (int)($_POST['offer_id'] ?? 0);
    $pdo->prepare("UPDATE permanent_offers SET status = 'withdrawn', responded_at = NOW() WHERE offer_id = ? AND business_id = ? AND status = 'pending'")
        ->execute([$offerId, $user['user_id']]);
    setFlash('success', 'Permanent offer withdrawn.');
    redirect('../store_dashboard.php');
}

// 7. WORKER RESPONDS TO PERMANENT OFFER
if ($action === 'respond_offer' && $user['role'] === 'worker') {
    $offerId = (int)($_POST['offer_id'] ?? 0);
    $status = ($_POST['status'] ?? '') === 'accepted' ? 'accepted' : 'declined';

    $stmt = $pdo->prepare("SELECT * FROM permanent_offers WHERE offer_id = ? AND worker_id = ? AND status = 'pending'");
    $stmt->execute([$offerId, $user['user_id']]);
    $offer = $stmt->fetch();

    if (!$offer) {
        setFlash('error', 'Offer not found or already responded.');
        redirect('../worker_dashboard.php');
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE permanent_offers SET status = ?, responded_at = NOW() WHERE offer_id = ?")
            ->execute([$status, $offerId]);

        createNotification(
            $pdo,
            (int)$offer['business_id'],
            'Permanent Offer ' . ucfirst($status),
            "{$user['display_name']} {$status} your permanent offer for '{$offer['job_title']}'.",
            'permanent_offer'
        );

        $pdo->commit();
        setFlash('success', "Permanent offer has been {$status}.");
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Failed to respond to offer: ' . $e->getMessage());
    }

    redirect('../worker_dashboard.php');
}

redirect($redirectPath);
