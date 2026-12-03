<?php
// ============================================================================
// API Endpoint: /api/jobs.php
// ============================================================================

require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../controllers/JobController.php';

use Helpers\Response;
use Controllers\JobController;

$controller = new JobController();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = Response::getBody();

if ($method === 'GET') {
    if ($action === 'applicants') {
        $jobId = (int)($_GET['job_id'] ?? 0);
        $businessId = (int)($_GET['business_id'] ?? 0);
        $controller->listApplicants($jobId, $businessId);
    } else {
        $controller->listJobs($_GET);
    }
} elseif ($method === 'POST') {
    if ($action === 'create') {
        $controller->createJob($data);
    } elseif ($action === 'apply') {
        $controller->apply($data);
    } elseif ($action === 'respond') {
        $controller->respondApplication($data);
    } else {
        Response::error('Invalid jobs action', 400);
    }
} else {
    Response::error('Method not allowed', 405);
}
