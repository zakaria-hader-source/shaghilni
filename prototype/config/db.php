<?php
// ============================================================================
// شغلني (Shaghelny) — Database Configuration & Core Backend Helpers
// ============================================================================

define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'shaghelny_db');
define('DB_PORT', '3306');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=utf8mb4";
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            die("<div style='font-family:sans-serif;padding:20px;background:#ffebee;color:#c62828;border:1px solid #ef9a9a;border-radius:6px;'>
                <h3>Database Connection Error</h3>
                <p>Could not connect to MySQL database <strong>" . DB_NAME . "</strong> on " . DB_HOST . ".</p>
                <p><small>Details: " . htmlspecialchars($e->getMessage()) . "</small></p>
                <hr>
                <p>Make sure MySQL is running in XAMPP and you have imported <code>schema_and_samples.sql</code>.</p>
            </div>");
        }
    }
    return $pdo;
}

function e($value): string {
    return htmlspecialchars((string)($value ?? ''), ENT_QUOTES, 'UTF-8');
}

function setFlash(string $type, string $message): void {
    $_SESSION['flash_' . $type] = $message;
}

function redirect(string $path): void {
    header("Location: {$path}");
    exit;
}

function dashboardPathForRole(string $role): string {
    return match ($role) {
        'worker'   => 'worker_dashboard.php',
        'business' => 'store_dashboard.php',
        'admin'    => 'admin_dashboard.php',
        default    => 'index.php',
    };
}

/**
 * Returns the authenticated user array from session after verifying the account is still active.
 */
function currentUser(): ?array {
    if (empty($_SESSION['user']['user_id'])) {
        return null;
    }

    $pdo = getDB();
    $stmt = $pdo->prepare("SELECT u.user_id, u.email, u.phone_number, u.is_phone_verified, u.profile_picture, u.role, u.is_active,
        w.first_name, w.last_name, w.city AS worker_city, w.average_rating AS worker_rating,
        b.business_name, b.city AS store_city, b.average_rating AS store_rating, b.is_verified, b.store_logo,
        a.full_name AS admin_name
        FROM users u
        LEFT JOIN workers w ON u.user_id = w.worker_id
        LEFT JOIN businesses b ON u.user_id = b.business_id
        LEFT JOIN admins a ON u.user_id = a.admin_id
        WHERE u.user_id = ?");
    $stmt->execute([$_SESSION['user']['user_id']]);
    $row = $stmt->fetch();

    if (!$row || !(int)$row['is_active'] || !(int)$row['is_phone_verified']) {
        unset($_SESSION['user']);
        return null;
    }

    if ($row['role'] === 'worker') {
        $displayName = $row['first_name'] . ' ' . $row['last_name'];
        $city = $row['worker_city'];
        $rating = (float)$row['worker_rating'];
    } elseif ($row['role'] === 'business') {
        $displayName = $row['business_name'];
        $city = $row['store_city'];
        $rating = (float)$row['store_rating'];
    } else {
        $displayName = $row['admin_name'] ?: 'System Admin';
        $city = 'Irbid';
        $rating = 5.0;
    }

    $_SESSION['user'] = [
        'user_id'           => (int)$row['user_id'],
        'email'             => $row['email'],
        'phone_number'      => $row['phone_number'],
        'is_phone_verified' => (bool)$row['is_phone_verified'],
        'profile_picture'   => $row['profile_picture'],
        'store_logo'        => $row['store_logo'],
        'role'              => $row['role'],
        'display_name'      => $displayName,
        'city'              => $city,
        'rating'            => $rating,
        'is_verified'       => (bool)($row['is_verified'] ?? true),
    ];

    return $_SESSION['user'];
}

function requireAuth(?string $requiredRole = null, string $loginPath = 'login.php'): array {
    $user = currentUser();
    if (!$user) {
        setFlash('error', 'Please sign in to access this page.');
        redirect($loginPath);
    }
    if ($requiredRole !== null && $user['role'] !== $requiredRole) {
        setFlash('error', 'You do not have permission to access that section.');
        redirect(dashboardPathForRole($user['role']));
    }
    return $user;
}

function createNotification(PDO $pdo, int $userId, string $title, string $message, string $type = 'system'): void {
    $stmt = $pdo->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $title, $message, $type]);
}

function getUnreadNotificationCount(int $userId): int {
    $pdo = getDB();
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = FALSE");
    $stmt->execute([$userId]);
    return (int)$stmt->fetchColumn();
}

/**
 * Normalizes a phone number (strips spaces/dashes and converts +9627... to 07...).
 * Returns null if the format is not a valid mobile number.
 */
function normalizePhoneNumber(string $raw): ?string {
    $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim($raw));
    if (preg_match('/^(?:\+962|00962|962)(7[789]\d{7})$/', $cleaned, $m)) {
        return '0' . $m[1];
    }
    if (preg_match('/^07[789]\d{7}$/', $cleaned)) {
        return $cleaned;
    }
    return null;
}

/**
 * Generates a 6-digit SMS OTP code, stores it in phone_otps (5-min expiry),
 * and pushes a simulated SMS payload into session for demo/testing.
 */
function issuePhoneOtp(PDO $pdo, int $userId, string $phone): string {
    $pdo->prepare("UPDATE phone_otps SET is_used = TRUE WHERE user_id = ? AND is_used = FALSE")->execute([$userId]);

    $code = (string)random_int(100000, 999999);
    $stmt = $pdo->prepare("INSERT INTO phone_otps (user_id, phone_number, otp_code, expires_at)
        VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))");
    $stmt->execute([$userId, $phone, $code]);

    $_SESSION['demo_sms'] = [
        'phone'   => $phone,
        'code'    => $code,
        'sent_at' => date('H:i:s'),
    ];

    return $code;
}

/**
 * Validates and saves an uploaded JPG/PNG/WebP image under prototype/uploads/<subDir>/.
 * Returns relative web path or null when no file was chosen.
 */
function handleImageUpload(string $fieldName, string $subDir): ?string {
    if (empty($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $file = $_FILES[$fieldName];
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('Image upload failed (error code ' . $file['error'] . ').');
    }
    if ($file['size'] > 2 * 1024 * 1024) {
        throw new Exception('Image must be 2 MB or smaller.');
    }

    $mimeMap = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
    ];
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if (!isset($mimeMap[$mime])) {
        throw new Exception('Only JPG, PNG, and WebP images are allowed.');
    }

    $targetDir = dirname(__DIR__) . '/uploads/' . $subDir;
    if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true)) {
        throw new Exception('Could not create upload directory.');
    }

    $filename = bin2hex(random_bytes(12)) . '.' . $mimeMap[$mime];
    $destPath = $targetDir . '/' . $filename;
    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        throw new Exception('Failed to save uploaded image.');
    }

    return 'uploads/' . $subDir . '/' . $filename;
}

function buildAvailabilitySchedule(array $days, string $fromTime, string $toTime): ?string {
    $allowedDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    $selected = array_values(array_intersect($allowedDays, $days));
    if (empty($selected)) {
        return null;
    }
    $from = preg_match('/^\d{2}:\d{2}$/', $fromTime) ? $fromTime : '09:00';
    $to = preg_match('/^\d{2}:\d{2}$/', $toTime) ? $toTime : '17:00';
    return implode(', ', $selected) . " ({$from} - {$to})";
}

function parseAvailabilitySchedule(?string $schedule): array {
    $result = ['days' => [], 'from' => '14:00', 'to' => '22:00'];
    if (empty($schedule)) {
        return $result;
    }
    if (preg_match('/^([A-Za-z,\s]+)\((\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\)$/', trim($schedule), $m)) {
        $result['days'] = array_map('trim', explode(',', $m[1]));
        $result['from'] = $m[2];
        $result['to'] = $m[3];
    }
    return $result;
}
