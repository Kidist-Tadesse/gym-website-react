<?php
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

$rows = db()->query('SELECT l.*, m.full_name FROM sms_log l LEFT JOIN members m ON m.id = l.member_id ORDER BY l.id DESC LIMIT 300')->fetchAll();
$labels = ['before' => 'Before due', 'due' => 'Due today', 'overdue' => 'Overdue', 'manual' => 'Manual', 'receipt' => 'Receipt', 'test' => 'Test'];

page_header('SMS log', 'sms');
?>
<div class="grid-2 top-align">
    <div class="card">
        <h3>Automatic reminders</h3>
        <ul class="rules">
            <?php if ((int)cfg('remind_days_before') > 0): ?><li><i class="ri-time-line"></i> <?= (int)cfg('remind_days_before') ?> days before the due date</li><?php endif; ?>
            <?php if (cfg('remind_on_due_date')): ?><li><i class="ri-calendar-event-line"></i> On the due date</li><?php endif; ?>
            <?php if ((int)cfg('remind_days_after') > 0): ?><li><i class="ri-alarm-warning-line"></i> <?= (int)cfg('remind_days_after') ?> days after, if still unpaid</li><?php endif; ?>
            <?php if (cfg('send_receipt_sms')): ?><li><i class="ri-check-double-line"></i> Thank-you SMS when a payment is recorded</li><?php endif; ?>
        </ul>
        <p class="muted">Runs daily from the cPanel cron job. Change the rules and message text in config.php.</p>
    </div>
    <form method="post" action="action.php" class="card form">
        <h3>Send test SMS</h3>
        <?= csrf_field() ?><input type="hidden" name="do" value="test">
        <label>Phone number<input name="phone" placeholder="0911223344" required></label>
        <button class="btn primary"><i class="ri-send-plane-line"></i> Send test</button>
    </form>
</div>

<div class="card table-card">
<table>
    <thead><tr><th>Date</th><th>To</th><th>Type</th><th>Message</th><th>Status</th></tr></thead>
    <tbody>
    <?php if (!$rows): ?><tr><td colspan="5" class="empty">No SMS sent yet.</td></tr><?php endif; ?>
    <?php foreach ($rows as $r): ?>
        <tr>
            <td class="nowrap"><?= date('d/m/Y H:i', strtotime($r['created_at'])) ?></td>
            <td><b><?= e($r['full_name'] ?? '—') ?></b><small><?= e($r['phone']) ?></small></td>
            <td><?= e($labels[$r['type']] ?? $r['type']) ?></td>
            <td class="msg"><?= nl2br(e($r['message'])) ?></td>
            <td><span class="pill <?= $r['status'] === 'sent' ? 'green' : ($r['status'] === 'failed' ? 'red' : 'grey') ?>" title="<?= e($r['response']) ?>"><?= e($r['status']) ?></span></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
</div>
<?php page_footer();
