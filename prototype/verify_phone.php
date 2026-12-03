<?php
require_once __DIR__ . '/includes/header.php';

if ($currentUser) {
    redirect(dashboardPathForRole($currentUser['role']));
}

$pendingUserId = (int)($_SESSION['pending_otp_user_id'] ?? 0);
if ($pendingUserId <= 0) {
    setFlash('error', 'No pending phone verification session. Please sign in or register.');
    redirect('login.php');
}

$pdo = getDB();
$uStmt = $pdo->prepare("SELECT user_id, email, phone_number, is_phone_verified, role FROM users WHERE user_id = ?");
$uStmt->execute([$pendingUserId]);
$pendingUser = $uStmt->fetch();

if (!$pendingUser) {
    unset($_SESSION['pending_otp_user_id'], $_SESSION['demo_sms']);
    setFlash('error', 'Account not found.');
    redirect('login.php');
}

if ((int)$pendingUser['is_phone_verified']) {
    unset($_SESSION['pending_otp_user_id'], $_SESSION['demo_sms']);
    setFlash('success', 'Your phone number is already verified. Please sign in.');
    redirect('login.php');
}

$otpStmt = $pdo->prepare("SELECT otp_code, expires_at, attempts, created_at FROM phone_otps WHERE user_id = ? AND is_used = FALSE ORDER BY otp_id DESC LIMIT 1");
$otpStmt->execute([$pendingUserId]);
$activeOtp = $otpStmt->fetch();

$phone = $pendingUser['phone_number'];
$maskedPhone = substr($phone, 0, 3) . ' •••• ' . substr($phone, -3);
$demoCode = $activeOtp['otp_code'] ?? ($_SESSION['demo_sms']['code'] ?? null);
?>

<div class="row justify-content-center">
    <div class="col-md-7 col-lg-5">
        <div class="card shadow-sm border-0 p-4 mb-4">
            <div class="text-center mb-4">
                <div class="bg-success text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style="width:58px;height:58px;">
                    <i class="fa-solid fa-comment-sms fa-xl"></i>
                </div>
                <h3 class="fw-bold mb-1">Phone Verification</h3>
                <p class="text-muted small mb-0">
                    Enter the 6-digit SMS code sent to <strong><?= e($maskedPhone) ?></strong>
                </p>
            </div>

            <form action="actions/auth_action.php" method="POST">
                <input type="hidden" name="action" value="verify_otp">

                <div class="mb-3">
                    <label for="otpInput" class="form-label fw-semibold">6-Digit Verification Code</label>
                    <input type="text"
                           name="otp_code"
                           id="otpInput"
                           class="form-control form-control-lg text-center fw-bold"
                           style="letter-spacing: 0.5rem; font-size: 1.5rem;"
                           maxlength="6"
                           inputmode="numeric"
                           pattern="\d{6}"
                           placeholder="000000"
                           required
                           autofocus>
                    <?php if ($activeOtp): ?>
                        <div class="form-text text-center">
                            Expires at <?= date('H:i:s', strtotime($activeOtp['expires_at'])) ?> •
                            Attempts used: <?= (int)$activeOtp['attempts'] ?> / 5
                        </div>
                    <?php endif; ?>
                </div>

                <button type="submit" class="btn btn-success w-100 py-2 fw-bold">
                    <i class="fa-solid fa-circle-check me-2"></i>Verify Phone Number
                </button>
            </form>

            <div class="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                <form action="actions/auth_action.php" method="POST" class="d-inline">
                    <input type="hidden" name="action" value="resend_otp">
                    <button type="submit" class="btn btn-link btn-sm p-0 text-decoration-none fw-semibold">
                        <i class="fa-solid fa-rotate-right me-1"></i>Resend SMS Code
                    </button>
                </form>
                <a href="login.php" class="small text-muted text-decoration-none">Back to Login</a>
            </div>
        </div>

        <!-- Simulated Demo SMS Inbox -->
        <div class="card border-info shadow-sm">
            <div class="card-header bg-info-subtle text-info-emphasis py-2 d-flex justify-content-between align-items-center">
                <span class="small fw-bold"><i class="fa-solid fa-mobile-screen-button me-1"></i>Simulated SMS Inbox (Demo Mode)</span>
                <span class="badge bg-info text-dark">Free Local Demo</span>
            </div>
            <div class="card-body">
                <?php if ($demoCode): ?>
                    <div class="p-3 rounded-3 bg-light border mb-2">
                        <div class="d-flex justify-content-between small text-muted mb-1">
                            <strong>From: شغلني (Shaghelny)</strong>
                            <span>To: <?= e($phone) ?></span>
                        </div>
                        <p class="mb-0 small">
                            Your Shaghelny verification code is <strong class="fs-5 text-primary font-monospace"><?= e($demoCode) ?></strong>. Valid for 5 minutes. Do not share this code.
                        </p>
                    </div>
                    <button type="button" class="btn btn-sm btn-outline-primary w-100" onclick="document.getElementById('otpInput').value='<?= e($demoCode) ?>'">
                        <i class="fa-solid fa-wand-magic-sparkles me-1"></i>Auto-Fill Code
                    </button>
                <?php else: ?>
                    <p class="small text-muted mb-0">No active SMS code found. Click <strong>Resend SMS Code</strong> above to generate a new 6-digit code.</p>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
