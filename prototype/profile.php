<?php
require_once __DIR__ . '/includes/header.php';

$user = requireAuth();
$pdo = getDB();
$userId = $user['user_id'];
$cities = ['Irbid', 'Amman', 'Zarqa', 'Aqaba', 'Salt', 'Jerash', 'Ajloun', 'Mafraq'];

$profile = [];
$workerSkillIds = [];
$allSkills = [];

if ($user['role'] === 'worker') {
    $stmt = $pdo->prepare("SELECT u.email, u.phone_number, u.profile_picture, w.* FROM users u JOIN workers w ON u.user_id = w.worker_id WHERE u.user_id = ?");
    $stmt->execute([$userId]);
    $profile = $stmt->fetch();

    $allSkills = $pdo->query("SELECT skill_id, name_en, name_ar FROM skills ORDER BY skill_id ASC")->fetchAll();
    $wsStmt = $pdo->prepare("SELECT skill_id FROM worker_skills WHERE worker_id = ?");
    $wsStmt->execute([$userId]);
    $workerSkillIds = array_map('intval', $wsStmt->fetchAll(PDO::FETCH_COLUMN));
} elseif ($user['role'] === 'business') {
    $stmt = $pdo->prepare("SELECT u.email, u.phone_number, b.* FROM users u JOIN businesses b ON u.user_id = b.business_id WHERE u.user_id = ?");
    $stmt->execute([$userId]);
    $profile = $stmt->fetch();
} else {
    $stmt = $pdo->prepare("SELECT u.email, u.phone_number, a.* FROM users u JOIN admins a ON u.user_id = a.admin_id WHERE u.user_id = ?");
    $stmt->execute([$userId]);
    $profile = $stmt->fetch();
}

$revStmt = $pdo->prepare("SELECT r.*, j.title AS job_title,
    COALESCE(b.business_name, CONCAT(w.first_name, ' ', w.last_name), 'User') AS reviewer_name
    FROM reviews r
    JOIN shifts s ON r.shift_id = s.shift_id
    JOIN job_posts j ON s.job_id = j.job_id
    LEFT JOIN businesses b ON r.reviewer_id = b.business_id
    LEFT JOIN workers w ON r.reviewer_id = w.worker_id
    WHERE r.reviewee_id = ?
    ORDER BY r.created_at DESC");
$revStmt->execute([$userId]);
$reviewsReceived = $revStmt->fetchAll();

$warnStmt = $pdo->prepare("SELECT * FROM notifications WHERE user_id = ? AND type = 'warning' ORDER BY created_at DESC LIMIT 5");
$warnStmt->execute([$userId]);
$warnings = $warnStmt->fetchAll();
?>

<div class="row g-4">
    <div class="col-lg-8">
        <div class="card shadow-sm border-0 p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h4 class="fw-bold mb-1"><i class="fa-solid fa-user-gear text-primary me-2"></i>My Profile</h4>
                    <p class="text-muted small mb-0">Manage your registration details, photo/logo, availability, and password</p>
                </div>
                <?php $currentImg = ($user['role'] === 'business') ? ($profile['store_logo'] ?? null) : ($profile['profile_picture'] ?? null); ?>
                <?php if (!empty($currentImg)): ?>
                    <img src="<?= e($currentImg) ?>" alt="Profile" class="rounded-circle border object-fit-cover" style="width:64px;height:64px;">
                <?php endif; ?>
            </div>

            <form action="actions/auth_action.php" method="POST" enctype="multipart/form-data">
                <input type="hidden" name="action" value="update_profile">

                <div class="row g-3">
                    <div class="col-md-6">
                        <label class="form-label fw-semibold">Email Address</label>
                        <input type="email" class="form-control bg-light" value="<?= e($profile['email']) ?>" disabled>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label fw-semibold">
                            Phone Number <span class="text-danger">*</span>
                            <?php if ($user['is_phone_verified']): ?>
                                <span class="badge bg-success-subtle text-success border ms-1"><i class="fa-solid fa-check-circle me-1"></i>SMS Verified</span>
                            <?php endif; ?>
                        </label>
                        <input type="text" name="phone_number" class="form-control" value="<?= e($profile['phone_number']) ?>" required>
                    </div>

                    <?php if ($user['role'] === 'worker'): ?>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">First Name <span class="text-danger">*</span></label>
                            <input type="text" name="first_name" class="form-control" value="<?= e($profile['first_name']) ?>" required>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Last Name <span class="text-danger">*</span></label>
                            <input type="text" name="last_name" class="form-control" value="<?= e($profile['last_name']) ?>" required>
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Gender</label>
                            <select name="gender" class="form-select">
                                <option value="male" <?= $profile['gender'] === 'male' ? 'selected' : '' ?>>Male</option>
                                <option value="female" <?= $profile['gender'] === 'female' ? 'selected' : '' ?>>Female</option>
                            </select>
                        </div>

                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Marital Status</label>
                            <select name="marital_status" class="form-select">
                                <?php foreach (['single' => 'Single', 'married' => 'Married', 'other' => 'Other'] as $mk => $ml): ?>
                                    <option value="<?= $mk ?>" <?= ($profile['marital_status'] ?? 'single') === $mk ? 'selected' : '' ?>><?= $ml ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Studying?</label>
                            <select name="is_studying" class="form-select">
                                <option value="1" <?= (int)($profile['is_studying'] ?? 0) === 1 ? 'selected' : '' ?>>Yes (Student)</option>
                                <option value="0" <?= (int)($profile['is_studying'] ?? 0) === 0 ? 'selected' : '' ?>>No</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Education Level</label>
                            <input type="text" name="education_level" class="form-control" value="<?= e($profile['education_level'] ?? '') ?>" placeholder="Bachelor, Diploma...">
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">National ID</label>
                            <input type="text" name="national_id" class="form-control" value="<?= e($profile['national_id'] ?? '') ?>">
                        </div>

                        <div class="col-md-6">
                            <label class="form-label fw-semibold">University / Institution</label>
                            <input type="text" name="university" class="form-control" value="<?= e($profile['university'] ?? '') ?>">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Update Profile Photo</label>
                            <input type="file" name="profile_picture" class="form-control" accept="image/jpeg,image/png,image/webp">
                        </div>

                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Status</label>
                            <select name="availability_status" class="form-select">
                                <?php foreach (['available' => 'Available', 'busy' => 'Busy', 'unavailable' => 'Unavailable'] as $k => $label): ?>
                                    <option value="<?= $k ?>" <?= $profile['availability_status'] === $k ? 'selected' : '' ?>><?= $label ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">City</label>
                            <select name="city" class="form-select">
                                <?php foreach ($cities as $c): ?>
                                    <option value="<?= e($c) ?>" <?= $profile['city'] === $c ? 'selected' : '' ?>><?= e($c) ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Area</label>
                            <input type="text" name="area" class="form-control" value="<?= e($profile['area']) ?>">
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Max Travel (km)</label>
                            <input type="number" name="max_travel_distance_km" class="form-control" value="<?= (int)($profile['max_travel_distance_km'] ?? 10) ?>" min="1" max="200">
                        </div>

                        <div class="col-md-5">
                            <label class="form-label fw-semibold">Languages</label>
                            <input type="text" name="languages" class="form-control" value="<?= e($profile['languages'] ?? '') ?>" placeholder="Arabic, English">
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Emergency Contact</label>
                            <input type="text" name="emergency_contact" class="form-control" value="<?= e($profile['emergency_contact'] ?? '') ?>">
                        </div>
                        <div class="col-md-3">
                            <label class="form-label fw-semibold">Payment Method</label>
                            <select name="preferred_payment_method" class="form-select">
                                <?php foreach (['cash' => 'Cash', 'wallet' => 'E-Wallet', 'bank' => 'Bank'] as $pk => $pl): ?>
                                    <option value="<?= $pk ?>" <?= ($profile['preferred_payment_method'] ?? 'cash') === $pk ? 'selected' : '' ?>><?= $pl ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>

                        <div class="col-12">
                            <label class="form-label fw-semibold">Availability Schedule (Days &amp; Hours)</label>
                            <?php $availParsed = parseAvailabilitySchedule($profile['availability_schedule'] ?? null); include __DIR__ . '/includes/availability_fields.php'; ?>
                        </div>

                        <div class="col-12">
                            <label class="form-label fw-semibold">Skills</label>
                            <div class="row g-2 border rounded-3 p-2 bg-light">
                                <?php foreach ($allSkills as $sk): ?>
                                    <div class="col-md-6">
                                        <div class="form-check">
                                            <input class="form-check-input" type="checkbox" name="skills[]" value="<?= (int)$sk['skill_id'] ?>" id="psk<?= (int)$sk['skill_id'] ?>"
                                                <?= in_array((int)$sk['skill_id'], $workerSkillIds, true) ? 'checked' : '' ?>>
                                            <label class="form-check-label small" for="psk<?= (int)$sk['skill_id'] ?>">
                                                <?= e($sk['name_en']) ?> (<?= e($sk['name_ar']) ?>)
                                            </label>
                                        </div>
                                    </div>
                                <?php endforeach; ?>
                            </div>
                        </div>

                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Work Experience</label>
                            <textarea name="work_experience" class="form-control" rows="2"><?= e($profile['work_experience'] ?? '') ?></textarea>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Bio</label>
                            <textarea name="bio" class="form-control" rows="2" maxlength="500"><?= e($profile['bio']) ?></textarea>
                        </div>

                    <?php elseif ($user['role'] === 'business'): ?>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Store Name <span class="text-danger">*</span></label>
                            <input type="text" name="business_name" class="form-control" value="<?= e($profile['business_name']) ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Store Type</label>
                            <input type="text" name="business_type" class="form-control" value="<?= e($profile['business_type']) ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Owner / Manager <span class="text-danger">*</span></label>
                            <input type="text" name="owner_name" class="form-control" value="<?= e($profile['owner_name']) ?>" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Commercial Registration #</label>
                            <input type="text" name="commercial_registration_no" class="form-control" value="<?= e($profile['commercial_registration_no']) ?>">
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">City</label>
                            <select name="city" class="form-select">
                                <?php foreach ($cities as $c): ?>
                                    <option value="<?= e($c) ?>" <?= $profile['city'] === $c ? 'selected' : '' ?>><?= e($c) ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="col-md-8">
                            <label class="form-label fw-semibold">Address <span class="text-danger">*</span></label>
                            <input type="text" name="address" class="form-control" value="<?= e($profile['address']) ?>" required>
                        </div>

                        <div class="col-12">
                            <label class="form-label fw-semibold">Exact Store Map Pin</label>
                            <?php $mapLat = $profile['latitude'] ?? 32.5568; $mapLng = $profile['longitude'] ?? 35.8469; include __DIR__ . '/includes/map_picker.php'; ?>
                        </div>

                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Opening Hours</label>
                            <input type="text" name="opening_hours" class="form-control" value="<?= e($profile['opening_hours'] ?? '') ?>" placeholder="08:00 - 23:00">
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Default Pay / Hour (JOD)</label>
                            <input type="number" step="0.25" name="default_hourly_pay" class="form-control" value="<?= e($profile['default_hourly_pay'] ?? '3.50') ?>" min="1">
                        </div>
                        <div class="col-md-4">
                            <label class="form-label fw-semibold">Default Workers / Order</label>
                            <input type="number" name="default_slots_needed" class="form-control" value="<?= (int)($profile['default_slots_needed'] ?? 1) ?>" min="1" max="20">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Update Store Logo</label>
                            <input type="file" name="store_logo" class="form-control" accept="image/jpeg,image/png,image/webp">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Arrival Instructions</label>
                            <input type="text" name="arrival_instructions" class="form-control" value="<?= e($profile['arrival_instructions'] ?? '') ?>">
                        </div>
                        <div class="col-12">
                            <label class="form-label fw-semibold">Description</label>
                            <textarea name="description" class="form-control" rows="2" maxlength="1000"><?= e($profile['description']) ?></textarea>
                        </div>

                    <?php else: ?>
                        <div class="col-12">
                            <label class="form-label fw-semibold">Admin Full Name <span class="text-danger">*</span></label>
                            <input type="text" name="full_name" class="form-control" value="<?= e($profile['full_name']) ?>" required>
                        </div>
                    <?php endif; ?>

                    <div class="col-12 pt-3 border-top mt-3">
                        <h6 class="fw-bold text-secondary mb-2">Change Password <span class="fw-normal small">(Leave blank to keep current)</span></h6>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label small fw-semibold">Current Password</label>
                        <input type="password" name="current_password" class="form-control">
                    </div>
                    <div class="col-md-6">
                        <label class="form-label small fw-semibold">New Password (min 8 chars)</label>
                        <input type="password" name="new_password" class="form-control" minlength="8">
                    </div>
                </div>

                <button type="submit" class="btn btn-primary mt-4 px-4 fw-bold">
                    <i class="fa-solid fa-floppy-disk me-2"></i>Save Changes
                </button>
            </form>
        </div>
    </div>

    <div class="col-lg-4">
        <?php if (!empty($warnings)): ?>
            <div class="card border-danger shadow-sm mb-4">
                <div class="card-header bg-danger text-white fw-bold">
                    <i class="fa-solid fa-triangle-exclamation me-2"></i>System Warnings
                </div>
                <div class="list-group list-group-flush">
                    <?php foreach ($warnings as $wn): ?>
                        <div class="list-group-item">
                            <div class="fw-bold small text-danger"><?= e($wn['title']) ?></div>
                            <div class="small text-muted"><?= e($wn['message']) ?></div>
                        </div>
                    <?php endforeach; ?>
                </div>
            </div>
        <?php endif; ?>

        <div class="card shadow-sm border-0">
            <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                <h5 class="mb-0 fw-bold"><i class="fa-solid fa-star text-warning me-2"></i>Ratings &amp; Reviews</h5>
                <span class="badge bg-warning text-dark fw-bold"><?= number_format((float)$user['rating'], 1) ?> / 5.0</span>
            </div>
            <div class="card-body">
                <?php if (empty($reviewsReceived)): ?>
                    <p class="text-muted small mb-0">No reviews received yet.</p>
                <?php else: ?>
                    <div class="vstack gap-3">
                        <?php foreach ($reviewsReceived as $rev): ?>
                            <div class="border rounded-3 p-3 bg-light-subtle">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <strong class="small"><?= e($rev['reviewer_name']) ?></strong>
                                    <span class="badge bg-warning text-dark"><?= (int)$rev['rating'] ?> ★</span>
                                </div>
                                <div class="small text-primary mb-1"><?= e($rev['job_title']) ?></div>
                                <?php if (!empty($rev['comment'])): ?>
                                    <p class="small text-muted mb-1"><?= e($rev['comment']) ?></p>
                                <?php endif; ?>
                                <small class="text-secondary" style="font-size:0.72rem;"><?= date('M d, Y H:i', strtotime($rev['created_at'])) ?></small>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
