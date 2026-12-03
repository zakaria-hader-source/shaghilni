<?php
require_once __DIR__ . '/includes/header.php';

$user = requireAuth('worker');
$pdo = getDB();
$workerId = $user['user_id'];

// Worker profile & skills
$wStmt = $pdo->prepare("SELECT * FROM workers WHERE worker_id = ?");
$wStmt->execute([$workerId]);
$worker = $wStmt->fetch();

$skStmt = $pdo->prepare("SELECT s.skill_id, s.name_en FROM worker_skills ws JOIN skills s ON ws.skill_id = s.skill_id WHERE ws.worker_id = ?");
$skStmt->execute([$workerId]);
$mySkills = $skStmt->fetchAll();
$mySkillIds = array_map(fn($r) => (int)$r['skill_id'], $mySkills);
$mySkillNames = array_column($mySkills, 'name_en');

// Categories for filter
$categories = $pdo->query("SELECT category_id, name_en, name_ar FROM job_categories ORDER BY category_id ASC")->fetchAll();

// Job Search & Filter inputs
$filterCity = trim($_GET['city'] ?? '');
$filterCat = (int)($_GET['category_id'] ?? 0);
$filterQ = trim($_GET['q'] ?? '');
$filterMinPay = (float)($_GET['min_pay'] ?? 0);

$jobSql = "SELECT j.*, b.business_name, b.average_rating AS store_rating, b.latitude, b.longitude, b.opening_hours, b.arrival_instructions, c.name_en AS cat_name,
    (SELECT COUNT(*) FROM applications WHERE job_id = j.job_id AND worker_id = ?) AS has_applied,
    (SELECT GROUP_CONCAT(s.name_en SEPARATOR ', ') FROM job_skills js JOIN skills s ON js.skill_id = s.skill_id WHERE js.job_id = j.job_id) AS required_skills,
    (SELECT GROUP_CONCAT(js.skill_id) FROM job_skills js WHERE js.job_id = j.job_id) AS required_skill_ids
    FROM job_posts j
    JOIN businesses b ON j.business_id = b.business_id
    JOIN job_categories c ON j.category_id = c.category_id
    WHERE j.status = 'open' AND j.slots_filled < j.slots_needed";
$jobParams = [$workerId];

if ($filterCity !== '') {
    $jobSql .= " AND j.city = ?";
    $jobParams[] = $filterCity;
}
if ($filterCat > 0) {
    $jobSql .= " AND j.category_id = ?";
    $jobParams[] = $filterCat;
}
if ($filterQ !== '') {
    $jobSql .= " AND (j.title LIKE ? OR j.description LIKE ? OR j.requirements LIKE ?)";
    $like = '%' . $filterQ . '%';
    $jobParams[] = $like;
    $jobParams[] = $like;
    $jobParams[] = $like;
}
if ($filterMinPay > 0) {
    $jobSql .= " AND j.hourly_pay >= ?";
    $jobParams[] = $filterMinPay;
}
$jobSql .= " ORDER BY (j.city = ?) DESC, j.date DESC, j.job_id DESC";
$jobParams[] = $worker['city'];

$openJobsStmt = $pdo->prepare($jobSql);
$openJobsStmt->execute($jobParams);
$openJobs = $openJobsStmt->fetchAll();

// My Shifts
$shiftsStmt = $pdo->prepare("SELECT s.*, j.title, j.date, j.start_time, j.end_time, j.hourly_pay, j.location_address,
    b.business_id, b.business_name,
    (SELECT review_id FROM reviews WHERE shift_id = s.shift_id AND reviewer_id = ?) AS has_reviewed
    FROM shifts s
    JOIN job_posts j ON s.job_id = j.job_id
    JOIN businesses b ON j.business_id = b.business_id
    WHERE s.worker_id = ?
    ORDER BY s.shift_id DESC");
$shiftsStmt->execute([$workerId, $workerId]);
$myShifts = $shiftsStmt->fetchAll();

// My Applications
$appsStmt = $pdo->prepare("SELECT a.*, j.title, j.date, j.hourly_pay, b.business_name
    FROM applications a
    JOIN job_posts j ON a.job_id = j.job_id
    JOIN businesses b ON j.business_id = b.business_id
    WHERE a.worker_id = ?
    ORDER BY a.application_id DESC");
$appsStmt->execute([$workerId]);
$myApps = $appsStmt->fetchAll();

// Permanent Offers
$offersStmt = $pdo->prepare("SELECT po.*, b.business_name, b.city
    FROM permanent_offers po
    JOIN businesses b ON po.business_id = b.business_id
    WHERE po.worker_id = ?
    ORDER BY po.offer_id DESC");
$offersStmt->execute([$workerId]);
$offers = $offersStmt->fetchAll();

// Stores that favorited this worker
$favStmt = $pdo->prepare("SELECT sf.*, b.business_name, b.business_type, b.city
    FROM store_favorites sf
    JOIN businesses b ON sf.business_id = b.business_id
    WHERE sf.worker_id = ?
    ORDER BY sf.created_at DESC");
$favStmt->execute([$workerId]);
$favoritedBy = $favStmt->fetchAll();

// Earnings Summary
$earnStmt = $pdo->prepare("SELECT COALESCE(SUM(total_pay), 0) AS total_earned, COALESCE(SUM(total_hours), 0) AS total_hrs
    FROM shifts WHERE worker_id = ? AND status IN ('completed', 'dismissed_early')");
$earnStmt->execute([$workerId]);
$earnRow = $earnStmt->fetch();
$totalEarned = (float)$earnRow['total_earned'];
$totalHoursWorked = (float)$earnRow['total_hrs'];
?>

<!-- Stats Overview -->
<div class="row g-3 mb-4">
    <div class="col-md-3">
        <div class="stat-card">
            <div class="text-muted small">Worker Rating</div>
            <div class="fs-4 fw-bold text-warning">
                <i class="fa-solid fa-star"></i> <?= number_format((float)$worker['average_rating'], 1) ?> / 5.0
            </div>
            <div class="small text-muted"><?= (int)$worker['total_completed_shifts'] ?> Shifts Completed</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #10b981;">
            <div class="text-muted small">Total Earnings</div>
            <div class="fs-4 fw-bold text-success"><?= number_format($totalEarned, 2) ?> <small class="fs-6">JOD</small></div>
            <div class="small text-muted"><?= number_format($totalHoursWorked, 1) ?> total hours worked</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #f59e0b;">
            <div class="text-muted small">Availability &amp; City</div>
            <div class="fs-4 fw-bold text-capitalize text-primary"><?= e($worker['availability_status']) ?></div>
            <div class="small text-muted"><?= e($worker['city']) ?><?= $worker['area'] ? ' (' . e($worker['area']) . ')' : '' ?></div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #8b5cf6;">
            <div class="text-muted small">Permanent Offers</div>
            <div class="fs-4 fw-bold" style="color: #8b5cf6;"><?= count($offers) ?> Received</div>
            <div class="small text-muted">"Try before you hire"</div>
        </div>
    </div>
</div>

<?php if ((float)$worker['average_rating'] > 0 && (float)$worker['average_rating'] < 2.0): ?>
    <div class="alert alert-danger shadow-sm mb-4">
        <i class="fa-solid fa-triangle-exclamation me-2"></i>
        <strong>Performance Warning:</strong> Your average rating is below 2.0★. Repeated low ratings may lead to suspension. You can dispute unfair ratings via "File Report" or in <a href="profile.php" class="alert-link">My Profile</a>.
    </div>
<?php endif; ?>

<!-- Pending Permanent Offers -->
<?php foreach ($offers as $offer): ?>
    <?php if ($offer['status'] === 'pending'): ?>
        <div class="alert alert-primary shadow-sm border-2 border-primary mb-4">
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                    <h5 class="alert-heading mb-1"><i class="fa-solid fa-handshake me-2"></i>Permanent Job Offer from <?= e($offer['business_name']) ?>!</h5>
                    <p class="mb-0">Position: <strong><?= e($offer['job_title']) ?></strong> | Monthly Salary: <strong><?= number_format((float)$offer['offered_salary'], 2) ?> JOD</strong></p>
                    <?php if (!empty($offer['description'])): ?>
                        <small class="text-muted"><?= e($offer['description']) ?></small>
                    <?php endif; ?>
                </div>
                <div class="d-flex gap-2">
                    <form action="actions/review_action.php" method="POST">
                        <input type="hidden" name="action" value="respond_offer">
                        <input type="hidden" name="offer_id" value="<?= (int)$offer['offer_id'] ?>">
                        <input type="hidden" name="status" value="accepted">
                        <button type="submit" class="btn btn-success btn-sm"><i class="fa-solid fa-check me-1"></i>Accept Offer</button>
                    </form>
                    <form action="actions/review_action.php" method="POST">
                        <input type="hidden" name="action" value="respond_offer">
                        <input type="hidden" name="offer_id" value="<?= (int)$offer['offer_id'] ?>">
                        <input type="hidden" name="status" value="declined">
                        <button type="submit" class="btn btn-outline-danger btn-sm">Decline</button>
                    </form>
                </div>
            </div>
        </div>
    <?php endif; ?>
<?php endforeach; ?>

<!-- Section 1: My Shifts & Time Tracking -->
<div class="card mb-4 shadow-sm border-0">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-calendar-check text-primary me-2"></i>My Shifts &amp; Time Tracking</h5>
        <span class="badge bg-light text-dark border"><?= count($myShifts) ?> Shifts</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Store / Job</th>
                        <th>Date &amp; Schedule</th>
                        <th>Rate &amp; Pay</th>
                        <th>Status</th>
                        <th>Check In / Out</th>
                        <th class="text-end">Actions</th>
                    </tr>
                </thead>
                <tbody>
                <?php if (empty($myShifts)): ?>
                    <tr><td colspan="6" class="text-center py-4 text-muted">No confirmed shifts yet. Apply to open jobs below!</td></tr>
                <?php else: ?>
                    <?php foreach ($myShifts as $s): ?>
                        <tr>
                            <td>
                                <strong><?= e($s['business_name']) ?></strong><br>
                                <small class="text-muted"><?= e($s['title']) ?></small>
                            </td>
                            <td>
                                <?= e($s['date']) ?><br>
                                <small class="text-muted"><?= substr($s['start_time'], 0, 5) ?> - <?= substr($s['end_time'], 0, 5) ?></small>
                            </td>
                            <td>
                                <?= number_format((float)$s['hourly_pay'], 2) ?> JOD/hr<br>
                                <?php if ($s['total_pay'] !== null): ?>
                                    <span class="badge bg-success-subtle text-success fw-bold"><?= number_format((float)$s['total_pay'], 2) ?> JOD (<?= number_format((float)$s['total_hours'], 2) ?>h)</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php if ($s['status'] === 'upcoming'): ?>
                                    <span class="badge bg-secondary">Upcoming</span>
                                <?php elseif ($s['status'] === 'in_progress'): ?>
                                    <span class="badge bg-warning text-dark"><i class="fa-solid fa-spinner fa-spin me-1"></i>In Progress</span>
                                <?php elseif ($s['status'] === 'completed'): ?>
                                    <span class="badge bg-success">Completed</span>
                                <?php elseif ($s['status'] === 'dismissed_early'): ?>
                                    <span class="badge bg-danger" title="<?= e($s['early_dismiss_reason']) ?>">Dismissed Early</span>
                                <?php else: ?>
                                    <span class="badge bg-dark"><?= e(ucfirst(str_replace('_', ' ', $s['status']))) ?></span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <small class="text-muted">
                                    In: <?= $s['check_in_time'] ? date('H:i', strtotime($s['check_in_time'])) : '--:--' ?><br>
                                    Out: <?= $s['check_out_time'] ? date('H:i', strtotime($s['check_out_time'])) : '--:--' ?>
                                </small>
                            </td>
                            <td class="text-end text-nowrap">
                                <?php if ($s['status'] === 'upcoming'): ?>
                                    <form action="actions/shift_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="check_in">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-primary"><i class="fa-solid fa-location-dot me-1"></i>Check In</button>
                                    </form>
                                <?php endif; ?>

                                <?php if ($s['status'] === 'in_progress'): ?>
                                    <form action="actions/shift_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="check_out">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-success"><i class="fa-solid fa-flag-checkered me-1"></i>Check Out</button>
                                    </form>
                                    <button type="button" class="btn btn-sm btn-outline-danger" data-bs-toggle="modal" data-bs-target="#dismissModal<?= (int)$s['shift_id'] ?>">
                                        Early Dismiss
                                    </button>
                                <?php endif; ?>

                                <?php if (in_array($s['status'], ['completed', 'dismissed_early'], true)): ?>
                                    <?php if (!$s['has_reviewed']): ?>
                                        <button type="button" class="btn btn-sm btn-warning" data-bs-toggle="modal" data-bs-target="#rateModal<?= (int)$s['shift_id'] ?>">
                                            <i class="fa-solid fa-star me-1"></i>Rate Store
                                        </button>
                                    <?php else: ?>
                                        <span class="badge bg-light text-muted border me-1"><i class="fa-solid fa-check me-1"></i>Rated</span>
                                    <?php endif; ?>
                                <?php endif; ?>

                                <button type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="modal" data-bs-target="#reportShiftModal<?= (int)$s['shift_id'] ?>" title="File a Report">
                                    <i class="fa-solid fa-flag"></i>
                                </button>
                            </td>
                        </tr>

                        <!-- Early Dismiss Modal -->
                        <div class="modal fade" id="dismissModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/shift_action.php" method="POST">
                                        <input type="hidden" name="action" value="early_dismiss">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header bg-danger text-white">
                                            <h5 class="modal-title"><i class="fa-solid fa-triangle-exclamation me-2"></i>Early Dismiss — Permanent Record</h5>
                                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="alert alert-warning small">This reason, timestamp, and notes are stored permanently and cannot be edited.</div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Reason <span class="text-danger">*</span></label>
                                                <select name="early_dismiss_reason" class="form-select" required>
                                                    <option value="">-- Choose reason --</option>
                                                    <option value="Personal or family emergency">Personal or family emergency</option>
                                                    <option value="Illness">Illness</option>
                                                    <option value="Unsafe working conditions">Unsafe working conditions</option>
                                                    <option value="Harassment or disrespect">Harassment or disrespect</option>
                                                    <option value="Work differs from the order description">Work differs from the order description</option>
                                                    <option value="Store did not pay or follow the agreed rate">Store did not pay or follow the agreed rate</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Notes (Required if "Other")</label>
                                                <textarea name="early_dismiss_notes" class="form-control" rows="3" placeholder="Provide factual details..."></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                            <button type="submit" class="btn btn-danger">Confirm Early Dismiss</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>

                        <!-- Rate Store Modal -->
                        <div class="modal fade" id="rateModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/review_action.php" method="POST">
                                        <input type="hidden" name="action" value="submit_review">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header">
                                            <h5 class="modal-title">Rate <?= e($s['business_name']) ?></h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Star Rating (1 to 5)</label>
                                                <select name="rating" class="form-select" required>
                                                    <option value="5">5 Stars - Excellent</option>
                                                    <option value="4">4 Stars - Very Good</option>
                                                    <option value="3">3 Stars - Average</option>
                                                    <option value="2">2 Stars - Poor</option>
                                                    <option value="1">1 Star - Very Bad</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Comment</label>
                                                <textarea name="comment" class="form-control" rows="3" maxlength="500"></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                                            <button type="submit" class="btn btn-warning">Submit Rating</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>

                        <!-- File Report Modal -->
                        <div class="modal fade" id="reportShiftModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/admin_action.php" method="POST">
                                        <input type="hidden" name="action" value="file_report">
                                        <input type="hidden" name="reported_id" value="<?= (int)$s['business_id'] ?>">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header">
                                            <h5 class="modal-title"><i class="fa-solid fa-flag text-danger me-2"></i>Report <?= e($s['business_name']) ?></h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Reason <span class="text-danger">*</span></label>
                                                <select name="reason" class="form-select" required>
                                                    <option value="Payment dispute / underpayment">Payment dispute / underpayment</option>
                                                    <option value="Unfair rating dispute">Unfair rating dispute</option>
                                                    <option value="Unsafe working environment">Unsafe working environment</option>
                                                    <option value="Harassment or misconduct">Harassment or misconduct</option>
                                                    <option value="Other complaint">Other complaint</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Details</label>
                                                <textarea name="details" class="form-control" rows="3" placeholder="Explain what happened..." required></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                            <button type="submit" class="btn btn-danger">Submit Report</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Section 2: Browse & Filter Open Job Orders -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-white py-3">
        <h5 class="mb-3 fw-bold"><i class="fa-solid fa-magnifying-glass text-primary me-2"></i>Browse Open Part-Time Shift Orders</h5>
        <form method="GET" class="row g-2">
            <div class="col-md-4">
                <input type="text" name="q" class="form-control form-control-sm" placeholder="Search job title, skill..." value="<?= e($filterQ) ?>">
            </div>
            <div class="col-md-3">
                <select name="city" class="form-select form-select-sm">
                    <option value="">All Cities</option>
                    <?php foreach (['Irbid', 'Amman', 'Zarqa', 'Aqaba', 'Salt'] as $c): ?>
                        <option value="<?= e($c) ?>" <?= $filterCity === $c ? 'selected' : '' ?>><?= e($c) ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div class="col-md-3">
                <select name="category_id" class="form-select form-select-sm">
                    <option value="0">All Categories</option>
                    <?php foreach ($categories as $cat): ?>
                        <option value="<?= (int)$cat['category_id'] ?>" <?= $filterCat === (int)$cat['category_id'] ? 'selected' : '' ?>>
                            <?= e($cat['name_en']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div class="col-md-2 d-grid">
                <button type="submit" class="btn btn-primary btn-sm">Filter</button>
            </div>
        </form>
    </div>
    <div class="card-body">
        <?php if (empty($openJobs)): ?>
            <p class="text-muted text-center py-3 mb-0">No matching open shift orders found.</p>
        <?php else: ?>
            <div class="row g-3">
                <?php foreach ($openJobs as $job): ?>
                    <?php
                    $isCityMatch = (strcasecmp($job['city'], $worker['city']) === 0);
                    $jobSkillIds = !empty($job['required_skill_ids']) ? array_map('intval', explode(',', $job['required_skill_ids'])) : [];
                    $isSkillMatch = !empty(array_intersect($mySkillIds, $jobSkillIds));
                    if (!$isSkillMatch && empty($jobSkillIds)) {
                        foreach ($mySkillNames as $skName) {
                            $keyword = strtolower(explode(' ', $skName)[0]);
                            if ($keyword && (stripos($job['title'] . ' ' . $job['description'], $keyword) !== false)) {
                                $isSkillMatch = true;
                                break;
                            }
                        }
                    }
                    ?>
                    <div class="col-md-6">
                        <div class="border rounded-3 p-3 h-100 bg-white">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                    <h6 class="fw-bold mb-1 text-primary"><?= e($job['title']) ?></h6>
                                    <span class="badge bg-info-subtle text-info border"><?= e($job['cat_name']) ?></span>
                                    <?php if ($isCityMatch || $isSkillMatch): ?>
                                        <span class="badge bg-success-subtle text-success border">Good Match</span>
                                    <?php endif; ?>
                                    <?php if (($job['gender_preference'] ?? 'any') !== 'any'): ?>
                                        <span class="badge bg-secondary-subtle text-dark border"><?= e(ucfirst($job['gender_preference'])) ?> only</span>
                                    <?php endif; ?>
                                </div>
                                <span class="badge bg-success fs-6"><?= number_format((float)$job['hourly_pay'], 2) ?> JOD/hr</span>
                            </div>
                            <p class="small text-muted mb-2"><?= e($job['description']) ?></p>
                            <?php if (!empty($job['required_skills'])): ?>
                                <div class="mb-2">
                                    <?php foreach (explode(', ', $job['required_skills']) as $rsk): ?>
                                        <span class="badge bg-light text-primary border me-1"><?= e($rsk) ?></span>
                                    <?php endforeach; ?>
                                </div>
                            <?php endif; ?>
                            <div class="small text-secondary mb-3">
                                <div><i class="fa-solid fa-store me-1"></i><strong><?= e($job['business_name']) ?></strong> (<?= number_format((float)$job['store_rating'], 1) ?>★)</div>
                                <div>
                                    <i class="fa-solid fa-location-dot me-1"></i><?= e($job['location_address']) ?>, <?= e($job['city']) ?>
                                    <?php if (!empty($job['latitude']) && !empty($job['longitude'])): ?>
                                        <a href="https://www.openstreetmap.org/?mlat=<?= e($job['latitude']) ?>&mlon=<?= e($job['longitude']) ?>#map=16/<?= e($job['latitude']) ?>/<?= e($job['longitude']) ?>" target="_blank" class="ms-1 small text-decoration-none">[Map]</a>
                                    <?php endif; ?>
                                </div>
                                <div><i class="fa-regular fa-calendar me-1"></i><?= e($job['date']) ?> (<?= substr($job['start_time'], 0, 5) ?> - <?= substr($job['end_time'], 0, 5) ?>)</div>
                                <?php if (!empty($job['dress_code']) || !empty($job['language_preference'])): ?>
                                    <div>
                                        <?php if (!empty($job['dress_code'])): ?><span class="me-2"><i class="fa-solid fa-shirt me-1"></i><?= e($job['dress_code']) ?></span><?php endif; ?>
                                        <?php if (!empty($job['language_preference'])): ?><span><i class="fa-solid fa-language me-1"></i><?= e($job['language_preference']) ?></span><?php endif; ?>
                                    </div>
                                <?php endif; ?>
                                <?php if (!empty($job['arrival_instructions'])): ?>
                                    <div class="text-muted"><i class="fa-solid fa-door-open me-1"></i><?= e($job['arrival_instructions']) ?></div>
                                <?php endif; ?>
                                <div><i class="fa-solid fa-users me-1"></i>Slots: <?= (int)$job['slots_filled'] ?> / <?= (int)$job['slots_needed'] ?> filled</div>
                            </div>

                            <?php if ((int)$job['has_applied'] > 0): ?>
                                <button class="btn btn-secondary btn-sm w-100" disabled><i class="fa-solid fa-check me-1"></i>Already Applied</button>
                            <?php else: ?>
                                <form action="actions/job_action.php" method="POST">
                                    <input type="hidden" name="action" value="apply">
                                    <input type="hidden" name="job_id" value="<?= (int)$job['job_id'] ?>">
                                    <div class="input-group input-group-sm">
                                        <input type="text" name="message" class="form-control" placeholder="Optional cover note...">
                                        <button type="submit" class="btn btn-primary"><i class="fa-solid fa-paper-plane me-1"></i>Apply</button>
                                    </div>
                                </form>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</div>

<!-- Row: My Applications & Stores That Favorited Me -->
<div class="row g-4">
    <div class="col-lg-6">
        <div class="card shadow-sm border-0 h-100">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-paper-plane text-primary me-2"></i>My Applications</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Job &amp; Store</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($myApps)): ?>
                            <tr><td colspan="4" class="text-center py-4 text-muted">No applications submitted yet.</td></tr>
                        <?php else: ?>
                            <?php foreach ($myApps as $app): ?>
                                <tr>
                                    <td>
                                        <strong class="small"><?= e($app['title']) ?></strong><br>
                                        <small class="text-muted"><?= e($app['business_name']) ?></small>
                                    </td>
                                    <td class="small"><?= e($app['date']) ?></td>
                                    <td>
                                        <?php
                                        $appBadge = match ($app['status']) {
                                            'accepted' => 'bg-success',
                                            'rejected' => 'bg-danger',
                                            'withdrawn' => 'bg-secondary',
                                            default => 'bg-warning text-dark'
                                        };
                                        ?>
                                        <span class="badge <?= $appBadge ?>"><?= e(ucfirst($app['status'])) ?></span>
                                    </td>
                                    <td class="text-end">
                                        <?php if ($app['status'] === 'pending'): ?>
                                            <form action="actions/job_action.php" method="POST" class="d-inline">
                                                <input type="hidden" name="action" value="withdraw_application">
                                                <input type="hidden" name="application_id" value="<?= (int)$app['application_id'] ?>">
                                                <button type="submit" class="btn btn-sm btn-outline-secondary">Withdraw</button>
                                            </form>
                                        <?php else: ?>
                                            <span class="text-muted small">--</span>
                                        <?php endif; ?>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    <div class="col-lg-6">
        <div class="card shadow-sm border-0 h-100">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-heart text-danger me-2"></i>Stores That Favorited Me</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Store</th>
                                <th>Direct Call Consent</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($favoritedBy)): ?>
                            <tr><td colspan="3" class="text-center py-4 text-muted">No stores have added you to favorites yet.</td></tr>
                        <?php else: ?>
                            <?php foreach ($favoritedBy as $fav): ?>
                                <tr>
                                    <td>
                                        <strong class="small"><?= e($fav['business_name']) ?></strong><br>
                                        <small class="text-muted"><?= e($fav['business_type']) ?> • <?= e($fav['city']) ?></small>
                                    </td>
                                    <td>
                                        <form action="actions/review_action.php" method="POST" class="d-inline">
                                            <input type="hidden" name="action" value="toggle_direct_call">
                                            <input type="hidden" name="business_id" value="<?= (int)$fav['business_id'] ?>">
                                            <input type="hidden" name="allow_direct_call" value="<?= (int)$fav['allow_direct_call'] ? '0' : '1' ?>">
                                            <button type="submit" class="btn btn-sm <?= (int)$fav['allow_direct_call'] ? 'btn-success' : 'btn-outline-secondary' ?>">
                                                <?= (int)$fav['allow_direct_call'] ? '<i class="fa-solid fa-phone me-1"></i>Allowed' : '<i class="fa-solid fa-phone-slash me-1"></i>Off' ?>
                                            </button>
                                        </form>
                                    </td>
                                    <td class="text-end">
                                        <form action="actions/review_action.php" method="POST" class="d-inline">
                                            <input type="hidden" name="action" value="remove_favorite">
                                            <input type="hidden" name="business_id" value="<?= (int)$fav['business_id'] ?>">
                                            <button type="submit" class="btn btn-sm btn-outline-danger">Remove</button>
                                        </form>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
