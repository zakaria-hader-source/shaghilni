<?php
require_once __DIR__ . '/includes/header.php';

if ($currentUser) {
    redirect(dashboardPathForRole($currentUser['role']));
}

$pdo = getDB();
$skills = $pdo->query("SELECT skill_id, name_en, name_ar FROM skills ORDER BY skill_id ASC")->fetchAll();
$activeTab = ($_GET['tab'] ?? 'worker') === 'business' ? 'business' : 'worker';
$maxDob = date('Y-m-d', strtotime('-18 years'));
$cities = ['Irbid', 'Amman', 'Zarqa', 'Aqaba', 'Salt', 'Jerash', 'Ajloun', 'Mafraq'];
?>

<div class="row justify-content-center">
    <div class="col-lg-9">
        <div class="card shadow-sm border-0 p-4">
            <div class="text-center mb-4">
                <h3 class="fw-bold mb-1">Create Your شغلني Account</h3>
                <p class="text-muted small mb-0">Complete your profile details and verify your mobile number via SMS</p>
            </div>

            <ul class="nav nav-pills nav-fill mb-4" id="registerTabs" role="tablist">
                <li class="nav-item" role="presentation">
                    <button class="nav-link <?= $activeTab === 'worker' ? 'active' : '' ?>" id="worker-tab" data-bs-toggle="pill" data-bs-target="#worker-pane" type="button" role="tab">
                        <i class="fa-solid fa-user-graduate me-2"></i>Part-Timer (Worker)
                    </button>
                </li>
                <li class="nav-item" role="presentation">
                    <button class="nav-link <?= $activeTab === 'business' ? 'active' : '' ?>" id="business-tab" data-bs-toggle="pill" data-bs-target="#business-pane" type="button" role="tab">
                        <i class="fa-solid fa-store me-2"></i>Store (Business)
                    </button>
                </li>
            </ul>

            <div class="tab-content">
                <!-- WORKER REGISTRATION FORM -->
                <div class="tab-pane fade <?= $activeTab === 'worker' ? 'show active' : '' ?>" id="worker-pane" role="tabpanel">
                    <form action="actions/auth_action.php" method="POST" enctype="multipart/form-data">
                        <input type="hidden" name="action" value="register_worker">

                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">First Name <span class="text-danger">*</span></label>
                                <input type="text" name="first_name" class="form-control" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Last Name <span class="text-danger">*</span></label>
                                <input type="text" name="last_name" class="form-control" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Email Address <span class="text-danger">*</span></label>
                                <input type="email" name="email" class="form-control" placeholder="student@ses.yu.edu.jo" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Mobile Number (SMS OTP) <span class="text-danger">*</span></label>
                                <input type="text" name="phone_number" class="form-control" placeholder="079XXXXXXX" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Date of Birth (18+) <span class="text-danger">*</span></label>
                                <input type="date" name="date_of_birth" class="form-control" max="<?= e($maxDob) ?>" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Gender <span class="text-danger">*</span></label>
                                <select name="gender" class="form-select" required>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                </select>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Marital Status</label>
                                <select name="marital_status" class="form-select">
                                    <option value="single">Single</option>
                                    <option value="married">Married</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>

                            <div class="col-md-4">
                                <label class="form-label fw-semibold">National ID Number</label>
                                <input type="text" name="national_id" class="form-control" placeholder="10-digit ID">
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Currently Studying?</label>
                                <select name="is_studying" class="form-select">
                                    <option value="1">Yes (Student)</option>
                                    <option value="0">No</option>
                                </select>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Education Level</label>
                                <select name="education_level" class="form-select">
                                    <option value="Bachelor">Bachelor's</option>
                                    <option value="Diploma">Diploma</option>
                                    <option value="High School">High School</option>
                                    <option value="Master">Master's</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">University / Institution</label>
                                <input type="text" name="university" class="form-control" placeholder="e.g. Yarmouk University, JUST">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Profile Photo (JPG/PNG, max 2MB)</label>
                                <input type="file" name="profile_picture" class="form-control" accept="image/jpeg,image/png,image/webp">
                            </div>

                            <div class="col-md-4">
                                <label class="form-label fw-semibold">City <span class="text-danger">*</span></label>
                                <select name="city" class="form-select" required>
                                    <?php foreach ($cities as $c): ?>
                                        <option value="<?= e($c) ?>"><?= e($c) ?></option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Area / Neighborhood</label>
                                <input type="text" name="area" class="form-control" placeholder="e.g. Al-Rabieh">
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Max Travel Distance (km)</label>
                                <input type="number" name="max_travel_distance_km" class="form-control" value="10" min="1" max="200">
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Languages Spoken</label>
                                <input type="text" name="languages" class="form-control" value="Arabic, English" placeholder="e.g. Arabic, English">
                            </div>
                            <div class="col-md-3">
                                <label class="form-label fw-semibold">Emergency Contact</label>
                                <input type="text" name="emergency_contact" class="form-control" placeholder="Phone & Relation">
                            </div>
                            <div class="col-md-3">
                                <label class="form-label fw-semibold">Payment Method</label>
                                <select name="preferred_payment_method" class="form-select">
                                    <option value="cash">Cash</option>
                                    <option value="wallet">E-Wallet (CliQ/Zain)</option>
                                    <option value="bank">Bank Transfer</option>
                                </select>
                            </div>

                            <div class="col-12">
                                <label class="form-label fw-semibold">Availability Schedule (Days &amp; Hours)</label>
                                <?php $availParsed = ['days' => ['Sun', 'Tue', 'Thu'], 'from' => '14:00', 'to' => '22:00']; include __DIR__ . '/includes/availability_fields.php'; ?>
                            </div>

                            <div class="col-12">
                                <label class="form-label fw-semibold">Select Your Skills</label>
                                <div class="row g-2 border rounded-3 p-2 bg-light">
                                    <?php foreach ($skills as $sk): ?>
                                        <div class="col-md-6">
                                            <div class="form-check">
                                                <input class="form-check-input" type="checkbox" name="skills[]" value="<?= (int)$sk['skill_id'] ?>" id="sk<?= (int)$sk['skill_id'] ?>">
                                                <label class="form-check-label small" for="sk<?= (int)$sk['skill_id'] ?>">
                                                    <?= e($sk['name_en']) ?> <span class="text-muted">(<?= e($sk['name_ar']) ?>)</span>
                                                </label>
                                            </div>
                                        </div>
                                    <?php endforeach; ?>
                                </div>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Work Experience</label>
                                <textarea name="work_experience" class="form-control" rows="2" placeholder="Previous cafés, retail, events..."></textarea>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Short Bio</label>
                                <textarea name="bio" class="form-control" rows="2" maxlength="500" placeholder="Tell stores a bit about yourself..."></textarea>
                            </div>

                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Password (min 8 chars) <span class="text-danger">*</span></label>
                                <input type="password" name="password" class="form-control" minlength="8" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Confirm Password <span class="text-danger">*</span></label>
                                <input type="password" name="confirm_password" class="form-control" minlength="8" required>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-success w-100 py-2 fw-bold mt-4">
                            <i class="fa-solid fa-user-plus me-2"></i>Register as Part-Timer
                        </button>
                    </form>
                </div>

                <!-- BUSINESS REGISTRATION FORM -->
                <div class="tab-pane fade <?= $activeTab === 'business' ? 'show active' : '' ?>" id="business-pane" role="tabpanel">
                    <form action="actions/auth_action.php" method="POST" enctype="multipart/form-data">
                        <input type="hidden" name="action" value="register_business">

                        <div class="alert alert-info small mb-3">
                            <i class="fa-solid fa-circle-info me-1"></i> New stores verify their mobile via SMS and are reviewed by an administrator before publishing orders.
                        </div>

                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Store / Business Name <span class="text-danger">*</span></label>
                                <input type="text" name="business_name" class="form-control" placeholder="e.g. University Roastery Café" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Store Type <span class="text-danger">*</span></label>
                                <select name="business_type" class="form-select" required>
                                    <option value="Café & Restaurant">Café &amp; Restaurant</option>
                                    <option value="Retail Store">Retail Store</option>
                                    <option value="Event Organizer">Event Organizer</option>
                                    <option value="Hotel & Hospitality">Hotel &amp; Hospitality</option>
                                    <option value="Supermarket">Supermarket</option>
                                    <option value="Catering Service">Catering Service</option>
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Owner / Manager Name <span class="text-danger">*</span></label>
                                <input type="text" name="owner_name" class="form-control" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Commercial Registration #</label>
                                <input type="text" name="commercial_registration_no" class="form-control" placeholder="e.g. CR-IRB-12345">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Email Address <span class="text-danger">*</span></label>
                                <input type="email" name="email" class="form-control" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Phone Number (SMS OTP) <span class="text-danger">*</span></label>
                                <input type="text" name="phone_number" class="form-control" placeholder="078XXXXXXX" required>
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">City <span class="text-danger">*</span></label>
                                <select name="city" class="form-select" required>
                                    <?php foreach ($cities as $c): ?>
                                        <option value="<?= e($c) ?>"><?= e($c) ?></option>
                                    <?php endforeach; ?>
                                </select>
                            </div>
                            <div class="col-md-8">
                                <label class="form-label fw-semibold">Exact Address <span class="text-danger">*</span></label>
                                <input type="text" name="address" class="form-control" placeholder="Street, building, nearest landmark" required>
                            </div>

                            <div class="col-12">
                                <label class="form-label fw-semibold">Exact Store Map Pin</label>
                                <?php $mapLat = 32.5568; $mapLng = 35.8469; include __DIR__ . '/includes/map_picker.php'; ?>
                            </div>

                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Opening Hours</label>
                                <input type="text" name="opening_hours" class="form-control" placeholder="e.g. 08:00 - 23:00">
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Default Pay / Hour (JOD)</label>
                                <input type="number" step="0.25" name="default_hourly_pay" class="form-control" value="3.50" min="1">
                            </div>
                            <div class="col-md-4">
                                <label class="form-label fw-semibold">Default Workers / Order</label>
                                <input type="number" name="default_slots_needed" class="form-control" value="1" min="1" max="20">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Store Logo (JPG/PNG, max 2MB)</label>
                                <input type="file" name="store_logo" class="form-control" accept="image/jpeg,image/png,image/webp">
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Arrival Instructions</label>
                                <input type="text" name="arrival_instructions" class="form-control" placeholder="Entrance door, who to ask for...">
                            </div>
                            <div class="col-12">
                                <label class="form-label fw-semibold">Store Description</label>
                                <textarea name="description" class="form-control" rows="2" maxlength="1000" placeholder="Describe your store and typical part-time tasks..."></textarea>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Password (min 8 chars) <span class="text-danger">*</span></label>
                                <input type="password" name="password" class="form-control" minlength="8" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Confirm Password <span class="text-danger">*</span></label>
                                <input type="password" name="confirm_password" class="form-control" minlength="8" required>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary w-100 py-2 fw-bold mt-4">
                            <i class="fa-solid fa-store me-2"></i>Register Store
                        </button>
                    </form>
                </div>
            </div>

            <hr class="my-4">
            <div class="text-center small">
                Already have an account? <a href="login.php" class="fw-bold text-decoration-none">Sign In here</a>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
