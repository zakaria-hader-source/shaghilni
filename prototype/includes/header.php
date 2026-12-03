<?php
require_once __DIR__ . '/../config/db.php';

$currentUser = currentUser();
$unreadNotifs = $currentUser ? getUnreadNotificationCount($currentUser['user_id']) : 0;
$currentPage = basename($_SERVER['PHP_SELF']);
?>
<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>شغلني — Shaghelny</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <style>
        :root {
            --primary-color: #1e3a8a;
            --accent-color: #0284c7;
            --bg-light: #f8fafc;
        }
        body {
            background-color: var(--bg-light);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        main.container {
            flex: 1;
        }
        .navbar-brand {
            font-weight: 700;
            letter-spacing: -0.5px;
        }
        .card {
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.05);
        }
        .badge-role {
            font-size: 0.72rem;
            text-transform: uppercase;
            padding: 0.35em 0.65em;
            border-radius: 6px;
        }
        .badge-role-worker { background-color: #10b981; color: white; }
        .badge-role-business { background-color: #3b82f6; color: white; }
        .badge-role-admin { background-color: #8b5cf6; color: white; }
        .stat-card {
            background: white;
            padding: 1.25rem;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            border-left: 4px solid var(--accent-color);
        }
    </style>
</head>
<body>

<nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm">
    <div class="container">
        <a class="navbar-brand text-white" href="index.php">
            <i class="fa-solid fa-bolt text-warning me-2"></i>شغلني <span class="text-white-50 fs-6 fw-normal">| Shaghelny</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navContent">
            <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navContent">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                <li class="nav-item">
                    <a class="nav-link <?= $currentPage === 'index.php' ? 'active' : '' ?>" href="index.php">
                        <i class="fa-solid fa-house me-1"></i> Home
                    </a>
                </li>
                <?php if ($currentUser): ?>
                    <?php $dashUrl = dashboardPathForRole($currentUser['role']); ?>
                    <li class="nav-item">
                        <a class="nav-link <?= $currentPage === $dashUrl ? 'active' : '' ?>" href="<?= e($dashUrl) ?>">
                            <i class="fa-solid fa-gauge-high me-1"></i> Dashboard
                        </a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link <?= $currentPage === 'notifications.php' ? 'active' : '' ?>" href="notifications.php">
                            <i class="fa-solid fa-bell me-1"></i> Notifications
                            <?php if ($unreadNotifs > 0): ?>
                                <span class="badge rounded-pill bg-danger ms-1"><?= $unreadNotifs ?></span>
                            <?php endif; ?>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link <?= $currentPage === 'profile.php' ? 'active' : '' ?>" href="profile.php">
                            <i class="fa-solid fa-user-gear me-1"></i> Profile
                        </a>
                    </li>
                <?php endif; ?>
            </ul>

            <div class="d-flex align-items-center gap-2">
                <?php if ($currentUser): ?>
                    <?php $avatarPath = ($currentUser['role'] === 'business' && !empty($currentUser['store_logo'])) ? $currentUser['store_logo'] : ($currentUser['profile_picture'] ?? null); ?>
                    <?php if (!empty($avatarPath)): ?>
                        <img src="<?= e($avatarPath) ?>" alt="Avatar" class="rounded-circle border border-secondary object-fit-cover d-none d-sm-block" style="width:34px;height:34px;">
                    <?php endif; ?>
                    <div class="me-2 text-white text-end d-none d-sm-block">
                        <div class="small fw-bold lh-sm"><?= e($currentUser['display_name']) ?></div>
                        <span class="badge badge-role badge-role-<?= e($currentUser['role']) ?>">
                            <?= $currentUser['role'] === 'business' ? 'Store' : ucfirst($currentUser['role']) ?>
                        </span>
                        <span class="badge bg-secondary"><?= e($currentUser['city']) ?></span>
                    </div>
                    <form action="actions/auth_action.php" method="POST" class="d-inline">
                        <input type="hidden" name="action" value="logout">
                        <button type="submit" class="btn btn-outline-light btn-sm">
                            <i class="fa-solid fa-right-from-bracket me-1"></i> Logout
                        </button>
                    </form>
                <?php else: ?>
                    <a href="login.php" class="btn btn-outline-light btn-sm <?= $currentPage === 'login.php' ? 'active' : '' ?>">
                        <i class="fa-solid fa-right-to-bracket me-1"></i> Login
                    </a>
                    <a href="register.php" class="btn btn-primary btn-sm <?= $currentPage === 'register.php' ? 'active' : '' ?>">
                        <i class="fa-solid fa-user-plus me-1"></i> Register
                    </a>
                <?php endif; ?>
            </div>
        </div>
    </div>
</nav>

<main class="container py-4">
    <?php if (isset($_SESSION['flash_success'])): ?>
        <div class="alert alert-success alert-dismissible fade show" role="alert">
            <i class="fa-solid fa-circle-check me-2"></i><?= e($_SESSION['flash_success']) ?>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
        <?php unset($_SESSION['flash_success']); ?>
    <?php endif; ?>

    <?php if (isset($_SESSION['flash_error'])): ?>
        <div class="alert alert-danger alert-dismissible fade show" role="alert">
            <i class="fa-solid fa-circle-exclamation me-2"></i><?= e($_SESSION['flash_error']) ?>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
        <?php unset($_SESSION['flash_error']); ?>
    <?php endif; ?>
