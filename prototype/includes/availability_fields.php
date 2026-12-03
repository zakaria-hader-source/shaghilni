<?php
// Shared structured availability schedule fields (Days + Hours)
$availParsed = $availParsed ?? ['days' => ['Sun', 'Tue', 'Thu'], 'from' => '14:00', 'to' => '22:00'];
$allDays = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
?>
<div class="border rounded-3 p-2 bg-light">
    <div class="d-flex flex-wrap gap-3 mb-2">
        <?php foreach ($allDays as $day): ?>
            <div class="form-check form-check-inline m-0">
                <input class="form-check-input" type="checkbox" name="avail_days[]" value="<?= e($day) ?>" id="day_<?= e($day) ?>"
                    <?= in_array($day, $availParsed['days'], true) ? 'checked' : '' ?>>
                <label class="form-check-label small" for="day_<?= e($day) ?>"><?= e($day) ?></label>
            </div>
        <?php endforeach; ?>
    </div>
    <div class="row g-2 align-items-center">
        <div class="col-6">
            <div class="input-group input-group-sm">
                <span class="input-group-text">From</span>
                <input type="time" name="avail_from" class="form-control" value="<?= e($availParsed['from']) ?>">
            </div>
        </div>
        <div class="col-6">
            <div class="input-group input-group-sm">
                <span class="input-group-text">To</span>
                <input type="time" name="avail_to" class="form-control" value="<?= e($availParsed['to']) ?>">
            </div>
        </div>
    </div>
</div>
