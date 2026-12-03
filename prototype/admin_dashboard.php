<?php
require_once __DIR__ . '/includes/header.php';

$user = requireAuth('admin');
$pdo = getDB();

// 1. Platform Statistics
$totalUsers = (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
$totalJobs = (int)$pdo->query("SELECT COUNT(*) FROM job_posts")->fetchColumn();
$completedShifts = (int)$pdo->query("SELECT COUNT(*) FROM shifts WHERE status = 'completed'")->fetchColumn();
$dismissedShifts = (int)$pdo->query("SELECT COUNT(*) FROM shifts WHERE status = 'dismissed_early'")->fetchColumn();
$pendingReports = (int)$pdo->query("SELECT COUNT(*) FROM reports WHERE status = 'pending'")->fetchColumn();
$totalEarnings = (float)$pdo->query("SELECT COALESCE(SUM(total_pay), 0) FROM shifts WHERE status IN ('completed', 'dismissed_early')")->fetchColumn();

// 2. Early Dismiss Legal Audit Records
$dismissLogs = $pdo->query("SELECT s.*, 
    b.business_name, 
    w.first_name, w.last_name, u.phone_number AS worker_phone,
    j.title AS job_title, j.hourly_pay
    FROM shifts s 
    JOIN job_posts j ON s.job_id = j.job_id 
    JOIN businesses b ON j.business_id = b.business_id 
    JOIN workers w ON s.worker_id = w.worker_id 
    JOIN users u ON s.worker_id = u.user_id
    WHERE s.status = 'dismissed_early'
    ORDER BY s.check_out_time DESC, s.shift_id DESC")->fetchAll();

// 3. Reports & Disputes
$reports = $pdo->query("SELECT r.*,
    COALESCE(b1.business_name, CONCAT(w1.first_name, ' ', w1.last_name), u1.email) AS reporter_name,
    COALESCE(b2.business_name, CONCAT(w2.first_name, ' ', w2.last_name), u2.email) AS reported_name
    FROM reports r
    JOIN users u1 ON r.reporter_id = u1.user_id
    JOIN users u2 ON r.reported_id = u2.user_id
    LEFT JOIN businesses b1 ON r.reporter_id = b1.business_id
    LEFT JOIN workers w1 ON r.reporter_id = w1.worker_id
    LEFT JOIN businesses b2 ON r.reported_id = b2.business_id
    LEFT JOIN workers w2 ON r.reported_id = w2.worker_id
    ORDER BY (r.status = 'pending') DESC, r.report_id DESC")->fetchAll();

// 4. Low Rating Warnings (< 2.0 Stars)
$lowRatedWorkers = $pdo->query("SELECT w.*, u.email, u.phone_number 
    FROM workers w 
    JOIN users u ON w.worker_id = u.user_id 
    WHERE w.average_rating > 0 AND w.average_rating < 2.0")->fetchAll();

$lowRatedStores = $pdo->query("SELECT b.*, u.email, u.phone_number 
    FROM businesses b 
    JOIN users u ON b.business_id = u.user_id 
    WHERE b.average_rating > 0 AND b.average_rating < 2.0")->fetchAll();

// 5. Stores Verification
$stores = $pdo->query("SELECT b.*, u.email, u.phone_number, u.is_active
    FROM businesses b 
    JOIN users u ON b.business_id = u.user_id 
    ORDER BY b.is_verified ASC, b.business_id DESC")->fetchAll();

// 6. All Non-Admin Users Management
$allUsers = $pdo->query("SELECT u.user_id, u.email, u.phone_number, u.is_phone_verified, u.role, u.is_active, u.created_at,
    COALESCE(b.business_name, CONCAT(w.first_name, ' ', w.last_name)) AS full_name,
    COALESCE(b.city, w.city) AS city,
    COALESCE(b.average_rating, w.average_rating, 0.0) AS rating
    FROM users u
    LEFT JOIN businesses b ON u.user_id = b.business_id
    LEFT JOIN workers w ON u.user_id = w.worker_id
    WHERE u.role != 'admin'
    ORDER BY u.user_id DESC")->fetchAll();
?>

<!-- Platform Stats -->
<div class="row g-3 mb-4">
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #8b5cf6;">
            <div class="text-muted small">Registered Accounts</div>
            <div class="fs-4 fw-bold"><?= $totalUsers ?> Users</div>
            <div class="small text-muted">Workers, Stores &amp; Admins</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #3b82f6;">
            <div class="text-muted small">Job Orders</div>
            <div class="fs-4 fw-bold"><?= $totalJobs ?> Orders</div>
            <div class="small text-muted"><?= number_format($totalEarnings, 2) ?> JOD tracked</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #10b981;">
            <div class="text-muted small">Completed Shifts</div>
            <div class="fs-4 fw-bold text-success"><?= $completedShifts ?> Completed</div>
            <div class="small text-muted"><?= $dismissedShifts ?> Early Dismissals</div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="stat-card" style="border-left-color: #ef4444;">
            <div class="text-muted small">Pending Reports</div>
            <div class="fs-4 fw-bold text-danger"><?= $pendingReports ?> Pending</div>
            <div class="small text-muted">Disputes &amp; Reviews</div>
        </div>
    </div>
</div>

<!-- Section 1: Store Verification -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-building-circle-check text-primary me-2"></i>Store Verification Management</h5>
        <span class="badge bg-light text-dark border"><?= count($stores) ?> Stores</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Store Name</th>
                        <th>Owner</th>
                        <th>City / Address</th>
                        <th>Commercial Reg #</th>
                        <th>Rating</th>
                        <th>Status</th>
                        <th class="text-end">Action</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($stores as $st): ?>
                    <tr>
                        <td><strong><?= e($st['business_name']) ?></strong><br><small class="text-muted"><?= e($st['email']) ?></small></td>
                        <td><?= e($st['owner_name']) ?></td>
                        <td class="small"><?= e($st['city']) ?> - <?= e($st['address']) ?></td>
                        <td><code><?= e($st['commercial_registration_no'] ?: 'N/A') ?></code></td>
                        <td><i class="fa-solid fa-star text-warning"></i> <?= number_format((float)$st['average_rating'], 1) ?></td>
                        <td>
                            <?php if ((int)$st['is_verified']): ?>
                                <span class="badge bg-success"><i class="fa-solid fa-check me-1"></i>Verified</span>
                            <?php else: ?>
                                <span class="badge bg-warning text-dark">Pending Approval</span>
                            <?php endif; ?>
                        </td>
                        <td class="text-end">
                            <form action="actions/admin_action.php" method="POST" class="d-inline">
                                <input type="hidden" name="action" value="verify_store">
                                <input type="hidden" name="business_id" value="<?= (int)$st['business_id'] ?>">
                                <?php if (!(int)$st['is_verified']): ?>
                                    <input type="hidden" name="is_verified" value="1">
                                    <button type="submit" class="btn btn-sm btn-success">Approve &amp; Verify</button>
                                <?php else: ?>
                                    <input type="hidden" name="is_verified" value="0">
                                    <button type="submit" class="btn btn-sm btn-outline-secondary">Revoke</button>
                                <?php endif; ?>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Section 2: Early Dismiss Legal Audit Log -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-danger text-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-scale-balanced me-2"></i>Early Dismiss Audit Log (Non-Editable Legal Records)</h5>
        <span class="badge bg-white text-danger fw-bold"><?= count($dismissLogs) ?> Cases</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Shift</th>
                        <th>Store</th>
                        <th>Worker</th>
                        <th>Dismissed By</th>
                        <th>Reason</th>
                        <th>Notes</th>
                        <th>Hours &amp; Pay</th>
                    </tr>
                </thead>
                <tbody>
                <?php if (empty($dismissLogs)): ?>
                    <tr><td colspan="7" class="text-center py-4 text-muted">No early dismissals recorded.</td></tr>
                <?php else: ?>
                    <?php foreach ($dismissLogs as $log): ?>
                        <tr>
                            <td><span class="badge bg-dark">#<?= (int)$log['shift_id'] ?></span></td>
                            <td><strong><?= e($log['business_name']) ?></strong><br><small class="text-muted"><?= e($log['job_title']) ?></small></td>
                            <td><strong><?= e($log['first_name'] . ' ' . $log['last_name']) ?></strong><br><small class="text-muted"><?= e($log['worker_phone']) ?></small></td>
                            <td><span class="badge bg-danger-subtle text-danger fw-bold"><?= e(ucfirst($log['ended_early_by'])) ?></span></td>
                            <td><span class="fw-semibold text-danger small"><?= e($log['early_dismiss_reason']) ?></span></td>
                            <td><small class="text-muted"><?= e($log['early_dismiss_notes'] ?: 'No notes provided') ?></small></td>
                            <td><strong><?= number_format((float)$log['total_hours'], 2) ?> hrs</strong><br><span class="badge bg-success-subtle text-success"><?= number_format((float)$log['total_pay'], 2) ?> JOD</span></td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Section 3: Reports & Disputes Resolution -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-gavel text-primary me-2"></i>Reports &amp; Disputes Management</h5>
        <span class="badge bg-danger"><?= $pendingReports ?> Pending</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>ID</th>
                        <th>Reporter / Reported</th>
                        <th>Reason &amp; Details</th>
                        <th>Status</th>
                        <th class="text-end">Resolution</th>
                    </tr>
                </thead>
                <tbody>
                <?php if (empty($reports)): ?>
                    <tr><td colspan="5" class="text-center py-4 text-muted">No reports filed.</td></tr>
                <?php else: ?>
                    <?php foreach ($reports as $rep): ?>
                        <tr>
                            <td>#<?= (int)$rep['report_id'] ?><?= $rep['shift_id'] ? '<br><small class="text-muted">Shift #' . (int)$rep['shift_id'] . '</small>' : '' ?></td>
                            <td class="small">
                                <strong>From:</strong> <?= e($rep['reporter_name']) ?><br>
                                <strong>Against:</strong> <?= e($rep['reported_name']) ?>
                            </td>
                            <td class="small">
                                <strong class="text-danger"><?= e($rep['reason']) ?></strong><br>
                                <span class="text-muted"><?= e($rep['details']) ?></span>
                                <?php if (!empty($rep['admin_notes'])): ?>
                                    <div class="text-primary mt-1"><em>Admin Note: <?= e($rep['admin_notes']) ?></em></div>
                                <?php endif; ?>
                            </td>
                            <td>
                                <?php
                                $rBadge = match ($rep['status']) {
                                    'resolved' => 'bg-success',
                                    'dismissed' => 'bg-secondary',
                                    'reviewed' => 'bg-info text-dark',
                                    default => 'bg-warning text-dark'
                                };
                                ?>
                                <span class="badge <?= $rBadge ?>"><?= e(ucfirst($rep['status'])) ?></span>
                            </td>
                            <td class="text-end">
                                <button type="button" class="btn btn-sm btn-outline-primary" data-bs-toggle="modal" data-bs-target="#resolveReportModal<?= (int)$rep['report_id'] ?>">
                                    Update
                                </button>
                            </td>
                        </tr>

                        <!-- Resolve Report Modal -->
                        <div class="modal fade" id="resolveReportModal<?= (int)$rep['report_id'] ?>" tabindex="-1">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="actions/admin_action.php" method="POST">
                                        <input type="hidden" name="action" value="resolve_report">
                                        <input type="hidden" name="report_id" value="<?= (int)$rep['report_id'] ?>">
                                        <div class="modal-header">
                                            <h5 class="modal-title">Update Report #<?= (int)$rep['report_id'] ?></h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Status</label>
                                                <select name="status" class="form-select">
                                                    <?php foreach (['pending', 'reviewed', 'resolved', 'dismissed'] as $stOpt): ?>
                                                        <option value="<?= $stOpt ?>" <?= $rep['status'] === $stOpt ? 'selected' : '' ?>><?= ucfirst($stOpt) ?></option>
                                                    <?php endforeach; ?>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label fw-bold">Admin Notes</label>
                                                <textarea name="admin_notes" class="form-control" rows="3"><?= e($rep['admin_notes']) ?></textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                                            <button type="submit" class="btn btn-primary">Save Resolution</button>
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

<!-- Section 4: Performance Warnings & User Account Management -->
<div class="card shadow-sm border-0 mb-4">
    <div class="card-header bg-warning text-dark py-3">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-triangle-exclamation me-2"></i>Performance Warning Monitor (&lt; 2.0 Stars)</h5>
    </div>
    <div class="card-body">
        <?php if (empty($lowRatedWorkers) && empty($lowRatedStores)): ?>
            <div class="text-muted small"><i class="fa-solid fa-circle-check text-success me-2"></i>All rated workers and stores currently maintain ratings at or above 2.0 stars.</div>
        <?php else: ?>
            <div class="list-group">
                <?php foreach ($lowRatedWorkers as $lw): ?>
                    <div class="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                            <strong>Worker: <?= e($lw['first_name'] . ' ' . $lw['last_name']) ?></strong> (<?= e($lw['email']) ?>)
                            <div class="small text-danger">Average Rating: <?= number_format((float)$lw['average_rating'], 1) ?>★</div>
                        </div>
                        <span class="badge bg-danger">Low Rating Warning</span>
                    </div>
                <?php endforeach; ?>
                <?php foreach ($lowRatedStores as $ls): ?>
                    <div class="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                            <strong>Store: <?= e($ls['business_name']) ?></strong> (<?= e($ls['email']) ?>)
                            <div class="small text-danger">Average Rating: <?= number_format((float)$ls['average_rating'], 1) ?>★</div>
                        </div>
                        <span class="badge bg-danger">Low Rating Warning</span>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>
</div>

<div class="card shadow-sm border-0">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold"><i class="fa-solid fa-users-gear text-primary me-2"></i>Manage Platform Users</h5>
        <span class="badge bg-light text-dark border"><?= count($allUsers) ?> Accounts</span>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th>Name / Email</th>
                        <th>Role</th>
                        <th>City &amp; Phone</th>
                        <th>Rating</th>
                        <th>Account Status</th>
                        <th class="text-end">Action</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($allUsers as $u): ?>
                    <tr>
                        <td><strong><?= e($u['full_name']) ?></strong><br><small class="text-muted"><?= e($u['email']) ?></small></td>
                        <td><span class="badge badge-role badge-role-<?= e($u['role']) ?>"><?= $u['role'] === 'business' ? 'Store' : ucfirst($u['role']) ?></span></td>
                        <td class="small">
                            <?= e($u['city']) ?><br>
                            <span class="text-muted"><?= e($u['phone_number']) ?></span>
                            <?php if ((int)$u['is_phone_verified']): ?>
                                <span class="badge bg-success-subtle text-success border" title="Phone verified via SMS">SMS OK</span>
                            <?php else: ?>
                                <span class="badge bg-warning-subtle text-dark border" title="Phone not yet verified">Unverified</span>
                            <?php endif; ?>
                        </td>
                        <td><i class="fa-solid fa-star text-warning"></i> <?= number_format((float)$u['rating'], 1) ?></td>
                        <td>
                            <?php if ((int)$u['is_active']): ?>
                                <span class="badge bg-success">Active</span>
                            <?php else: ?>
                                <span class="badge bg-danger">Suspended</span>
                            <?php endif; ?>
                        </td>
                        <td class="text-end">
                            <form action="actions/admin_action.php" method="POST" class="d-inline">
                                <input type="hidden" name="action" value="toggle_user_status">
                                <input type="hidden" name="user_id" value="<?= (int)$u['user_id'] ?>">
                                <?php if ((int)$u['is_active']): ?>
                                    <input type="hidden" name="is_active" value="0">
                                    <button type="submit" class="btn btn-sm btn-outline-danger">Suspend</button>
                                <?php else: ?>
                                    <input type="hidden" name="is_active" value="1">
                                    <button type="submit" class="btn btn-sm btn-outline-success">Activate</button>
                                <?php endif; ?>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
