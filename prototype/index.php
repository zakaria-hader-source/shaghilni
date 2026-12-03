<?php
require_once __DIR__ . '/includes/header.php';

$pdo = getDB();

// Live open jobs preview from database
$previewJobs = $pdo->query("SELECT j.job_id, j.title, j.city, j.location_address, j.date, j.start_time, j.end_time, j.hourly_pay, j.slots_needed, j.slots_filled,
    b.business_name, c.name_en AS cat_name
    FROM job_posts j
    JOIN businesses b ON j.business_id = b.business_id
    JOIN job_categories c ON j.category_id = c.category_id
    WHERE j.status = 'open'
    ORDER BY j.date DESC, j.job_id DESC
    LIMIT 4")->fetchAll();

$stats = [
    'workers'    => (int)$pdo->query("SELECT COUNT(*) FROM workers")->fetchColumn(),
    'businesses' => (int)$pdo->query("SELECT COUNT(*) FROM businesses WHERE is_verified = TRUE")->fetchColumn(),
    'shifts'     => (int)$pdo->query("SELECT COUNT(*) FROM shifts WHERE status = 'completed'")->fetchColumn(),
];
?>

<div class="p-4 p-md-5 mb-4 rounded-4 bg-white border shadow-sm">
    <div class="row align-items-center g-4">
        <div class="col-lg-8">
            <span class="badge bg-primary-subtle text-primary border border-primary-subtle mb-2 px-3 py-2">
                <i class="fa-solid fa-location-dot me-1"></i> Launching in Irbid, Jordan
            </span>
            <h1 class="display-5 fw-bold text-dark mb-3">
                شغلني <span class="text-primary">(Shaghelny)</span>
            </h1>
            <p class="lead text-secondary mb-4">
                Connecting local stores, cafés, and restaurants with reliable part-time workers. Order help by the hour, track working time &amp; earnings, rate both sides, and transition top performers to permanent hires.
            </p>
            <div class="d-flex flex-wrap gap-2">
                <?php if ($currentUser): ?>
                    <a href="<?= e(dashboardPathForRole($currentUser['role'])) ?>" class="btn btn-primary btn-lg px-4">
                        <i class="fa-solid fa-gauge-high me-2"></i>Go to My Dashboard
                    </a>
                    <a href="profile.php" class="btn btn-outline-secondary btn-lg px-4">
                        <i class="fa-solid fa-user-gear me-2"></i>My Profile
                    </a>
                <?php else: ?>
                    <a href="login.php" class="btn btn-primary btn-lg px-4">
                        <i class="fa-solid fa-right-to-bracket me-2"></i>Sign In
                    </a>
                    <a href="register.php?tab=worker" class="btn btn-success btn-lg px-4">
                        <i class="fa-solid fa-user-graduate me-2"></i>Register as Part-Timer
                    </a>
                    <a href="register.php?tab=business" class="btn btn-outline-primary btn-lg px-4">
                        <i class="fa-solid fa-store me-2"></i>Register Store
                    </a>
                <?php endif; ?>
            </div>
        </div>
        <div class="col-lg-4">
            <div class="row g-2 text-center">
                <div class="col-4 col-lg-12">
                    <div class="p-3 rounded-3 bg-light border">
                        <div class="fs-4 fw-bold text-success"><?= $stats['workers'] ?>+</div>
                        <div class="small text-muted">Registered Part-Timers</div>
                    </div>
                </div>
                <div class="col-4 col-lg-12">
                    <div class="p-3 rounded-3 bg-light border">
                        <div class="fs-4 fw-bold text-primary"><?= $stats['businesses'] ?>+</div>
                        <div class="small text-muted">Verified Stores</div>
                    </div>
                </div>
                <div class="col-4 col-lg-12">
                    <div class="p-3 rounded-3 bg-light border">
                        <div class="fs-4 fw-bold text-warning"><?= $stats['shifts'] ?>+</div>
                        <div class="small text-muted">Completed Shifts</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- How It Works -->
<div class="row g-3 mb-4">
    <div class="col-md-4">
        <div class="card h-100 p-3">
            <div class="d-flex align-items-center mb-2">
                <div class="bg-primary text-white rounded-3 p-2 me-3"><i class="fa-solid fa-bolt"></i></div>
                <h6 class="fw-bold mb-0">1-Click Store Orders</h6>
            </div>
            <p class="small text-muted mb-0">Verified stores post temporary shifts with hourly pay (JOD), required skills, and slots needed.</p>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card h-100 p-3">
            <div class="d-flex align-items-center mb-2">
                <div class="bg-success text-white rounded-3 p-2 me-3"><i class="fa-solid fa-clock"></i></div>
                <h6 class="fw-bold mb-0">Time Tracking &amp; Early Dismiss</h6>
            </div>
            <p class="small text-muted mb-0">Check-in/check-out calculates exact hours &amp; pay. Early dismissals lock a permanent reason &amp; audit record.</p>
        </div>
    </div>
    <div class="col-md-4">
        <div class="card h-100 p-3">
            <div class="d-flex align-items-center mb-2">
                <div class="bg-warning text-dark rounded-3 p-2 me-3"><i class="fa-solid fa-handshake"></i></div>
                <h6 class="fw-bold mb-0">Ratings &amp; Permanent Hire</h6>
            </div>
            <p class="small text-muted mb-0">Two-way 5-star reviews, favorites with direct call consent, and "try before you hire" permanent offers.</p>
        </div>
    </div>
</div>

<!-- Live Open Shifts Preview -->
<div class="card shadow-sm border-0">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-briefcase text-primary me-2"></i>Latest Open Shifts</h5>
        <?php if (!$currentUser): ?>
            <a href="login.php" class="btn btn-sm btn-outline-primary">Sign in to Apply</a>
        <?php endif; ?>
    </div>
    <div class="card-body">
        <?php if (empty($previewJobs)): ?>
            <p class="text-muted mb-0">No open shifts available right now. Sign in as a verified Store to post a new shift order!</p>
        <?php else: ?>
            <div class="row g-3">
                <?php foreach ($previewJobs as $job): ?>
                    <div class="col-md-6">
                        <div class="border rounded-3 p-3 h-100 bg-light-subtle">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                    <h6 class="fw-bold mb-1"><?= e($job['title']) ?></h6>
                                    <span class="badge bg-info-subtle text-info border"><?= e($job['cat_name']) ?></span>
                                </div>
                                <span class="badge bg-success fs-6"><?= number_format((float)$job['hourly_pay'], 2) ?> JOD/hr</span>
                            </div>
                            <div class="small text-secondary">
                                <div><i class="fa-solid fa-store me-1"></i> <?= e($job['business_name']) ?></div>
                                <div><i class="fa-solid fa-location-dot me-1"></i> <?= e($job['location_address']) ?>, <?= e($job['city']) ?></div>
                                <div><i class="fa-regular fa-calendar me-1"></i> <?= e($job['date']) ?> (<?= substr($job['start_time'], 0, 5) ?> - <?= substr($job['end_time'], 0, 5) ?>)</div>
                            </div>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
