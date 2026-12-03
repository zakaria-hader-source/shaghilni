<?php
// ============================================================================
// شغلني (Shaghelny) — Reviews, Ratings, Favorites & Offers Controller
// ============================================================================

namespace Controllers;

use Config\Database;
use Helpers\Response;
use PDO;

class ReviewController {
    private PDO $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function submitReview(array $data): void {
        $shiftId = (int)($data['shift_id'] ?? 0);
        $reviewerId = (int)($data['reviewer_id'] ?? 0);
        $revieweeId = (int)($data['reviewee_id'] ?? 0);
        $rating = max(1, min(5, (int)($data['rating'] ?? 5)));
        $comment = trim($data['comment'] ?? '');

        if ($shiftId <= 0 || $reviewerId <= 0 || $revieweeId <= 0) {
            Response::error('Shift ID, Reviewer ID, and Reviewee ID are required', 400);
        }

        // Prevent self-review
        if ($reviewerId === $revieweeId) {
            Response::error('Users cannot review themselves', 422);
        }

        // Check if shift is completed or dismissed_early
        $sStmt = $this->db->prepare("SELECT status FROM shifts WHERE shift_id = ?");
        $sStmt->execute([$shiftId]);
        $shift = $sStmt->fetch();
        if (!$shift || !in_array($shift['status'], ['completed', 'dismissed_early'])) {
            Response::error('Reviews can only be submitted for completed or dismissed shifts', 422);
        }

        // Check for duplicate review
        $chk = $this->db->prepare("SELECT review_id FROM reviews WHERE shift_id = ? AND reviewer_id = ?");
        $chk->execute([$shiftId, $reviewerId]);
        if ($chk->fetch()) {
            Response::error('You have already submitted a review for this shift', 409);
        }

        $this->db->beginTransaction();
        try {
            $ins = $this->db->prepare("INSERT INTO reviews (shift_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)");
            $ins->execute([$shiftId, $reviewerId, $revieweeId, $rating, $comment]);

            // Recalculate average rating
            $avgStmt = $this->db->prepare("SELECT AVG(rating) as avg_rating, COUNT(review_id) as total_rev FROM reviews WHERE reviewee_id = ?");
            $avgStmt->execute([$revieweeId]);
            $stats = $avgStmt->fetch();

            $avgRating = round((float)$stats['avg_rating'], 1);
            $totalRev = (int)$stats['total_rev'];

            // Update Worker or Business profile
            $uChk = $this->db->prepare("SELECT role FROM users WHERE user_id = ?");
            $uChk->execute([$revieweeId]);
            $target = $uChk->fetch();

            if ($target && $target['role'] === 'worker') {
                $up = $this->db->prepare("UPDATE workers SET average_rating = ? WHERE worker_id = ?");
                $up->execute([$avgRating, $revieweeId]);
            } elseif ($target && $target['role'] === 'business') {
                $up = $this->db->prepare("UPDATE businesses SET average_rating = ? WHERE business_id = ?");
                $up->execute([$avgRating, $revieweeId]);
            }

            // Automatic Warning Logic: average < 2.0 with >= 5 reviews
            $warningIssued = false;
            if ($avgRating < 2.0 && $totalRev >= 5) {
                $warn = $this->db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'System Warning: Low Rating', 'Your average rating is below 2.0 stars. Continued low performance may lead to account suspension.', 'warning')");
                $warn->execute([$revieweeId]);
                $warningIssued = true;
            }

            $this->db->commit();
            Response::success([
                'average_rating' => $avgRating,
                'total_reviews'  => $totalRev,
                'warning_issued' => $warningIssued
            ], "Rating of {$rating}★ submitted successfully");
        } catch (\Exception $e) {
            $this->db->rollBack();
            Response::error('Failed to submit review: ' . $e->getMessage(), 500);
        }
    }

    public function addFavorite(array $data): void {
        $businessId = (int)($data['business_id'] ?? 0);
        $workerId = (int)($data['worker_id'] ?? 0);
        $allowCall = !empty($data['allow_direct_call']);

        if ($businessId <= 0 || $workerId <= 0) {
            Response::error('Business ID and Worker ID are required', 400);
        }

        $ins = $this->db->prepare("INSERT INTO store_favorites (business_id, worker_id, allow_direct_call) 
            VALUES (?, ?, ?) 
            ON DUPLICATE KEY UPDATE allow_direct_call = VALUES(allow_direct_call)");
        $ins->execute([$businessId, $workerId, $allowCall]);

        Response::success(null, 'Worker saved to store favorites');
    }

    public function sendPermanentOffer(array $data): void {
        $businessId = (int)($data['business_id'] ?? 0);
        $workerId = (int)($data['worker_id'] ?? 0);
        $jobTitle = trim($data['job_title'] ?? '');
        $salary = (float)($data['offered_salary'] ?? 280.00);
        $description = trim($data['description'] ?? '');

        if ($businessId <= 0 || $workerId <= 0 || empty($jobTitle)) {
            Response::error('Business ID, Worker ID, and Job Title are required', 400);
        }

        // Verify eligibility: worker must have completed at least 1 shift with this business
        $chk = $this->db->prepare("SELECT COUNT(*) FROM shifts s 
            JOIN job_posts j ON s.job_id = j.job_id 
            WHERE j.business_id = ? AND s.worker_id = ? AND s.status IN ('completed', 'dismissed_early')");
        $chk->execute([$businessId, $workerId]);
        if ($chk->fetchColumn() == 0) {
            Response::error('Stores can only send permanent offers to workers who have completed at least one shift with them', 422);
        }

        $stmt = $this->db->prepare("INSERT INTO permanent_offers (business_id, worker_id, job_title, offered_salary, description, status) 
            VALUES (?, ?, ?, ?, ?, 'pending')");
        $stmt->execute([$businessId, $workerId, $jobTitle, $salary, $description]);

        // Create notification
        $notif = $this->db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Permanent Job Offer!', 'You received an ongoing employment offer from a store you worked with!', 'permanent_offer')");
        $notif->execute([$workerId]);

        Response::success(['offer_id' => (int)$this->db->lastInsertId()], 'Permanent offer sent successfully', 201);
    }

    public function respondPermanentOffer(array $data): void {
        $offerId = (int)($data['offer_id'] ?? 0);
        $workerId = (int)($data['worker_id'] ?? 0);
        $status = ($data['status'] ?? '') === 'accepted' ? 'accepted' : 'declined';

        $up = $this->db->prepare("UPDATE permanent_offers SET status = ?, responded_at = NOW() WHERE offer_id = ? AND worker_id = ?");
        $up->execute([$status, $offerId, $workerId]);

        Response::success(['offer_id' => $offerId, 'status' => $status], "Offer has been {$status}");
    }
}
