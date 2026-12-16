<?php
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

$id = (int)($_GET['id'] ?? $_POST['id'] ?? 0);
$st = db()->prepare('SELECT * FROM members WHERE id=?');
$st->execute([$id]);
$m = $st->fetch() ?: exit('Member not found');

$DISCOUNT = [1 => 0, 3 => 10, 6 => 15, 12 => 20]; // same as the website pricing
$methods = [];
foreach (payment_methods() as $pm) $methods[$pm['name']] = $pm;
$sports = member_sports($id);

// First payment starts from the start date; later payments extend from the
// later of today or the current due date (early payers keep their remaining days).
$st = db()->prepare('SELECT COUNT(*) FROM payments WHERE member_id=?');
$st->execute([$id]);
$isFirst = (int)$st->fetchColumn() === 0;
$base = $isFirst ? strtotime($m['start_date']) : max(strtotime('today'), strtotime($m['expiry_date']));

$errors = [];
$form = ['months' => 1, 'amount' => '', 'method' => array_key_first($methods) ?? 'Cash', 'reference' => '', 'paid_on' => date('Y-m-d')];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $form['months']    = array_key_exists((int)($_POST['months'] ?? 0), $DISCOUNT) ? (int)$_POST['months'] : 1;
    $form['amount']    = max(0, (float)($_POST['amount'] ?? 0));
    $form['method']    = (string)($_POST['method'] ?? '');
    $form['reference'] = trim(mb_substr($_POST['reference'] ?? '', 0, 80));
    $form['paid_on']   = DateTime::createFromFormat('Y-m-d', $_POST['paid_on'] ?? '') ? $_POST['paid_on'] : date('Y-m-d');

    if (!isset($methods[$form['method']])) $errors[] = 'Choose a payment method.';
    elseif ($methods[$form['method']]['needs_ref'] && $form['reference'] === '') $errors[] = 'Enter the transaction / receipt number for ' . $form['method'] . '.';
    if ($form['amount'] <= 0) $errors[] = 'Enter the amount paid.';

    if (!$errors) {
        $months = $form['months'];
        $newExpiry = date('Y-m-d', strtotime("+$months months", $base));

        $pdo = db();
        $pdo->beginTransaction();
        $pdo->prepare('INSERT INTO payments (member_id, amount, months, method, reference, paid_on, new_expiry) VALUES (?,?,?,?,?,?,?)')
            ->execute([$id, $form['amount'], $months, $form['method'], $form['reference'] ?: null, $form['paid_on'], $newExpiry]);
        $pdo->prepare("UPDATE members SET expiry_date=?, status='active' WHERE id=?")->execute([$newExpiry, $id]);
        $pdo->commit();

        $msg = 'Payment saved (' . $form['method'] . '). Next payment due: ' . fmt_date($newExpiry) . '.';
        if (cfg('send_receipt_sms') && $m['sms_enabled'] && !empty($_POST['send_receipt'])) {
            $m['expiry_date'] = $newExpiry;
            $ok = send_sms($id, $m['phone'], render_sms('receipt', $m, ['date' => $newExpiry]), 'receipt', $newExpiry);
            $msg .= $ok ? ' Thank-you SMS sent.' : ' (Receipt SMS failed – see SMS log.)';
        }
        flash($msg);
        header('Location: index.php');
        exit;
    }
}

page_header('Record payment', 'members');
?>
<form method="post" class="card form narrow" id="payForm">
    <h2>Record payment</h2>
    <?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>
    <p class="muted"><b><?= e($m['full_name']) ?></b> · <?= e($m['phone']) ?> ·
        <?= $isFirst ? 'first payment, starts ' . fmt_date($m['start_date']) : 'currently due ' . fmt_date($m['expiry_date']) ?></p>

    <?php if ($sports): ?>
    <table class="breakdown">
        <?php foreach ($sports as $s): ?>
            <tr><td><?= e($s['name']) ?></td><td class="right"><?= money($s['fee']) ?></td></tr>
            <?php if ($s['needs_rent']): ?><tr class="sub"><td>+ <?= e($s['rent_item'] ?: 'Rent') ?> rent</td><td class="right"><?= money($s['rent_fee']) ?></td></tr><?php endif; ?>
        <?php endforeach; ?>
        <tr class="total"><td>Monthly fee</td><td class="right"><?= money($m['monthly_fee']) ?></td></tr>
    </table>
    <?php endif; ?>

    <?= csrf_field() ?><input type="hidden" name="id" value="<?= $id ?>">
    <div class="row">
        <label>Period
            <select name="months" id="months">
                <?php foreach ($DISCOUNT as $mo => $off): ?><option value="<?= $mo ?>" data-off="<?= $off ?>" <?= $form['months'] === $mo ? 'selected' : '' ?>><?= $mo ?> month<?= $mo > 1 ? 's' : '' ?><?= $off ? " (-$off%)" : '' ?></option><?php endforeach; ?>
            </select>
        </label>
        <label>Amount paid (ETB)<input type="number" name="amount" id="amount" min="0" step="10" value="<?= e($form['amount']) ?>" required></label>
    </div>

    <label>Payment method</label>
    <div class="methods">
        <?php foreach ($methods as $name => $pm): ?>
            <label class="method">
                <input type="radio" name="method" value="<?= e($name) ?>" data-ref="<?= (int)$pm['needs_ref'] ?>" <?= $form['method'] === $name ? 'checked' : '' ?>>
                <span><?= e($name) ?></span>
            </label>
        <?php endforeach; ?>
    </div>
    <?php if (!$methods): ?><p class="muted">No payment methods. <a href="settings.php">Add them in Settings</a>.</p><?php endif; ?>

    <div class="row">
        <label id="refBox">Transaction / receipt number<input name="reference" value="<?= e($form['reference']) ?>" maxlength="80" placeholder="e.g. Telebirr ID or bank ref"></label>
        <label>Paid on<input type="date" name="paid_on" value="<?= e($form['paid_on']) ?>"></label>
    </div>
    <?php if ($m['sms_enabled'] && cfg('send_receipt_sms')): ?>
        <label class="check"><input type="checkbox" name="send_receipt" value="1" checked> Send thank-you SMS</label>
    <?php endif; ?>
    <p class="muted" id="newDue"></p>
    <div class="form-actions">
        <button class="btn green"><i class="ri-check-line"></i> Save payment</button>
        <a href="index.php" class="btn">Cancel</a>
    </div>
</form>
<script>
const fee = <?= json_encode((float)$m['monthly_fee']) ?>;
const base = new Date(<?= json_encode(date('Y-m-d', $base)) ?> + 'T00:00:00');
const months = document.getElementById('months'), amount = document.getElementById('amount'), newDue = document.getElementById('newDue');
const refBox = document.getElementById('refBox'), refInput = refBox.querySelector('input');
function calc() {
    const mo = +months.value, off = +months.selectedOptions[0].dataset.off;
    amount.value = Math.round(fee * mo * (1 - off / 100) / 10) * 10;
    const d = new Date(base); d.setMonth(d.getMonth() + mo);
    newDue.textContent = 'Next payment will be due on ' + d.toLocaleDateString('en-GB');
}
function refToggle() {
    const sel = document.querySelector('input[name=method]:checked');
    const need = sel && sel.dataset.ref === '1';
    refBox.style.display = need ? '' : 'none';
    refInput.required = need;
}
months.addEventListener('change', calc);
document.querySelectorAll('input[name=method]').forEach(r => r.addEventListener('change', refToggle));
<?php if ($_SERVER['REQUEST_METHOD'] !== 'POST'): ?>calc();<?php else: ?>newDue.textContent = '';<?php endif; ?>
refToggle();
</script>
<?php page_footer();
