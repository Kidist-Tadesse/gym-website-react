<?php
/** Payments report: totals by payment method for a date range. */
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

$valid = fn($d) => DateTime::createFromFormat('Y-m-d', (string)$d) !== false;
$from   = $valid($_GET['from'] ?? '') ? $_GET['from'] : date('Y-m-01');
$to     = $valid($_GET['to'] ?? '')   ? $_GET['to']   : date('Y-m-d');
$method = (string)($_GET['method'] ?? '');

$where = 'p.paid_on BETWEEN ? AND ?';
$args = [$from, $to];
if ($method !== '') { $where .= ' AND p.method = ?'; $args[] = $method; }

$st = db()->prepare("SELECT p.*, m.full_name, m.phone, m.plan FROM payments p JOIN members m ON m.id = p.member_id WHERE $where ORDER BY p.paid_on DESC, p.id DESC LIMIT 1000");
$st->execute($args);
$rows = $st->fetchAll();

$st = db()->prepare("SELECT p.method, COUNT(*) n, SUM(p.amount) total FROM payments p WHERE $where GROUP BY p.method ORDER BY total DESC");
$st->execute($args);
$byMethod = $st->fetchAll();
$grand = array_sum(array_column($byMethod, 'total'));

page_header('Payments', 'payments');
?>
<form class="toolbar filters">
    <label>From <input type="date" name="from" value="<?= e($from) ?>"></label>
    <label>To <input type="date" name="to" value="<?= e($to) ?>"></label>
    <label>Method
        <select name="method">
            <option value="">All methods</option>
            <?php foreach (payment_methods(false) as $pm): ?><option <?= $method === $pm['name'] ? 'selected' : '' ?>><?= e($pm['name']) ?></option><?php endforeach; ?>
        </select>
    </label>
    <button class="btn primary"><i class="ri-filter-3-line"></i> Show</button>
    <a class="btn" href="?from=<?= date('Y-m-d') ?>&to=<?= date('Y-m-d') ?>">Today</a>
    <a class="btn" href="?">This month</a>
</form>

<div class="stats">
    <div class="stat green"><i class="ri-money-dollar-circle-line"></i><div><b><?= money($grand) ?></b><span>Total received</span></div></div>
    <?php foreach ($byMethod as $b): ?>
        <a class="stat" href="?from=<?= e($from) ?>&to=<?= e($to) ?>&method=<?= urlencode($b['method']) ?>"><i class="ri-wallet-3-line"></i><div><b><?= money($b['total']) ?></b><span><?= e($b['method']) ?> · <?= (int)$b['n'] ?></span></div></a>
    <?php endforeach; ?>
</div>

<div class="card table-card">
<table>
    <thead><tr><th>Date</th><th>Member</th><th>Sports</th><th>Months</th><th>Method</th><th>Reference</th><th class="right">Amount</th></tr></thead>
    <tbody>
    <?php if (!$rows): ?><tr><td colspan="7" class="empty">No payments in this period.</td></tr><?php endif; ?>
    <?php foreach ($rows as $p): ?>
        <tr>
            <td class="nowrap"><?= fmt_date($p['paid_on']) ?></td>
            <td><a href="member.php?id=<?= (int)$p['member_id'] ?>"><b><?= e($p['full_name']) ?></b></a><small><?= e($p['phone']) ?></small></td>
            <td><small><?= e($p['plan']) ?></small></td>
            <td><?= (int)$p['months'] ?></td>
            <td><span class="pill grey"><?= e($p['method']) ?></span></td>
            <td><?= e($p['reference'] ?? '') ?></td>
            <td class="right nowrap"><b><?= money($p['amount']) ?></b></td>
        </tr>
    <?php endforeach; ?>
    </tbody>
</table>
</div>
<?php page_footer();
