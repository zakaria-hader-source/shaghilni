<?php
require_once __DIR__ . '/includes/header.php';

$user = requireAuth();
$pdo = getDB();

$stmt = $pdo->prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY notification_id DESC LIMIT 50");
$stmt->execute([$user['user_id']]);
$notifications = $stmt->fetchAll();
?>

<div class="card shadow-sm border-0">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-bell text-primary me-2"></i>Notifications Center</h5>
        <?php if ($unreadNotifs > 0): ?>
            <form action="actions/admin_action.php" method="POST">
                <input type="hidden" name="action" value="mark_all_read">
                <button type="submit" class="btn btn-sm btn-outline-primary">
                    <i class="fa-solid fa-check-double me-1"></i>Mark All as Read
                </button>
            </form>
        <?php endif; ?>
    </div>
    <div class="list-group list-group-flush">
        <?php if (empty($notifications)): ?>
            <div class="p-4 text-center text-muted">No notifications yet.</div>
        <?php else: ?>
            <?php foreach ($notifications as $n): ?>
                <?php
                $badgeClass = match ($n['type']) {
                    'warning'         => 'bg-danger',
                    'early_dismiss'   => 'bg-danger-subtle text-danger',
                    'permanent_offer' => 'bg-primary',
                    'new_review'      => 'bg-warning text-dark',
                    'shift_reminder'  => 'bg-info text-dark',
                    default           => 'bg-secondary',
                };
                ?>
                <div class="list-group-item d-flex justify-content-between align-items-start py-3 <?= !(int)$n['is_read'] ? 'bg-primary-subtle bg-opacity-25' : '' ?>">
                    <div>
                        <div class="d-flex align-items-center gap-2 mb-1">
                            <span class="badge <?= $badgeClass ?>"><?= e(str_replace('_', ' ', ucfirst($n['type']))) ?></span>
                            <strong class="<?= !(int)$n['is_read'] ? 'text-dark' : 'text-secondary' ?>"><?= e($n['title']) ?></strong>
                            <?php if (!(int)$n['is_read']): ?>
                                <span class="badge rounded-pill bg-primary" style="font-size:0.65rem;">NEW</span>
                            <?php endif; ?>
                        </div>
                        <p class="mb-1 small text-dark"><?= e($n['message']) ?></p>
                        <small class="text-muted"><?= date('M d, Y H:i', strtotime($n['created_at'])) ?></small>
                    </div>
                    <?php if (!(int)$n['is_read']): ?>
                        <form action="actions/admin_action.php" method="POST">
                            <input type="hidden" name="action" value="mark_notification_read">
                            <input type="hidden" name="notification_id" value="<?= (int)$n['notification_id'] ?>">
                            <button type="submit" class="btn btn-sm btn-light border">Mark Read</button>
                        </form>
                    <?php endif; ?>
                </div>
            <?php endforeach; ?>
        <?php endif; ?>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
