<?php
// ============================================================================
// شغلني (Shaghelny) — Shift Tracking & Early Dismiss Controller
// ============================================================================

namespace Controllers;

use Config\Database;
use Helpers\Response;
use PDO;
use DateTime;

class ShiftController {
    private PDO $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function getWorkerShifts(int $workerId): void {
        $stmt = $this->db->prepare("SELECT s.*, j.title, j.date, j.start_time, j.end_time, j.hourly_pay, j.location_address,
            b.business_id, b.business_name,
            (SELECT review_id FROM reviews WHERE shift_id = s.shift_id AND reviewer_id = ?) as has_reviewed
            FROM shifts s
            JOIN job_posts j ON s.job_id = j.job_id
            JOIN businesses b ON j.business_id = b.business_id
            WHERE s.worker_id = ?
            ORDER BY s.shift_id DESC");
        $stmt->execute([$workerId, $workerId]);
        Response::success($stmt->fetchAll(), 'Worker shifts retrieved');
    }

    public function getStoreShifts(int $businessId): void {
        $stmt = $this->db->prepare("SELECT s.*, j.title as job_title, j.hourly_pay,
            w.worker_id, w.first_name, w.last_name, w.average_rating as worker_rating,
            (SELECT review_id FROM reviews WHERE shift_id = s.shift_id AND reviewer_id = ?) as has_reviewed,
            (SELECT 1 FROM store_favorites WHERE business_id = ? AND worker_id = w.worker_id) as is_favorite
            FROM shifts s 
            JOIN job_posts j ON s.job_id = j.job_id 
            JOIN workers w ON s.worker_id = w.worker_id 
            WHERE j.business_id = ? 
            ORDER BY s.shift_id DESC");
        $stmt->execute([$businessId, $businessId, $businessId]);
        Response::success($stmt->fetchAll(), 'Store shifts retrieved');
    }

    public function checkIn(array $data): void {
        $shiftId = (int)($data['shift_id'] ?? 0);
        $userId = (int)($data['user_id'] ?? 0);

        $stmt = $this->db->prepare("SELECT s.*, j.business_id FROM shifts s JOIN job_posts j ON s.job_id = j.job_id WHERE s.shift_id = ?");
        $stmt->execute([$shiftId]);
        $shift = $stmt->fetch();

        if (!$shift || ($shift['worker_id'] != $userId && $shift['business_id'] != $userId)) {
            Response::error('Shift not found or unauthorized', 403);
        }

        $up = $this->db->prepare("UPDATE shifts SET check_in_time = NOW(), status = 'in_progress' WHERE shift_id = ?");
        $up->execute([$shiftId]);

        Response::success(['shift_id' => $shiftId, 'status' => 'in_progress'], 'Checked in successfully');
    }

    public function checkOut(array $data): void {
        $shiftId = (int)($data['shift_id'] ?? 0);
        $userId = (int)($data['user_id'] ?? 0);

        $stmt = $this->db->prepare("SELECT s.*, j.hourly_pay, j.business_id FROM shifts s JOIN job_posts j ON s.job_id = j.job_id WHERE s.shift_id = ?");
        $stmt->execute([$shiftId]);
        $shift = $stmt->fetch();

        if (!$shift || ($shift['worker_id'] != $userId && $shift['business_id'] != $userId)) {
            Response::error('Shift not found or unauthorized', 403);
        }

        if (empty($shift['check_in_time'])) {
            Response::error('Cannot check out without checking in first', 422);
        }

        $checkIn = new DateTime($shift['check_in_time']);
        $now = new DateTime();
        $diffMinutes = max(15, ($now->getTimestamp() - $checkIn->getTimestamp()) / 60);
        $totalHours = round($diffMinutes / 60, 2);
        $totalPay = round($totalHours * $shift['hourly_pay'], 2);

        $this->db->beginTransaction();
        try {
            $up = $this->db->prepare("UPDATE shifts SET 
                check_out_time = NOW(), 
                status = 'completed', 
                total_hours = ?, 
                total_pay = ? 
                WHERE shift_id = ?");
            $up->execute([$totalHours, $totalPay, $shiftId]);

            $upWorker = $this->db->prepare("UPDATE workers SET total_completed_shifts = total_completed_shifts + 1 WHERE worker_id = ?");
            $upWorker->execute([$shift['worker_id']]);

            $this->db->commit();
            Response::success([
                'shift_id'    => $shiftId,
                'status'      => 'completed',
                'total_hours' => $totalHours,
                'total_pay'   => $totalPay
            ], 'Shift completed normally');
        } catch (\Exception $e) {
            $this->db->rollBack();
            Response::error('Failed to complete shift: ' . $e->getMessage(), 500);
        }
    }

    public function dismissEarly(array $data): void {
        $shiftId = (int)($data['shift_id'] ?? 0);
        $userId = (int)($data['user_id'] ?? 0);
        $endedBy = trim($data['ended_early_by'] ?? 'store'); // 'store' or 'worker'
        $reason = trim($data['early_dismiss_reason'] ?? '');
        $notes = trim($data['early_dismiss_notes'] ?? '');

        if ($shiftId <= 0 || empty($reason)) {
            Response::error('Shift ID and mandatory early dismiss reason are required', 400);
        }

        $stmt = $this->db->prepare("SELECT s.*, j.hourly_pay, j.business_id FROM shifts s JOIN job_posts j ON s.job_id = j.job_id WHERE s.shift_id = ?");
        $stmt->execute([$shiftId]);
        $shift = $stmt->fetch();

        if (!$shift || ($shift['worker_id'] != $userId && $shift['business_id'] != $userId)) {
            Response::error('Shift not found or unauthorized', 403);
        }

        $checkIn = !empty($shift['check_in_time']) ? new DateTime($shift['check_in_time']) : new DateTime();
        $now = new DateTime();
        $diffMinutes = max(15, ($now->getTimestamp() - $checkIn->getTimestamp()) / 60);
        $totalHours = round($diffMinutes / 60, 2);
        $totalPay = round($totalHours * $shift['hourly_pay'], 2);

        $this->db->beginTransaction();
        try {
            $up = $this->db->prepare("UPDATE shifts SET 
                check_out_time = NOW(), 
                status = 'dismissed_early', 
                total_hours = ?, 
                total_pay = ?,
                ended_early_by = ?,
                early_dismiss_reason = ?,
                early_dismiss_notes = ?
                WHERE shift_id = ?");
            $up->execute([$totalHours, $totalPay, $endedBy, $reason, $notes, $shiftId]);

            // Save permanent legal record into reports
            $reportedId = ($endedBy === 'store') ? $shift['worker_id'] : $shift['business_id'];
            $repStmt = $this->db->prepare("INSERT INTO reports 
                (reporter_id, reported_id, shift_id, reason, details, status, admin_notes)
                VALUES (?, ?, ?, ?, ?, 'pending', 'Auto-logged from Early Dismiss action')");
            $repStmt->execute([$userId, $reportedId, $shiftId, $reason, $notes]);

            $this->db->commit();
            Response::success([
                'shift_id'             => $shiftId,
                'status'               => 'dismissed_early',
                'ended_early_by'       => $endedBy,
                'early_dismiss_reason' => $reason,
                'total_hours'          => $totalHours,
                'total_pay'            => $totalPay
            ], 'Early dismiss recorded permanently');
        } catch (\Exception $e) {
            $this->db->rollBack();
            Response::error('Failed to process early dismiss: ' . $e->getMessage(), 500);
        }
    }
}
