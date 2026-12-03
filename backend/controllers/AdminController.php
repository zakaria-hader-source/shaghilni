<?php
// ============================================================================
// شغلني (Shaghelny) — Admin & Platform Audit Controller
// ============================================================================

namespace Controllers;

use Config\Database;
use Helpers\Response;
use PDO;

class AdminController {
    private PDO $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getPlatformStats(): void {
        $totalUsers = (int)$this->db->query("SELECT COUNT(*) FROM users")->fetchColumn();
        $totalJobs = (int)$this->db->query("SELECT COUNT(*) FROM job_posts")->fetchColumn();
        $completedShifts = (int)$this->db->query("SELECT COUNT(*) FROM shifts WHERE status = 'completed'")->fetchColumn();
        $dismissedShifts = (int)$this->db->query("SELECT COUNT(*) FROM shifts WHERE status = 'dismissed_early'")->fetchColumn();

        Response::success([
            'total_users'      => $totalUsers,
            'total_jobs'       => $totalJobs,
            'completed_shifts' => $completedShifts,
            'dismissed_shifts' => $dismissedShifts
        ], 'Platform statistics retrieved');
    }

    public function getEarlyDismissAuditLogs(): void {
        $stmt = $this->db->query("SELECT s.shift_id, s.job_id, s.worker_id, s.check_in_time, s.check_out_time,
            s.total_hours, s.total_pay, s.ended_early_by, s.early_dismiss_reason, s.early_dismiss_notes,
            b.business_id, b.business_name,
            w.first_name, w.last_name, u.phone_number as worker_phone,
            j.title as job_title, j.hourly_pay
            FROM shifts s 
            JOIN job_posts j ON s.job_id = j.job_id 
            JOIN businesses b ON j.business_id = b.business_id 
            JOIN workers w ON s.worker_id = w.worker_id 
            JOIN users u ON s.worker_id = u.user_id
            WHERE s.status = 'dismissed_early'
            ORDER BY s.check_out_time DESC");
        $logs = $stmt->fetchAll();

        Response::success($logs, 'Early dismiss audit logs retrieved');
    }

    public function getWarningUsers(): void {
        $lowWorkers = $this->db->query("SELECT w.*, u.email, u.phone_number 
            FROM workers w 
            JOIN users u ON w.worker_id = u.user_id 
            WHERE w.average_rating < 2.0 AND w.total_completed_shifts >= 5")->fetchAll();

        $lowStores = $this->db->query("SELECT b.*, u.email, u.phone_number 
            FROM businesses b 
            JOIN users u ON b.business_id = u.user_id 
            WHERE b.average_rating < 2.0")->fetchAll();

        Response::success([
            'flagged_workers' => $lowWorkers,
            'flagged_stores'  => $lowStores
        ], 'Warning flagged users retrieved');
    }

    public function verifyBusiness(int $businessId): void {
        if ($businessId <= 0) {
            Response::error('Invalid business ID', 400);
        }

        $stmt = $this->db->prepare("UPDATE businesses SET is_verified = TRUE WHERE business_id = ?");
        $stmt->execute([$businessId]);

        Response::success(['business_id' => $businessId, 'is_verified' => true], 'Store verified successfully');
    }
}
