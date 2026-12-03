<?php
require_once __DIR__ . '/includes/header.php';

$user = requireAuth('business');
$pdo = getDB();
$businessId = $user['user_id'];

// Store info
$bStmt = $pdo->prepare("SELECT * FROM businesses WHERE business_id = ?");
$bStmt->execute([$businessId]);
$business = $bStmt->fetch();

// Job Orders
$jobsStmt = $pdo->prepare("SELECT j.*, c.name_en AS cat_name,
    (SELECT COUNT(*) FROM applications WHERE job_id = j.job_id AND status = 'pending') AS pending_apps
    FROM job_posts j
    JOIN job_categories c ON j.category_id = c.category_id
    WHERE j.business_id = ?
    ORDER BY j.job_id DESC");
$jobsStmt->execute([$businessId]);
$storeJobs = $jobsStmt->fetchAll();

// Pending Applications with worker skills and profile fields
$appsStmt = $pdo->prepare("SELECT a.*, j.title AS job_title, w.first_name, w.last_name, w.city AS worker_city, w.area AS worker_area,
    w.average_rating, w.total_completed_shifts, w.gender, w.is_studying, w.university, w.languages, w.work_experience, w.preferred_payment_method,
    u.profile_picture,
    TIMESTAMPDIFF(YEAR, w.date_of_birth, CURDATE()) AS worker_age,
    (SELECT GROUP_CONCAT(s.name_en SEPARATOR ', ') FROM worker_skills ws JOIN skills s ON ws.skill_id = s.skill_id WHERE ws.worker_id = w.worker_id) AS worker_skills
    FROM applications a
    JOIN job_posts j ON a.job_id = j.job_id
    JOIN workers w ON a.worker_id = w.worker_id
    JOIN users u ON w.worker_id = u.user_id
    WHERE j.business_id = ? AND a.status = 'pending'
    ORDER BY a.application_id DESC");
$appsStmt->execute([$businessId]);
$pendingApps = $appsStmt->fetchAll();

// Shifts Oversight
$shiftsStmt = $pdo->prepare("SELECT s.*, j.title AS job_title, j.hourly_pay,
    w.worker_id, w.first_name, w.last_name, w.average_rating AS worker_rating,
    (SELECT review_id FROM reviews WHERE shift_id = s.shift_id AND reviewer_id = ?) AS has_reviewed,
    (SELECT 1 FROM store_favorites WHERE business_id = ? AND worker_id = w.worker_id) AS is_favorite
    FROM shifts s
    JOIN job_posts j ON s.job_id = j.job_id
    JOIN workers w ON s.worker_id = w.worker_id
    WHERE j.business_id = ?
    ORDER BY s.shift_id DESC");
$shiftsStmt->execute([$businessId, $businessId, $businessId]);
$storeShifts = $shiftsStmt->fetchAll();

// Total Owed Summary
$owedStmt = $pdo->prepare("SELECT COALESCE(SUM(s.total_pay), 0) AS total_owed, COALESCE(SUM(s.total_hours), 0) AS total_hrs
    FROM shifts s JOIN job_posts j ON s.job_id = j.job_id
    WHERE j.business_id = ? AND s.status IN ('completed', 'dismissed_early')");
$owedStmt->execute([$businessId]);
$owedRow = $owedStmt->fetch();

// Favorite Workers
$favStmt = $pdo->prepare("SELECT sf.*, w.first_name, w.last_name, w.average_rating, w.availability_status, u.phone_number,
    (SELECT GROUP_CONCAT(s.name_en SEPARATOR ', ') FROM worker_skills ws JOIN skills s ON ws.skill_id = s.skill_id WHERE ws.worker_id = w.worker_id) AS worker_skills
    FROM store_favorites sf
    JOIN workers w ON sf.worker_id = w.worker_id
    JOIN users u ON w.worker_id = u.user_id
    WHERE sf.business_id = ?
    ORDER BY sf.created_at DESC");
$favStmt->execute([$businessId]);
$favorites = $favStmt->fetchAll();

// Permanent Offers Sent
$offersStmt = $pdo->prepare("SELECT po.*, w.first_name, w.last_name
    FROM permanent_offers po
    JOIN workers w ON po.worker_id = w.worker_id
    WHERE po.business_id = ?
    ORDER BY po.offer_id DESC");
$offersStmt->execute([$businessId]);
$sentOffers = $offersStmt->fetchAll();

$categories = $pdo->query("SELECT * FROM job_categories ORDER BY category_id ASC")->fetchAll();
$skills = $pdo->query("SELECT skill_id, name_en, name_ar FROM skills ORDER BY skill_id ASC")->fetchAll();
$isVerified = (bool)$business['is_verified'];
?>

<?php if (!$isVerified): ?>
    <div class="alert alert-warning shadow-sm border-warning mb-4">
        <i class="fa-solid fa-clock me-2"></i>
        <strong>Pending Admin Verification:</strong> Your store account is waiting for administrator approval. Once verified, you can publish part-timer orders.
    </div>
<?php endif; ?>

<?php if ((float)$business['average_rating'] > 0 && (float)$business['average_rating'] < 2.0): ?>
    <div class="alert alert-danger shadow-sm mb-4">
        <i class="fa-solid fa-triangle-exclamation me-2"></i>
        <strong>Warning:</strong> Your store's average rating is below 2.0★. Continued low ratings may lead to suspension.
    </div>
<?php endif; ?>

<!-- Stats Overview -->
<div class="row g-3 mb-4">
    <div class="col-md-3">
        <div class="stat-card">
            <div class="text-muted small">Store Rating</div>
            <div class="fs-4 fw-bold text-warning">
                <i class="fa-solid fa-star"></i> <?= number_format((float)$business['average_rating'], 1) ?> / 5.0
            </div>
            <div class="small text-muted"><?= $isVerified ? 'Verified Store' : 'Pending Verification' ?></div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #3b82f6;">
            <div class="text-muted small">Job Orders</div>
            <div class="fs-4 fw-bold text-primary"><?= count($storeJobs) ?> Posted</div>
            <div class="small text-muted"><?= count($pendingApps) ?> Pending Applicants</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #10b981;">
            <div class="text-muted small">Total Payroll Summary</div>
            <div class="fs-4 fw-bold text-success"><?= number_format((float)$owedRow['total_owed'], 2) ?> <small class="fs-6">JOD</small></div>
            <div class="small text-muted"><?= number_format((float)$owedRow['total_hrs'], 1) ?> shift hours recorded</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #8b5cf6;">
            <div class="text-muted small">Favorite Workers</div>
            <div class="fs-4 fw-bold" style="color: #8b5cf6;"><?= count($favorites) ?> Saved</div>
            <div class="small text-muted"><?= e($business['city']) ?></div>
        </div>
    </div>
</div>

<!-- Row 1: Order a Part-Timer + Pending Applicants -->
<div class="row g-4 mb-4">
    <div class="col-lg-5">
        <div class="card shadow-sm border-0 h-100">
            <div class="card-header bg-primary text-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-bolt me-2"></i>Order a Part-Timer</h5>
            </div>
            <div class="card-body">
                <form action="actions/job_action.php" method="POST">
                    <input type="hidden" name="action" value="create_job">
                    <input type="hidden" name="city" value="<?= e($business['city']) ?>">
                    <input type="hidden" name="location_address" value="<?= e($business['address']) ?>">

                    <fieldset <?= !$isVerified ? 'disabled' : '' ?>>
                        <div class="mb-3">
                            <label class="form-label fw-bold">Shift Title <span class="text-danger">*</span></label>
                            <input type="text" name="title" class="form-control" placeholder="e.g. Evening Waiter & Barista" required>
                        </div>

                        <div class="row g-2 mb-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Category</label>
                                <select name="category_id" class="form-select">
                                    <?php foreach ($categories as $cat): ?>
                                        <option value="<?= (int)$cat['category_id'] ?>"><?= e($cat['name_en']) ?> (<?= e($cat['name_ar']) ?>)</option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Part-Timers Needed</label>
                                <input type="number" name="slots_needed" class="form-control" value="<?= (int)($business['default_slots_needed'] ?? 1) ?>" min="1" max="20" required>
                            </div>
                        </div>

                        <div class="row g-2 mb-3">
                            <div class="col-md-4">
                                <label class="form-label fw-bold">Date</label>
                                <input type="date" name="date" class="form-control" value="<?= date('Y-m-d') ?>" min="<?= date('Y-m-d') ?>" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-bold">Start Time</label>
                                <input type="time" name="start_time" class="form-control" value="17:00" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-bold">End Time</label>
                                <input type="time" name="end_time" class="form-control" value="22:00" required>
                            </div>
                        </div>

                        <div class="row g-2 mb-3">
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Pay Per Hour (JOD) <span class="text-danger">*</span></label>
                                <div class="input-group">
                                    <input type="number" step="0.25" name="hourly_pay" class="form-control" value="<?= number_format((float)($business['default_hourly_pay'] ?? 3.50), 2, '.', '') ?>" min="1" required>
                                    <span class="input-group-text">JOD</span>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-bold">Gender Preference</label>
                                <select name="gender_preference" class="form-select">
                                    <option value="any">Any</option>
                                    <option value="male">Male Only</option>
                                    <option value="female">Female Only</option>
                                </select>
                            </div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label fw-bold">Required Skills</label>
                            <div class="row g-1 border rounded-3 p-2 bg-light">
                                <?php foreach ($skills as $sk): ?>
                                    <div class="col-6">
                                        <div class="form-check">
                                            <input class="form-check-input" type="checkbox" name="skills[]" value="<?= (int)$sk['skill_id'] ?>" id="job_sk_<?= (int)$sk['skill_id'] ?>">
                                            <label class="form-check-label small" for="job_sk_<?= (int)$sk['skill_id'] ?>"><?= e($sk['name_en']) ?></label>
                                        </div>
                                    </div>
                                <?php endforeach; ?>
                            </div>
                        </div>

                        <div class="row g-2 mb-3">
                            <div class="col-md-6">
                                <label class="form-label small fw-semibold">Language Preference</label>
                                <input type="text" name="language_preference" class="form-control form-control-sm" placeholder="e.g. Arabic, English">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label small fw-semibold">Dress Code</label>
                                <input type="text" name="dress_code" class="form-control form-control-sm" placeholder="e.g. Black pants & white shirt">
                            </div>
                        </div>

                        <div class="mb-3">
                            <label class="form-label fw-bold">Description &amp; Tasks <span class="text-danger">*</span></label>
                            <textarea name="description" class="form-control" rows="2" placeholder="<?= e($business['arrival_instructions'] ?: 'Tasks, entrance instructions, who to ask for...') ?>" required></textarea>
                        </div>

                        <div class="mb-3">
                            <label class="form-label small fw-semibold">Extra Requirements (Optional)</label>
                            <input type="text" name="requirements" class="form-control form-control-sm" placeholder="e.g. Prior POS experience">
                        </div>

                        <button type="submit" class="btn btn-primary w-100 py-2 fw-bold">
                            <i class="fa-solid fa-paper-plane me-2"></i>Publish Part-Timer Order
                        </button>
                    </fieldset>
                </form>
            </div>
        </div>
    </div>

    <div class="col-lg-7">
        <div class="card shadow-sm border-0 h-100">
            <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-users text-primary me-2"></i>Pending Applicant Requests</h5>
                <span class="badge bg-warning text-dark"><?= count($pendingApps) ?> Pending</span>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Worker &amp; Skills</th>
                                <th>Job Order</th>
                                <th>Rating &amp; Shifts</th>
                                <th class="text-end">Decision</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($pendingApps)): ?>
                            <tr><td colspan="4" class="text-center py-5 text-muted">No pending applicants at the moment.</td></tr>
                        <?php else: ?>
                            <?php foreach ($pendingApps as $app): ?>
                                <tr>
                                    <td>
                                        <div class="d-flex align-items-start gap-2">
                                            <?php if (!empty($app['profile_picture'])): ?>
                                                <img src="<?= e($app['profile_picture']) ?>" alt="Worker" class="rounded-circle border object-fit-cover" style="width:36px;height:36px;">
                                            <?php endif; ?>
                                            <div>
                                                <strong><?= e($app['first_name'] . ' ' . $app['last_name']) ?></strong><br>
                                                <small class="text-muted"><?= (int)$app['worker_age'] ?> yrs • <?= e(ucfirst($app['gender'])) ?> • <?= e($app['worker_city']) ?></small><br>
                                                <?php if ((int)$app['is_studying'] && !empty($app['university'])): ?>
                                                    <small class="text-secondary"><i class="fa-solid fa-graduation-cap me-1"></i><?= e($app['university']) ?></small><br>
                                                <?php endif; ?>
                                                <?php if (!empty($app['worker_skills'])): ?>
                                                    <small class="text-primary"><?= e($app['worker_skills']) ?></small>
                                                <?php endif; ?>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <span class="small fw-semibold"><?= e($app['job_title']) ?></span><br>
                                        <?php if (!empty($app['message'])): ?>
                                            <small class="text-muted fst-italic">"<?= e($app['message']) ?>"</small>
                                        <?php endif; ?>
                                    </td>
                                    <td>
                                        <span class="text-warning"><i class="fa-solid fa-star"></i> <?= number_format((float)$app['average_rating'], 1) ?></span><br>
                                        <small class="text-muted"><?= (int)$app['total_completed_shifts'] ?> shifts done</small>
                                    </td>
                                    <td class="text-end text-nowrap">
                                        <form action="actions/job_action.php" method="POST" class="d-inline">
                                            <input type="hidden" name="action" value="respond_application">
                                            <input type="hidden" name="application_id" value="<?= (int)$app['application_id'] ?>">
                                            <input type="hidden" name="status" value="accepted">
                                            <button type="submit" class="btn btn-sm btn-success"><i class="fa-solid fa-check me-1"></i>Accept</button>
                                        </form>
                                        <form action="actions/job_action.php" method="POST" class="d-inline">
                                            <input type="hidden" name="action" value="respond_application">
                                            <input type="hidden" name="application_id" value="<?= (int)$app['application_id'] ?>">
                                            <input type="hidden" name="status" value="rejected">
                                            <button type="submit" class="btn btn-sm btn-outline-danger"><i class="fa-solid fa-xmark"></i></button>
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

<!-- Row 2: Shifts Oversight & Management -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-clock text-primary me-2"></i>Shift Oversight &amp; Worker Management</h5>
        <span class="badge bg-light text-dark border"><?= count($storeShifts) ?> Shifts</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Worker</th>
                        <th>Job Order</th>
                        <th>Status</th>
                        <th>Hours &amp; Amount Owed</th>
                        <th>Early Dismiss Details</th>
                        <th class="text-end">Actions</th>
                    </tr>
                </thead>
                <tbody>
                <?php if (empty($storeShifts)): ?>
                    <tr><td colspan="6" class="text-center py-4 text-muted">No shifts yet.</td></tr>
                <?php else: ?>
                    <?php foreach ($storeShifts as $s): ?>
                        <tr>
                            <td>
                                <strong><?= e($s['first_name'] . ' ' . $s['last_name']) ?></strong>
                                <?php if ($s['is_favorite']): ?>
                                    <span class="badge bg-warning text-dark ms-1"><i class="fa-solid fa-heart text-danger"></i> Fav</span>
                                <?php endif; ?><br>
                                <small class="text-muted"><i class="fa-solid fa-star text-warning"></i> <?= number_format((float)$s['worker_rating'], 1) ?></small>
                            </td>
                            <td><?= e($s['job_title']) ?></td>
                            <td>
                                <?php if ($s['status'] === 'upcoming'): ?>
                                    <span class="badge bg-secondary">Upcoming</span>
                                <?php elseif ($s['status'] === 'in_progress'): ?>
                                    <span class="badge bg-warning text-dark"><i class="fa-solid fa-spinner fa-spin me-1"></i>Active Now</span>
                                <?php elseif ($s['status'] === 'completed'): ?>
                                    <span class="badge bg-success">Completed</span>
                                <?php elseif ($s['status'] === 'dismissed_early'): ?>
                                    <span class="badge bg-danger">Dismissed Early</span>
                                <?php else: ?>
                                    <span class="badge bg-dark"><?= e(ucfirst(str_replace('_', ' ', $s['status']))) ?></span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php if ($s['total_hours'] !== null): ?>
                                    <strong><?= number_format((float)$s['total_hours'], 2) ?> hrs</strong><br>
                                    <span class="text-success fw-bold"><?= number_format((float)$s['total_pay'], 2) ?> JOD</span>
                                <?php else: ?>
                                    <span class="text-muted small">Rate: <?= number_format((float)$s['hourly_pay'], 2) ?> JOD/hr</span>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php if ($s['status'] === 'dismissed_early'): ?>
                                    <small class="text-danger fw-bold">By: <?= e(ucfirst($s['ended_early_by'])) ?></small><br>
                                    <small class="text-muted"><?= e($s['early_dismiss_reason']) ?></small>
                                <?php else: ?>
                                    <small class="text-muted">--</small>
                                <?php endif; ?>
                            </td>
                            <td class="text-end text-nowrap">
                                <?php if ($s['status'] === 'upcoming'): ?>
                                    <form action="actions/shift_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="check_in">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-primary">Check In</button>
                                    </form>
                                    <form action="actions/shift_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="mark_no_show">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-outline-dark">No-Show</button>
                                    </form>
                                <?php endif; ?>

                                <?php if ($s['status'] === 'in_progress'): ?>
                                    <form action="actions/shift_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="check_out">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-success">Check Out</button>
                                    </form>
                                    <button type="button" class="btn btn-sm btn-outline-danger" data-bs-toggle="modal" data-bs-target="#storeDismissModal<?= (int)$s['shift_id'] ?>">
                                        Early Dismiss
                                    </button>
                                <?php endif; ?>

                                <?php if (in_array($s['status'], ['completed', 'dismissed_early'], true)): ?>
                                    <?php if (!$s['has_reviewed']): ?>
                                        <button type="button" class="btn btn-sm btn-warning" data-bs-toggle="modal" data-bs-target="#storeRateModal<?= (int)$s['shift_id'] ?>">
                                            <i class="fa-solid fa-star me-1"></i>Rate
                                        </button>
                                    <?php endif; ?>
                                    <button type="button" class="btn btn-sm btn-outline-primary" data-bs-toggle="modal" data-bs-target="#offerModal<?= (int)$s['shift_id'] ?>" title="Send Permanent Offer">
                                        <i class="fa-solid fa-handshake"></i>
                                    </button>
                                <?php endif; ?>

                                <?php if (!$s['is_favorite']): ?>
                                    <form action="actions/review_action.php" method="POST" class="d-inline">
                                        <input type="hidden" name="action" value="add_favorite">
                                        <input type="hidden" name="worker_id" value="<?= (int)$s['worker_id'] ?>">
                                        <button type="submit" class="btn btn-sm btn-outline-secondary" title="Add to Favorites">
                                            <i class="fa-regular fa-heart"></i>
                                        </button>
                                    </form>
                                <?php endif; ?>

                                <button type="button" class="btn btn-sm btn-outline-secondary" data-bs-toggle="modal" data-bs-target="#storeReportModal<?= (int)$s['shift_id'] ?>" title="File Report">
                                    <i class="fa-solid fa-flag"></i>
                                </button>
                            </td>
                        </tr>

                        <!-- Store Early Dismiss Modal -->
                        <div class="modal fade" id="storeDismissModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/shift_action.php" method="POST">
                                        <input type="hidden" name="action" value="early_dismiss">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header bg-danger text-white">
                                            <h5 class="modal-title">Early Dismiss Worker — Legal Record</h5>
                                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="alert alert-warning small">This reason and timestamp are locked permanently for legal accountability.</div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Reason <span class="text-danger">*</span></label>
                                                <select name="early_dismiss_reason" class="form-select" required>
                                                    <option value="">-- Choose reason --</option>
                                                    <option value="No more work available">No more work available</option>
                                                    <option value="Part-timer was late or absent">Part-timer was late or absent</option>
                                                    <option value="Poor performance">Poor performance</option>
                                                    <option value="Misconduct or breaking store rules">Misconduct or breaking store rules</option>
                                                    <option value="Safety concern">Safety concern</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Notes (Required if "Other")</label>
                                                <textarea name="early_dismiss_notes" class="form-control" rows="3"></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                            <button type="submit" class="btn btn-danger">Confirm Dismiss</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>

                        <!-- Rate Worker Modal -->
                        <div class="modal fade" id="storeRateModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/review_action.php" method="POST">
                                        <input type="hidden" name="action" value="submit_review">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header">
                                            <h5 class="modal-title">Rate <?= e($s['first_name'] . ' ' . $s['last_name']) ?></h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Rating (1 to 5 Stars)</label>
                                                <select name="rating" class="form-select" required>
                                                    <option value="5">5 Stars - Exceptional</option>
                                                    <option value="4">4 Stars - Very Good</option>
                                                    <option value="3">3 Stars - Average</option>
                                                    <option value="2">2 Stars - Below expectations</option>
                                                    <option value="1">1 Star - Unacceptable</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Feedback</label>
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

                        <!-- Permanent Offer Modal -->
                        <div class="modal fade" id="offerModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/review_action.php" method="POST">
                                        <input type="hidden" name="action" value="send_offer">
                                        <input type="hidden" name="worker_id" value="<?= (int)$s['worker_id'] ?>">
                                        <div class="modal-header bg-primary text-white">
                                            <h5 class="modal-title"><i class="fa-solid fa-handshake me-2"></i>Send Permanent Offer</h5>
                                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <p class="small text-muted">Offer <?= e($s['first_name'] . ' ' . $s['last_name']) ?> an ongoing permanent role.</p>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Permanent Job Title <span class="text-danger">*</span></label>
                                                <input type="text" name="job_title" class="form-control" placeholder="e.g. Regular Evening Barista" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Offered Monthly Salary (JOD) <span class="text-danger">*</span></label>
                                                <input type="number" name="offered_salary" class="form-control" value="280.00" step="10" min="50" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Schedule &amp; Details</label>
                                                <textarea name="description" class="form-control" rows="3"></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                            <button type="submit" class="btn btn-primary">Send Offer</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>

                        <!-- Store Report Modal -->
                        <div class="modal fade" id="storeReportModal<?= (int)$s['shift_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/admin_action.php" method="POST">
                                        <input type="hidden" name="action" value="file_report">
                                        <input type="hidden" name="reported_id" value="<?= (int)$s['worker_id'] ?>">
                                        <input type="hidden" name="shift_id" value="<?= (int)$s['shift_id'] ?>">
                                        <div class="modal-header">
                                            <h5 class="modal-title"><i class="fa-solid fa-flag text-danger me-2"></i>Report <?= e($s['first_name'] . ' ' . $s['last_name']) ?></h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Reason</label>
                                                <select name="reason" class="form-select" required>
                                                    <option value="No-show / abandonment">No-show / abandonment</option>
                                                    <option value="Misconduct or policy violation">Misconduct or policy violation</option>
                                                    <option value="Unfair rating dispute">Unfair rating dispute</option>
                                                    <option value="Other complaint">Other complaint</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Details</label>
                                                <textarea name="details" class="form-control" rows="3" required></textarea>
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

<!-- Row 3: Job Orders History (with Cancel) & Favorite Workers / Permanent Offers -->
<div class="row g-4">
    <div class="col-lg-6">
        <div class="card shadow-sm border-0 h-100">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-list text-primary me-2"></i>My Job Orders</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Title</th>
                                <th>Date</th>
                                <th>Slots</th>
                                <th>Status</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($storeJobs)): ?>
                            <tr><td colspan="5" class="text-center py-4 text-muted">No job orders posted yet.</td></tr>
                        <?php else: ?>
                            <?php foreach ($storeJobs as $j): ?>
                                <tr>
                                    <td><strong class="small"><?= e($j['title']) ?></strong><br><small class="text-muted"><?= number_format((float)$j['hourly_pay'], 2) ?> JOD/hr</small></td>
                                    <td class="small"><?= e($j['date']) ?></td>
                                    <td class="small"><?= (int)$j['slots_filled'] ?> / <?= (int)$j['slots_needed'] ?></td>
                                    <td><span class="badge bg-secondary"><?= e(ucfirst(str_replace('_', ' ', $j['status']))) ?></span></td>
                                    <td class="text-end">
                                        <?php if (in_array($j['status'], ['open', 'filled'], true)): ?>
                                            <form action="actions/job_action.php" method="POST" class="d-inline">
                                                <input type="hidden" name="action" value="cancel_job">
                                                <input type="hidden" name="job_id" value="<?= (int)$j['job_id'] ?>">
                                                <button type="submit" class="btn btn-sm btn-outline-danger">Cancel</button>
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
        <div class="card shadow-sm border-0 mb-4">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-heart text-danger me-2"></i>Favorite Part-Timers</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Worker</th>
                                <th>Direct Call</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($favorites)): ?>
                            <tr><td colspan="3" class="text-center py-4 text-muted">No favorite workers saved yet.</td></tr>
                        <?php else: ?>
                            <?php foreach ($favorites as $f): ?>
                                <tr>
                                    <td>
                                        <strong class="small"><?= e($f['first_name'] . ' ' . $f['last_name']) ?></strong> (<?= number_format((float)$f['average_rating'], 1) ?>★)<br>
                                        <small class="text-muted"><?= e($f['worker_skills'] ?: 'General') ?></small>
                                    </td>
                                    <td>
                                        <?php if ((int)$f['allow_direct_call']): ?>
                                            <span class="badge bg-success-subtle text-success border"><i class="fa-solid fa-phone me-1"></i><?= e($f['phone_number']) ?></span>
                                        <?php else: ?>
                                            <small class="text-muted">Direct call disabled</small>
                                        <?php endif; ?>
                                    </td>
                                    <td class="text-end">
                                        <form action="actions/review_action.php" method="POST" class="d-inline">
                                            <input type="hidden" name="action" value="remove_favorite">
                                            <input type="hidden" name="worker_id" value="<?= (int)$f['worker_id'] ?>">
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

        <div class="card shadow-sm border-0">
            <div class="card-header bg-white py-3">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-handshake text-primary me-2"></i>Permanent Offers Sent</h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-sm align-middle mb-0">
                        <thead class="table-light">
                            <tr>
                                <th>Worker &amp; Role</th>
                                <th>Salary</th>
                                <th>Status</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                        <?php if (empty($sentOffers)): ?>
                            <tr><td colspan="4" class="text-center py-3 text-muted">No permanent offers sent yet.</td></tr>
                        <?php else: ?>
                            <?php foreach ($sentOffers as $of): ?>
                                <tr>
                                    <td><strong class="small"><?= e($of['first_name'] . ' ' . $of['last_name']) ?></strong><br><small class="text-muted"><?= e($of['job_title']) ?></small></td>
                                    <td class="small"><?= number_format((float)$of['offered_salary'], 2) ?> JOD</td>
                                    <td><span class="badge bg-secondary"><?= e(ucfirst($of['status'])) ?></span></td>
                                    <td class="text-end">
                                        <?php if ($of['status'] === 'pending'): ?>
                                            <form action="actions/review_action.php" method="POST" class="d-inline">
                                                <input type="hidden" name="action" value="withdraw_offer">
                                                <input type="hidden" name="offer_id" value="<?= (int)$of['offer_id'] ?>">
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
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
