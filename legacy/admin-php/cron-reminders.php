<?php
/**
 * Daily SMS payment reminders.
 *
 * Set up in cPanel > Cron Jobs, once a day (e.g. 9:00 AM):
 *   /usr/local/bin/php /home/CPANELUSER/public_html/admin/cron-reminders.php
 *
 * It sends:
 *   - "before"  reminder N days before the due date
 *   - "due"     reminder on the due date
 *   - "overdue" reminder N days after the due date (if still unpaid)
 * Each reminder is sent only once per due date (checked in sms_log).
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('This script runs from cron only.');
}
require __DIR__ . '/lib.php';

$rules = [];
if (($n = (int)cfg('remind_days_before', 3)) > 0) $rules['before']  = date('Y-m-d', strtotime("+$n days"));
if (cfg('remind_on_due_date', true))                $rules['due']     = date('Y-m-d');
if (($n = (int)cfg('remind_days_after', 3)) > 0)  $rules['overdue'] = date('Y-m-d', strtotime("-$n days"));

$sent = 0; $skipped = 0; $failed = 0;
$st = db()->prepare("SELECT * FROM members WHERE status='active' AND sms_enabled=1 AND expiry_date=?");

foreach ($rules as $type => $date) {
    $st->execute([$date]);
    foreach ($st->fetchAll() as $m) {
        if (already_sent((int)$m['id'], $type, $m['expiry_date'])) { $skipped++; continue; }
        $ok = send_sms((int)$m['id'], $m['phone'], render_sms($type, $m), $type, $m['expiry_date']);
        $ok ? $sent++ : $failed++;
        usleep(300000); // small pause between messages
    }
}

echo date('Y-m-d H:i') . " reminders: sent=$sent skipped=$skipped failed=$failed" . PHP_EOL;
