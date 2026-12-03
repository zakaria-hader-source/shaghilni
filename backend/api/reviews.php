<?php
// ============================================================================
// API Endpoint: /api/reviews.php
// ============================================================================

require_once __DIR__ . '/../config/Database.php';
require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../controllers/ReviewController.php';

use Helpers\Response;
use Controllers\ReviewController;

$controller = new ReviewController();
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$data = Response::getBody();

if ($method === 'POST') {
    if ($action === 'submit') {
        $controller->submitReview($data);
    } elseif ($action === 'favorite') {
        $controller->addFavorite($data);
    } elseif ($action === 'offer') {
        $controller->sendPermanentOffer($data);
    } elseif ($action === 'respond_offer') {
        $controller->respondPermanentOffer($data);
    } else {
        Response::error('Invalid review action', 400);
    }
} else {
    Response::error('Method not allowed', 405);
}
