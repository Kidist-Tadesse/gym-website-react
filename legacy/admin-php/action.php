<?php
/** POST-only actions: send reminder now, delete member, test SMS. */
require __DIR__ . '/lib.php';
require_login();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Location: index.php'); exit; }
check_csrf();

$do = $_POST['do'] ?? '';
$id = (int)($_POST['id'] ?? 0);

if ($do === 'remind' && $id) {
    $st = db()->prepare('SELECT * FROM members WHERE id=?');
    $st->execute([$id]);
    if ($m = $st->fetch()) {
        $d = days_until($m['expiry_date']);
        $tpl = $d < 0 ? 'overdue' : ($d === 0 ? 'due' : 'before');
        $ok = send_sms($id, $m['phone'], render_sms($tpl, $m), 'manual', $m['expiry_date']);
        flash($ok ? "Reminder sent to {$m['full_name']}." : 'SMS failed – check the SMS log.', $ok ? 'ok' : 'err');
    }
    header('Location: index.php');
    exit;
}

if ($do === 'delete' && $id) {
    db()->prepare('DELETE FROM members WHERE id=?')->execute([$id]);
    flash('Member deleted.');
    header('Location: index.php');
    exit;
}

if ($do === 'test') {
    $phone = normalize_phone($_POST['phone'] ?? '');
    if (!$phone) {
        flash('Enter a valid phone number for the test.', 'err');
    } else {
        $ok = send_sms(null, $phone, 'Test SMS from ' . cfg('gym_name') . ' admin panel. ✓', 'test');
        flash($ok ? "Test SMS sent to $phone." : 'Test SMS failed – see the response in the log below.', $ok ? 'ok' : 'err');
    }
    header('Location: sms-log.php');
    exit;
}

header('Location: index.php');
