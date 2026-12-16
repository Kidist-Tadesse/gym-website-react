<?php
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

$filter = $_GET['f'] ?? 'all';
$q = trim($_GET['q'] ?? '');

$where = ["status <> 'cancelled'"];
$args = [];
switch ($filter) {
    case 'soon':    $where[] = 'expiry_date BETWEEN CURDATE() AND CURDATE() + INTERVAL 7 DAY'; break;
    case 'overdue': $where[] = 'expiry_date < CURDATE()'; break;
    case 'active':  $where[] = 'expiry_date >= CURDATE()'; break;
    case 'cancelled': $where = ["status = 'cancelled'"]; break;
}
if ($q !== '') {
    $digits = preg_replace('/\D/', '', $q);
    $where[] = '(full_name LIKE ? OR phone LIKE ?)';
    $args[] = "%$q%";
    $args[] = $digits === '' ? "%$q%" : '%' . ltrim($digits, '0') . '%';
}
$sport = (int)($_GET['sport'] ?? 0);
if ($sport) {
    $where[] = 'id IN (SELECT member_id FROM member_sports WHERE sport_id = ?)';
    $args[] = $sport;
}
$st = db()->prepare('SELECT * FROM members WHERE ' . implode(' AND ', $where) . ' ORDER BY expiry_date ASC LIMIT 500');
$st->execute($args);
$members = $st->fetchAll();

$stats = db()->query("SELECT
    SUM(status<>'cancelled') AS total,
    SUM(status<>'cancelled' AND expiry_date >= CURDATE()) AS active,
    SUM(status<>'cancelled' AND expiry_date BETWEEN CURDATE() AND CURDATE() + INTERVAL 7 DAY) AS soon,
    SUM(status<>'cancelled' AND expiry_date < CURDATE()) AS overdue
    FROM members")->fetch();
$smsToday = db()->query("SELECT COUNT(*) FROM sms_log WHERE DATE(created_at) = CURDATE()")->fetchColumn();

page_header('Members', 'members');
?>
<div class="stats">
    <a href="?f=all" class="stat"><i class="ri-team-line"></i><div><b><?= (int)$stats['total'] ?></b><span>Members</span></div></a>
    <a href="?f=active" class="stat green"><i class="ri-checkbox-circle-line"></i><div><b><?= (int)$stats['active'] ?></b><span>Paid up</span></div></a>
    <a href="?f=soon" class="stat amber"><i class="ri-alarm-warning-line"></i><div><b><?= (int)$stats['soon'] ?></b><span>Due in 7 days</span></div></a>
    <a href="?f=overdue" class="stat red"><i class="ri-error-warning-line"></i><div><b><?= (int)$stats['overdue'] ?></b><span>Overdue</span></div></a>
    <a href="sms-log.php" class="stat blue"><i class="ri-message-3-line"></i><div><b><?= (int)$smsToday ?></b><span>SMS today</span></div></a>
</div>

<div class="toolbar">
    <div class="tabs">
        <?php foreach (['all' => 'All', 'soon' => 'Due soon', 'overdue' => 'Overdue', 'active' => 'Paid up', 'cancelled' => 'Cancelled'] as $k => $label): ?>
            <a href="?f=<?= $k ?>" class="<?= $filter === $k ? 'on' : '' ?>"><?= $label ?></a>
        <?php endforeach; ?>
    </div>
    <form class="search"><input type="hidden" name="f" value="<?= e($filter) ?>"><i class="ri-search-line"></i><input name="q" value="<?= e($q) ?>" placeholder="Search name or phone">
        <select name="sport" class="sport-filter" onchange="this.form.submit()">
            <option value="0">All sports</option>
            <?php foreach (sports_list(false) as $s): ?><option value="<?= (int)$s['id'] ?>" <?= $sport === (int)$s['id'] ? 'selected' : '' ?>><?= e($s['name']) ?></option><?php endforeach; ?>
        </select>
    </form>
    <a href="member.php" class="btn primary"><i class="ri-user-add-line"></i> Register member</a>
</div>

<div class="card table-card">
<table>
    <thead><tr><th>Member</th><th>Sports</th><th>Monthly fee</th><th>Due date</th><th>Status</th><th class="right">Actions</th></tr></thead>
    <tbody>
    <?php if (!$members): ?>
        <tr><td colspan="6" class="empty">No members here yet. <a href="member.php">Add the first member</a>.</td></tr>
    <?php endif; ?>
    <?php foreach ($members as $m):
        $d = days_until($m['expiry_date']);
        if ($m['status'] === 'cancelled') { $cls = 'grey'; $txt = 'Cancelled'; }
        elseif ($m['status'] === 'frozen') { $cls = 'grey'; $txt = 'Frozen'; }
        elseif ($d < 0) { $cls = 'red'; $txt = abs($d) . ' days overdue'; }
        elseif ($d === 0) { $cls = 'amber'; $txt = 'Due today'; }
        elseif ($d <= 7) { $cls = 'amber'; $txt = "Due in $d days"; }
        else { $cls = 'green'; $txt = 'Paid up'; }
    ?>
        <tr>
            <td><b><?= e($m['full_name']) ?></b><small><?= e($m['phone']) ?><?= $m['sms_enabled'] ? '' : ' · <i class="ri-chat-off-line" title="SMS off"></i>' ?></small></td>
            <td><?= e($m['plan']) ?></td>
            <td><?= number_format((float)$m['monthly_fee']) ?> ETB</td>
            <td><?= fmt_date($m['expiry_date']) ?></td>
            <td><span class="pill <?= $cls ?>"><?= $txt ?></span></td>
            <td class="right actions">
                <a href="pay.php?id=<?= (int)$m['id'] ?>" class="btn sm green" title="Record payment"><i class="ri-money-dollar-circle-line"></i> Pay</a>
                <form method="post" action="action.php" onsubmit="return confirm('Send a reminder SMS to <?= e(addslashes($m['full_name'])) ?> now?')">
                    <?= csrf_field() ?><input type="hidden" name="do" value="remind"><input type="hidden" name="id" value="<?= (int)$m['id'] ?>">
                    <button class="btn sm" title="Send reminder SMS now" <?= $m['sms_enabled'] ? '' : 'disabled' ?>><i class="ri-message-2-line"></i></button>
                </form>
                <a href="member.php?id=<?= (int)$m['id'] ?>" class="btn sm" title="Edit"><i class="ri-pencil-line"></i></a>
            </td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
</div>
<?php page_footer();
