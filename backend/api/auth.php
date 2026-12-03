<?php
// ============================================================================
// API Endpoint: /api/auth.php
// ============================================================================

require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../controllers/AuthController.php';

use Helpers\Response;
use Controllers\AuthController;

$controller = new AuthController();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = Response::getBody();

if ($method === 'POST') {
    if ($action === 'login') {
        $controller->login($data);
    } elseif ($action === 'register_worker') {
        $controller->registerWorker($data);
    } elseif ($action === 'register_business') {
        $controller->registerBusiness($data);
    } else {
        Response::error('Invalid auth action', 400);
    }
} else {
    Response::error('Method not allowed', 405);
}
