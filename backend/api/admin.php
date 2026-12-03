<?php
// ============================================================================
// API Endpoint: /api/admin.php
// ============================================================================

require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../controllers/AdminController.php';

use Helpers\Response;
use Controllers\AdminController;

$controller = new AdminController();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = Response::getBody();

if ($method === 'GET') {
    if ($action === 'stats') {
        $controller->getPlatformStats();
    } elseif ($action === 'dismiss_logs') {
        $controller->getEarlyDismissAuditLogs();
    } elseif ($action === 'warnings') {
        $controller->getWarningUsers();
    } else {
        Response::error('Invalid admin GET action', 400);
    }
} elseif ($method === 'POST') {
    if ($action === 'verify') {
        $businessId = (int)($data['business_id'] ?? 0);
        $controller->verifyBusiness($businessId);
    } else {
        Response::error('Invalid admin POST action', 400);
    }
} else {
    Response::error('Method not allowed', 405);
}
