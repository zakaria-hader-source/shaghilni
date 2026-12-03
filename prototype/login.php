<?php
require_once __DIR__ . '/includes/header.php';

if ($currentUser) {
    redirect(dashboardPathForRole($currentUser['role']));
}
?>

<div class="row justify-content-center">
    <div class="col-md-6 col-lg-5">
        <div class="card shadow-sm border-0 p-4 mb-4">
            <div class="text-center mb-4">
                <div class="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style="width:56px;height:56px;">
                    <i class="fa-solid fa-right-to-bracket fa-lg"></i>
                </div>
                <h3 class="fw-bold mb-1">Sign In to شغلني</h3>
                <p class="text-muted small mb-0">Enter your email and password to access your account</p>
            </div>

            <form action="actions/auth_action.php" method="POST" id="loginForm">
                <input type="hidden" name="action" value="login">

                <div class="mb-3">
                    <label for="loginEmail" class="form-label fw-semibold">Email Address</label>
                    <input type="email" name="email" id="loginEmail" class="form-control" placeholder="name@example.com" required autofocus>
                </div>

                <div class="mb-4">
                    <label for="loginPassword" class="form-label fw-semibold">Password</label>
                    <input type="password" name="password" id="loginPassword" class="form-control" placeholder="Minimum 8 characters" required>
                </div>

                <button type="submit" class="btn btn-primary w-100 py-2 fw-bold">
                    <i class="fa-solid fa-lock-open me-2"></i>Sign In
                </button>
            </form>

            <hr class="my-4">
            <div class="text-center small">
                Don't have an account yet?
                <a href="register.php" class="fw-bold text-decoration-none">Create an Account</a>
            </div>
        </div>

        <!-- Seeded Demo Credentials Helper -->
        <div class="card border-0 bg-white shadow-sm p-3">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="small fw-bold text-secondary"><i class="fa-solid fa-flask me-1"></i>Demo Accounts (Password: <code>password123</code>)</span>
            </div>
            <div class="d-grid gap-2">
                <button type="button" class="btn btn-sm btn-outline-success text-start" onclick="fillDemo('sara.student@ses.yu.edu.jo')">
                    <i class="fa-solid fa-user-graduate me-2"></i><strong>Worker:</strong> sara.student@ses.yu.edu.jo
                </button>
                <button type="button" class="btn btn-sm btn-outline-primary text-start" onclick="fillDemo('contact@albaraka-cafe.jo')">
                    <i class="fa-solid fa-store me-2"></i><strong>Store:</strong> contact@albaraka-cafe.jo
                </button>
                <button type="button" class="btn btn-sm btn-outline-dark text-start" onclick="fillDemo('admin@shaghelny.jo')">
                    <i class="fa-solid fa-shield-halved me-2"></i><strong>Admin:</strong> admin@shaghelny.jo
                </button>
            </div>
        </div>
    </div>
</div>

<script>
function fillDemo(email) {
    document.getElementById('loginEmail').value = email;
    document.getElementById('loginPassword').value = 'password123';
}
</script>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
