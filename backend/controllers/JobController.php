<?php
// ============================================================================
// شغلني (Shaghelny) — Job Orders & Applications Controller
// ============================================================================

namespace Controllers;

use Config\Database;
use Helpers\Response;
use PDO;

class JobController {
    private PDO $db;

    public function __construct() {
        $this->db = Database::getConnection();
    }

    public function createJob(array $data): void {
        $businessId = (int)($data['business_id'] ?? 0);
        $categoryId = (int)($data['category_id'] ?? 1);
        $title = trim($data['title'] ?? '');
        $description = trim($data['description'] ?? '');
        $city = trim($data['city'] ?? 'Irbid');
        $locationAddress = trim($data['location_address'] ?? '');
        $date = trim($data['date'] ?? date('Y-m-d'));
        $startTime = trim($data['start_time'] ?? '17:00:00');
        $endTime = trim($data['end_time'] ?? '22:00:00');
        $hourlyPay = (float)($data['hourly_pay'] ?? 3.50);
        $slotsNeeded = (int)($data['slots_needed'] ?? 1);
        $requirements = trim($data['requirements'] ?? '');

        if ($businessId <= 0 || empty($title) || empty($locationAddress) || $hourlyPay <= 0 || $slotsNeeded < 1) {
            Response::error('Invalid job order details', 400);
        }

        // Verify store exists and is verified
        $chk = $this->db->prepare("SELECT is_verified FROM businesses WHERE business_id = ?");
        $chk->execute([$businessId]);
        $store = $chk->fetch();
        if (!$store) {
            Response::error('Business not found', 404);
        }
        if (!$store['is_verified']) {
            Response::error('Your store account is pending verification by the admin before posting jobs', 403);
        }

        $stmt = $this->db->prepare("INSERT INTO job_posts 
            (business_id, category_id, title, description, city, location_address, date, start_time, end_time, hourly_pay, slots_needed, status, requirements)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)");
        $stmt->execute([
            $businessId, $categoryId, $title, $description, $city, $locationAddress,
            $date, $startTime, $endTime, $hourlyPay, $slotsNeeded, $requirements
        ]);

        $jobId = (int)$this->db->lastInsertId();
        Response::success(['job_id' => $jobId], 'Job order published successfully', 201);
    }

    public function listJobs(array $filters = []): void {
        $city = $filters['city'] ?? 'Irbid';
        $categoryId = !empty($filters['category_id']) ? (int)$filters['category_id'] : null;

        $sql = "SELECT j.*, b.business_name, b.average_rating as store_rating, b.address as store_address,
                c.name_en as category_name_en, c.name_ar as category_name_ar
                FROM job_posts j
                JOIN businesses b ON j.business_id = b.business_id
                JOIN job_categories c ON j.category_id = c.category_id
                WHERE j.status IN ('open', 'filled') AND j.date >= CURDATE()";
        $params = [];

        if (!empty($city)) {
            $sql .= " AND j.city = ?";
            $params[] = $city;
        }
        if ($categoryId) {
            $sql .= " AND j.category_id = ?";
            $params[] = $categoryId;
        }

        $sql .= " ORDER BY j.date ASC, j.start_time ASC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $jobs = $stmt->fetchAll();

        Response::success($jobs, 'Jobs retrieved successfully');
    }

    public function apply(array $data): void {
        $jobId = (int)($data['job_id'] ?? 0);
        $workerId = (int)($data['worker_id'] ?? 0);
        $message = trim($data['message'] ?? '');

        if ($jobId <= 0 || $workerId <= 0) {
            Response::error('Job ID and Worker ID are required', 400);
        }

        // Check if already applied
        $chk = $this->db->prepare("SELECT application_id FROM applications WHERE job_id = ? AND worker_id = ?");
        $chk->execute([$jobId, $workerId]);
        if ($chk->fetch()) {
            Response::error('You have already applied to this job order', 409);
        }

        $stmt = $this->db->prepare("INSERT INTO applications (job_id, worker_id, status, message) VALUES (?, ?, 'pending', ?)");
        $stmt->execute([$jobId, $workerId, $message]);

        Response::success(['application_id' => (int)$this->db->lastInsertId()], 'Application submitted successfully', 201);
    }

    public function listApplicants(int $jobId, int $businessId): void {
        $stmt = $this->db->prepare("SELECT a.*, 
            w.first_name, w.last_name, w.city as worker_city, w.area as worker_area,
            w.average_rating, w.total_completed_shifts, w.gender,
            TIMESTAMPDIFF(YEAR, w.date_of_birth, CURDATE()) as worker_age,
            u.phone_number
            FROM applications a
            JOIN job_posts j ON a.job_id = j.job_id
            JOIN workers w ON a.worker_id = w.worker_id
            JOIN users u ON a.worker_id = u.user_id
            WHERE a.job_id = ? AND j.business_id = ?
            ORDER BY a.application_id DESC");
        $stmt->execute([$jobId, $businessId]);
        $applicants = $stmt->fetchAll();

        Response::success($applicants, 'Applicants list retrieved');
    }

    public function respondApplication(array $data): void {
        $appId = (int)($data['application_id'] ?? 0);
        $businessId = (int)($data['business_id'] ?? 0);
        $status = ($data['status'] ?? '') === 'accepted' ? 'accepted' : 'rejected';

        $stmt = $this->db->prepare("SELECT a.*, j.business_id, j.slots_needed, j.slots_filled 
            FROM applications a 
            JOIN job_posts j ON a.job_id = j.job_id 
            WHERE a.application_id = ?");
        $stmt->execute([$appId]);
        $app = $stmt->fetch();

        if (!$app || $app['business_id'] != $businessId) {
            Response::error('Application not found or unauthorized', 403);
        }

        $this->db->beginTransaction();
        try {
            $up = $this->db->prepare("UPDATE applications SET status = ?, responded_at = NOW() WHERE application_id = ?");
            $up->execute([$status, $appId]);

            $shiftId = null;
            if ($status === 'accepted') {
                $shiftStmt = $this->db->prepare("INSERT INTO shifts (job_id, worker_id, status) VALUES (?, ?, 'upcoming')");
                $shiftStmt->execute([$app['job_id'], $app['worker_id']]);
                $shiftId = (int)$this->db->lastInsertId();

                $newSlots = $app['slots_filled'] + 1;
                $newJobStatus = ($newSlots >= $app['slots_needed']) ? 'filled' : 'open';
                $upJob = $this->db->prepare("UPDATE job_posts SET slots_filled = ?, status = ? WHERE job_id = ?");
                $upJob->execute([$newSlots, $newJobStatus, $app['job_id']]);

                $notif = $this->db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, 'Shift Confirmed', 'You were accepted for a shift!', 'application_update')");
                $notif->execute([$app['worker_id']]);
            }

            $this->db->commit();
            Response::success([
                'application_id' => $appId,
                'status'         => $status,
                'shift_id'       => $shiftId
            ], "Application status updated to {$status}");
        } catch (\Exception $e) {
            $this->db->rollBack();
            Response::error('Failed to update application: ' . $e->getMessage(), 500);
        }
    }
}
