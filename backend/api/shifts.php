<?php
// ============================================================================
// API Endpoint: /api/shifts.php
// ============================================================================

require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../controllers/ShiftController.php';

use Helpers\Response;
use Controllers\ShiftController;

$controller = new ShiftController();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = Response::getBody();

if ($method === 'GET') {
    if (isset($_GET['worker_id'])) {
        $controller->getWorkerShifts((int)$_GET['worker_id']);
    } elseif (isset($_GET['business_id'])) {
        $controller->getStoreShifts((int)$_GET['business_id']);
    } else {
        Response::error('Either worker_id or business_id is required', 400);
    }
} elseif ($method === 'POST') {
    if ($action === 'check_in') {
        $controller->checkIn($data);
    } elseif ($action === 'check_out') {
        $controller->checkOut($data);
    } elseif ($action === 'early_dismiss') {
        $controller->dismissEarly($data);
    } else {
        Response::error('Invalid shift action', 400);
    }
} else {
    Response::error('Method not allowed', 405);
}
