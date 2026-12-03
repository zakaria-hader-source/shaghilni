<?php
// ============================================================================
// شغلني (Shaghelny) — Authentication, SMS OTP Verification & Profile Actions
// ============================================================================

require_once __DIR__ . '/../config/db.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';
$pdo = getDB();

function extractWorkerProfileFields(array $post): array {
    $marital = $post['marital_status'] ?? 'single';
    if (!in_array($marital, ['single', 'married', 'other'], true)) {
        $marital = 'single';
    }
    $payMethod = $post['preferred_payment_method'] ?? 'cash';
    if (!in_array($payMethod, ['cash', 'bank', 'wallet'], true)) {
        $payMethod = 'cash';
    }
    $maxDist = max(1, min(200, (int)($post['max_travel_distance_km'] ?? 10)));
    $schedule = buildAvailabilitySchedule(
        is_array($post['avail_days'] ?? null) ? $post['avail_days'] : [],
        trim($post['avail_from'] ?? '14:00'),
        trim($post['avail_to'] ?? '22:00')
    );

    return [
        'first_name'               => trim($post['first_name'] ?? ''),
        'last_name'                => trim($post['last_name'] ?? ''),
        'gender'                   => ($post['gender'] ?? 'male') === 'female' ? 'female' : 'male',
        'marital_status'           => $marital,
        'is_studying'              => !empty($post['is_studying']) && $post['is_studying'] === '1' ? 1 : 0,
        'education_level'          => trim($post['education_level'] ?? '') ?: null,
        'university'               => trim($post['university'] ?? '') ?: null,
        'national_id'              => trim($post['national_id'] ?? '') ?: null,
        'city'                     => trim($post['city'] ?? 'Irbid'),
        'area'                     => trim($post['area'] ?? '') ?: null,
        'bio'                      => trim($post['bio'] ?? '') ?: null,
        'work_experience'          => trim($post['work_experience'] ?? '') ?: null,
        'languages'                => trim($post['languages'] ?? '') ?: null,
        'availability_schedule'    => $schedule,
        'max_travel_distance_km'   => $maxDist,
        'emergency_contact'        => trim($post['emergency_contact'] ?? '') ?: null,
        'preferred_payment_method' => $payMethod,
    ];
}

function extractBusinessProfileFields(array $post): array {
    $lat = trim($post['latitude'] ?? '');
    $lng = trim($post['longitude'] ?? '');
    $latVal = ($lat !== '' && is_numeric($lat) && (float)$lat >= -90 && (float)$lat <= 90) ? round((float)$lat, 7) : null;
    $lngVal = ($lng !== '' && is_numeric($lng) && (float)$lng >= -180 && (float)$lng <= 180) ? round((float)$lng, 7) : null;

    return [
        'business_name'              => trim($post['business_name'] ?? ''),
        'business_type'              => trim($post['business_type'] ?? ''),
        'owner_name'                 => trim($post['owner_name'] ?? ''),
        'city'                       => trim($post['city'] ?? 'Irbid'),
        'address'                    => trim($post['address'] ?? ''),
        'latitude'                   => $latVal,
        'longitude'                  => $lngVal,
        'commercial_registration_no' => trim($post['commercial_registration_no'] ?? '') ?: null,
        'opening_hours'              => trim($post['opening_hours'] ?? '') ?: null,
        'arrival_instructions'       => trim($post['arrival_instructions'] ?? '') ?: null,
        'default_hourly_pay'         => max(1.00, (float)($post['default_hourly_pay'] ?? 3.50)),
        'default_slots_needed'       => max(1, (int)($post['default_slots_needed'] ?? 1)),
        'description'                => trim($post['description'] ?? '') ?: null,
    ];
}

function syncWorkerSkills(PDO $pdo, int $workerId, mixed $skills): void {
    $pdo->prepare("DELETE FROM worker_skills WHERE worker_id = ?")->execute([$workerId]);
    if (!is_array($skills) || empty($skills)) {
        return;
    }
    $skStmt = $pdo->prepare("INSERT IGNORE INTO worker_skills (worker_id, skill_id) VALUES (?, ?)");
    foreach ($skills as $skillId) {
        if ((int)$skillId > 0) {
            $skStmt->execute([$workerId, (int)$skillId]);
        }
    }
}

// 1. LOGOUT
if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    session_start();
    session_regenerate_id(true);
    setFlash('success', 'You have been logged out successfully.');
    redirect('../login.php');
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect('../login.php');
}

// 2. REAL LOGIN
if ($action === 'login') {
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || empty($password)) {
        setFlash('error', 'Please enter a valid email address and password.');
        redirect('../login.php');
    }

    $stmt = $pdo->prepare("SELECT user_id, email, password_hash, phone_number, is_phone_verified, role, is_active FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        setFlash('error', 'Invalid email or password.');
        redirect('../login.php');
    }

    if (!(int)$user['is_active']) {
        setFlash('error', 'Your account has been suspended by an administrator. Please contact support.');
        redirect('../login.php');
    }

    if (!(int)$user['is_phone_verified']) {
        issuePhoneOtp($pdo, (int)$user['user_id'], $user['phone_number']);
        $_SESSION['pending_otp_user_id'] = (int)$user['user_id'];
        setFlash('error', 'Your phone number is not verified yet. Enter the 6-digit SMS code sent to your number.');
        redirect('../verify_phone.php');
    }

    session_regenerate_id(true);
    $_SESSION['user'] = ['user_id' => (int)$user['user_id']];
    $loaded = currentUser();

    setFlash('success', 'Welcome back, ' . $loaded['display_name'] . '!');
    redirect('../' . dashboardPathForRole($loaded['role']));
}

// 3. REGISTER PART-TIMER (WORKER) -> REQUIRES SMS OTP VERIFICATION
if ($action === 'register_worker') {
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $confirm = $_POST['confirm_password'] ?? '';
    $phone = normalizePhoneNumber($_POST['phone_number'] ?? '');
    $dob = trim($_POST['date_of_birth'] ?? '');
    $w = extractWorkerProfileFields($_POST);

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        setFlash('error', 'Please enter a valid email address.');
        redirect('../register.php?tab=worker');
    }
    if ($phone === null) {
        setFlash('error', 'Please enter a valid Jordanian mobile number (e.g. 079XXXXXXX or +96279XXXXXXX).');
        redirect('../register.php?tab=worker');
    }
    if (strlen($password) < 8) {
        setFlash('error', 'Password must be at least 8 characters long.');
        redirect('../register.php?tab=worker');
    }
    if ($password !== $confirm) {
        setFlash('error', 'Password confirmation does not match.');
        redirect('../register.php?tab=worker');
    }
    if (empty($w['first_name']) || empty($w['last_name']) || empty($dob) || empty($w['city'])) {
        setFlash('error', 'Please fill in all required worker fields.');
        redirect('../register.php?tab=worker');
    }

    try {
        $birthDate = new DateTime($dob);
        $today = new DateTime();
        $age = $today->diff($birthDate)->y;
        if ($birthDate > $today || $age < 18) {
            setFlash('error', 'You must be at least 18 years old to register as a part-timer.');
            redirect('../register.php?tab=worker');
        }
    } catch (Exception $ex) {
        setFlash('error', 'Invalid date of birth.');
        redirect('../register.php?tab=worker');
    }

    $dup = $pdo->prepare("SELECT user_id FROM users WHERE email = ?");
    $dup->execute([$email]);
    if ($dup->fetch()) {
        setFlash('error', 'An account with this email already exists.');
        redirect('../register.php?tab=worker');
    }

    $pdo->beginTransaction();
    try {
        $profilePic = handleImageUpload('profile_picture', 'profiles');
        $hash = password_hash($password, PASSWORD_BCRYPT);
        $uStmt = $pdo->prepare("INSERT INTO users (email, password_hash, phone_number, is_phone_verified, profile_picture, role, is_active) VALUES (?, ?, ?, FALSE, ?, 'worker', TRUE)");
        $uStmt->execute([$email, $hash, $phone, $profilePic]);
        $userId = (int)$pdo->lastInsertId();

        $wStmt = $pdo->prepare("INSERT INTO workers
            (worker_id, first_name, last_name, date_of_birth, gender, marital_status, is_studying, education_level, university, national_id, city, area, bio, work_experience, languages, availability_status, availability_schedule, max_travel_distance_km, emergency_contact, preferred_payment_method)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, ?, ?)");
        $wStmt->execute([
            $userId, $w['first_name'], $w['last_name'], $dob, $w['gender'], $w['marital_status'],
            $w['is_studying'], $w['education_level'], $w['university'], $w['national_id'],
            $w['city'], $w['area'], $w['bio'], $w['work_experience'], $w['languages'],
            $w['availability_schedule'], $w['max_travel_distance_km'], $w['emergency_contact'], $w['preferred_payment_method']
        ]);

        syncWorkerSkills($pdo, $userId, $_POST['skills'] ?? []);

        createNotification(
            $pdo,
            $userId,
            'Welcome to شغلني!',
            'Your part-timer profile is active. Browse nearby shift orders in ' . $w['city'] . ' and apply right away.',
            'system'
        );

        issuePhoneOtp($pdo, $userId, $phone);
        $pdo->commit();

        $_SESSION['pending_otp_user_id'] = $userId;
        setFlash('success', 'Account created! Please verify your phone number with the 6-digit SMS code.');
        redirect('../verify_phone.php');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Registration failed: ' . $e->getMessage());
        redirect('../register.php?tab=worker');
    }
}

// 4. REGISTER STORE (BUSINESS) -> REQUIRES SMS OTP VERIFICATION
if ($action === 'register_business') {
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $confirm = $_POST['confirm_password'] ?? '';
    $phone = normalizePhoneNumber($_POST['phone_number'] ?? '');
    $b = extractBusinessProfileFields($_POST);

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        setFlash('error', 'Please enter a valid email address.');
        redirect('../register.php?tab=business');
    }
    if ($phone === null) {
        setFlash('error', 'Please enter a valid Jordanian mobile number (e.g. 078XXXXXXX or +96278XXXXXXX).');
        redirect('../register.php?tab=business');
    }
    if (strlen($password) < 8) {
        setFlash('error', 'Password must be at least 8 characters long.');
        redirect('../register.php?tab=business');
    }
    if ($password !== $confirm) {
        setFlash('error', 'Password confirmation does not match.');
        redirect('../register.php?tab=business');
    }
    if (empty($b['business_name']) || empty($b['business_type']) || empty($b['owner_name']) || empty($b['city']) || empty($b['address'])) {
        setFlash('error', 'Please fill in all required store fields.');
        redirect('../register.php?tab=business');
    }

    $dup = $pdo->prepare("SELECT user_id FROM users WHERE email = ?");
    $dup->execute([$email]);
    if ($dup->fetch()) {
        setFlash('error', 'An account with this email already exists.');
        redirect('../register.php?tab=business');
    }

    $pdo->beginTransaction();
    try {
        $logoPath = handleImageUpload('store_logo', 'logos');
        $hash = password_hash($password, PASSWORD_BCRYPT);
        $uStmt = $pdo->prepare("INSERT INTO users (email, password_hash, phone_number, is_phone_verified, role, is_active) VALUES (?, ?, ?, FALSE, 'business', TRUE)");
        $uStmt->execute([$email, $hash, $phone]);
        $userId = (int)$pdo->lastInsertId();

        $bStmt = $pdo->prepare("INSERT INTO businesses
            (business_id, business_name, business_type, owner_name, city, address, latitude, longitude, description, commercial_registration_no, store_logo, opening_hours, arrival_instructions, default_hourly_pay, default_slots_needed, is_verified)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE)");
        $bStmt->execute([
            $userId, $b['business_name'], $b['business_type'], $b['owner_name'], $b['city'], $b['address'],
            $b['latitude'], $b['longitude'], $b['description'], $b['commercial_registration_no'],
            $logoPath, $b['opening_hours'], $b['arrival_instructions'], $b['default_hourly_pay'], $b['default_slots_needed']
        ]);

        createNotification(
            $pdo,
            $userId,
            'Store Account Registered',
            'Your store is pending admin verification. Once verified, you can publish part-timer orders.',
            'system'
        );

        $admins = $pdo->query("SELECT admin_id FROM admins")->fetchAll();
        foreach ($admins as $adm) {
            createNotification(
                $pdo,
                (int)$adm['admin_id'],
                'New Store Pending Verification',
                "{$b['business_name']} ({$b['city']}) registered and needs verification.",
                'system'
            );
        }

        issuePhoneOtp($pdo, $userId, $phone);
        $pdo->commit();

        $_SESSION['pending_otp_user_id'] = $userId;
        setFlash('success', 'Store registered! Please verify your phone number with the 6-digit SMS code.');
        redirect('../verify_phone.php');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Store registration failed: ' . $e->getMessage());
        redirect('../register.php?tab=business');
    }
}

// 5. VERIFY SMS OTP CODE
if ($action === 'verify_otp') {
    $pendingUserId = (int)($_SESSION['pending_otp_user_id'] ?? 0);
    $enteredCode = trim($_POST['otp_code'] ?? '');

    if ($pendingUserId <= 0) {
        setFlash('error', 'Verification session expired. Please sign in.');
        redirect('../login.php');
    }

    if (!preg_match('/^\d{6}$/', $enteredCode)) {
        setFlash('error', 'Please enter a valid 6-digit numeric code.');
        redirect('../verify_phone.php');
    }

    $otpStmt = $pdo->prepare("SELECT otp_id, otp_code, expires_at, attempts FROM phone_otps WHERE user_id = ? AND is_used = FALSE ORDER BY otp_id DESC LIMIT 1");
    $otpStmt->execute([$pendingUserId]);
    $otp = $otpStmt->fetch();

    if (!$otp) {
        setFlash('error', 'No active verification code found. Please click Resend SMS Code.');
        redirect('../verify_phone.php');
    }

    if (strtotime($otp['expires_at']) < time()) {
        $pdo->prepare("UPDATE phone_otps SET is_used = TRUE WHERE otp_id = ?")->execute([$otp['otp_id']]);
        setFlash('error', 'Your verification code has expired. Please click Resend SMS Code.');
        redirect('../verify_phone.php');
    }

    if ((int)$otp['attempts'] >= 5) {
        $pdo->prepare("UPDATE phone_otps SET is_used = TRUE WHERE otp_id = ?")->execute([$otp['otp_id']]);
        setFlash('error', 'Too many failed attempts. Please request a new SMS code.');
        redirect('../verify_phone.php');
    }

    if (!hash_equals($otp['otp_code'], $enteredCode)) {
        $newAttempts = (int)$otp['attempts'] + 1;
        $pdo->prepare("UPDATE phone_otps SET attempts = ? WHERE otp_id = ?")->execute([$newAttempts, $otp['otp_id']]);
        $remaining = max(0, 5 - $newAttempts);
        if ($remaining === 0) {
            $pdo->prepare("UPDATE phone_otps SET is_used = TRUE WHERE otp_id = ?")->execute([$otp['otp_id']]);
            setFlash('error', 'Incorrect code. Maximum attempts reached — please click Resend SMS Code.');
        } else {
            setFlash('error', "Incorrect verification code. {$remaining} attempt(s) remaining.");
        }
        redirect('../verify_phone.php');
    }

    $pdo->beginTransaction();
    try {
        $pdo->prepare("UPDATE phone_otps SET is_used = TRUE WHERE otp_id = ?")->execute([$otp['otp_id']]);
        $pdo->prepare("UPDATE users SET is_phone_verified = TRUE WHERE user_id = ?")->execute([$pendingUserId]);
        $pdo->commit();
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', 'Verification error: ' . $e->getMessage());
        redirect('../verify_phone.php');
    }

    unset($_SESSION['pending_otp_user_id'], $_SESSION['demo_sms']);
    session_regenerate_id(true);
    $_SESSION['user'] = ['user_id' => $pendingUserId];
    $loaded = currentUser();

    setFlash('success', 'Phone number verified! Welcome to شغلني, ' . $loaded['display_name'] . '.');
    redirect('../' . dashboardPathForRole($loaded['role']));
}

// 6. RESEND SMS OTP CODE
if ($action === 'resend_otp') {
    $pendingUserId = (int)($_SESSION['pending_otp_user_id'] ?? 0);
    if ($pendingUserId <= 0) {
        setFlash('error', 'Verification session expired. Please sign in.');
        redirect('../login.php');
    }

    $uStmt = $pdo->prepare("SELECT phone_number FROM users WHERE user_id = ?");
    $uStmt->execute([$pendingUserId]);
    $uRow = $uStmt->fetch();

    if (!$uRow) {
        unset($_SESSION['pending_otp_user_id']);
        redirect('../login.php');
    }

    issuePhoneOtp($pdo, $pendingUserId, $uRow['phone_number']);
    setFlash('success', 'A new 6-digit verification code has been sent to ' . $uRow['phone_number'] . '.');
    redirect('../verify_phone.php');
}

// 7. UPDATE PROFILE
if ($action === 'update_profile') {
    $user = requireAuth(null, '../login.php');
    $userId = $user['user_id'];
    $phone = normalizePhoneNumber($_POST['phone_number'] ?? '');

    if ($phone === null) {
        setFlash('error', 'Please enter a valid Jordanian mobile number (e.g. 079XXXXXXX).');
        redirect('../profile.php');
    }

    $phoneChanged = ($phone !== $user['phone_number']);

    $pdo->beginTransaction();
    try {
        if ($phoneChanged) {
            $pdo->prepare("UPDATE users SET phone_number = ?, is_phone_verified = FALSE WHERE user_id = ?")->execute([$phone, $userId]);
        } else {
            $pdo->prepare("UPDATE users SET phone_number = ? WHERE user_id = ?")->execute([$phone, $userId]);
        }

        if ($user['role'] === 'worker') {
            $w = extractWorkerProfileFields($_POST);
            if (empty($w['first_name']) || empty($w['last_name'])) {
                throw new Exception('First and last name are required.');
            }
            $avail = $_POST['availability_status'] ?? 'available';
            if (!in_array($avail, ['available', 'busy', 'unavailable'], true)) {
                $avail = 'available';
            }

            $newPic = handleImageUpload('profile_picture', 'profiles');
            if ($newPic !== null) {
                $pdo->prepare("UPDATE users SET profile_picture = ? WHERE user_id = ?")->execute([$newPic, $userId]);
            }

            $pdo->prepare("UPDATE workers SET
                first_name = ?, last_name = ?, gender = ?, marital_status = ?, is_studying = ?,
                education_level = ?, university = ?, national_id = ?, city = ?, area = ?, bio = ?,
                work_experience = ?, languages = ?, availability_status = ?, availability_schedule = ?,
                max_travel_distance_km = ?, emergency_contact = ?, preferred_payment_method = ?
                WHERE worker_id = ?")
                ->execute([
                    $w['first_name'], $w['last_name'], $w['gender'], $w['marital_status'], $w['is_studying'],
                    $w['education_level'], $w['university'], $w['national_id'], $w['city'], $w['area'], $w['bio'],
                    $w['work_experience'], $w['languages'], $avail, $w['availability_schedule'],
                    $w['max_travel_distance_km'], $w['emergency_contact'], $w['preferred_payment_method'], $userId
                ]);

            syncWorkerSkills($pdo, $userId, $_POST['skills'] ?? []);
        } elseif ($user['role'] === 'business') {
            $b = extractBusinessProfileFields($_POST);
            if (empty($b['business_name']) || empty($b['owner_name']) || empty($b['address'])) {
                throw new Exception('Store name, owner name, and address are required.');
            }

            $newLogo = handleImageUpload('store_logo', 'logos');
            $logoSql = $newLogo !== null ? ', store_logo = ?' : '';
            $params = [
                $b['business_name'], $b['business_type'], $b['owner_name'], $b['city'], $b['address'],
                $b['latitude'], $b['longitude'], $b['commercial_registration_no'], $b['opening_hours'],
                $b['arrival_instructions'], $b['default_hourly_pay'], $b['default_slots_needed'], $b['description']
            ];
            if ($newLogo !== null) {
                $params[] = $newLogo;
            }
            $params[] = $userId;

            $pdo->prepare("UPDATE businesses SET
                business_name = ?, business_type = ?, owner_name = ?, city = ?, address = ?,
                latitude = ?, longitude = ?, commercial_registration_no = ?, opening_hours = ?,
                arrival_instructions = ?, default_hourly_pay = ?, default_slots_needed = ?, description = ?{$logoSql}
                WHERE business_id = ?")
                ->execute($params);
        } else {
            $fullName = trim($_POST['full_name'] ?? '');
            if (!empty($fullName)) {
                $pdo->prepare("UPDATE admins SET full_name = ? WHERE admin_id = ?")->execute([$fullName, $userId]);
            }
        }

        $newPassword = $_POST['new_password'] ?? '';
        $currentPassword = $_POST['current_password'] ?? '';
        if (!empty($newPassword)) {
            if (strlen($newPassword) < 8) {
                throw new Exception('New password must be at least 8 characters long.');
            }
            $pwStmt = $pdo->prepare("SELECT password_hash FROM users WHERE user_id = ?");
            $pwStmt->execute([$userId]);
            $hash = $pwStmt->fetchColumn();
            if (!password_verify($currentPassword, $hash)) {
                throw new Exception('Current password is incorrect.');
            }
            $newHash = password_hash($newPassword, PASSWORD_BCRYPT);
            $pdo->prepare("UPDATE users SET password_hash = ? WHERE user_id = ?")->execute([$newHash, $userId]);
        }

        if ($phoneChanged) {
            issuePhoneOtp($pdo, $userId, $phone);
            $pdo->commit();
            unset($_SESSION['user']);
            $_SESSION['pending_otp_user_id'] = $userId;
            setFlash('success', 'Profile saved! Please verify your new phone number with the 6-digit SMS code.');
            redirect('../verify_phone.php');
        }

        $pdo->commit();
        currentUser();
        setFlash('success', 'Profile updated successfully.');
    } catch (Exception $e) {
        $pdo->rollBack();
        setFlash('error', $e->getMessage());
    }

    redirect('../profile.php');
}

redirect('../index.php');
