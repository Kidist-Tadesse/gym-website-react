<?php
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

$id = (int)($_GET['id'] ?? $_POST['id'] ?? 0);
$m = ['full_name' => '', 'phone' => '', 'plan' => '', 'monthly_fee' => 0,
      'start_date' => date('Y-m-d'), 'expiry_date' => date('Y-m-d', strtotime('+1 month')),
      'sms_enabled' => 1, 'status' => 'active', 'notes' => ''];
$chosen = [];   // sport_id => ['needs_rent' => 0/1]

if ($id) {
    $st = db()->prepare('SELECT * FROM members WHERE id=?');
    $st->execute([$id]);
    $m = $st->fetch() ?: exit('Member not found');
    foreach (member_sports($id) as $sid => $r) $chosen[$sid] = ['needs_rent' => (int)$r['needs_rent']];
}

// Active sports, plus any inactive sport this member already has
$sports = [];
foreach (sports_list(false) as $s) {
    if ($s['is_active'] || isset($chosen[(int)$s['id']])) $sports[(int)$s['id']] = $s;
}

$errors = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $m['full_name']   = trim(mb_substr($_POST['full_name'] ?? '', 0, 100));
    $m['start_date']  = $_POST['start_date'] ?? date('Y-m-d');
    $m['expiry_date'] = $_POST['expiry_date'] ?? date('Y-m-d');
    $m['sms_enabled'] = !empty($_POST['sms_enabled']) ? 1 : 0;
    $m['status']      = in_array($_POST['status'] ?? '', ['active', 'frozen', 'cancelled'], true) ? $_POST['status'] : 'active';
    $m['notes']       = trim(mb_substr($_POST['notes'] ?? '', 0, 255));
    $phone = normalize_phone($_POST['phone'] ?? '');

    // Sports + rent, priced from Settings
    $chosen = [];
    $rows = [];
    $total = 0;
    foreach ((array)($_POST['sports'] ?? []) as $sid) {
        $sid = (int)$sid;
        if (!isset($sports[$sid])) continue;
        $s = $sports[$sid];
        $rent = ($s['rent_item'] && !empty($_POST['rent'][$sid])) ? 1 : 0;
        $chosen[$sid] = ['needs_rent' => $rent];
        $rentFee = $rent ? (float)$s['rent_fee'] : 0;
        $rows[] = [$sid, $rent, (float)$s['monthly_fee'], $rentFee];
        $total += (float)$s['monthly_fee'] + $rentFee;
    }
    $names = array_map(fn($r) => $sports[$r[0]]['name'] . ($r[1] ? ' (+rent)' : ''), $rows);
    $m['plan'] = mb_substr(implode(' + ', $names), 0, 255);

    // Monthly total: calculated, but staff can lower it (discount)
    $fee = trim($_POST['monthly_fee'] ?? '');
    $m['monthly_fee'] = $fee === '' ? $total : max(0, (float)$fee);

    if ($m['full_name'] === '') $errors[] = 'Name is required.';
    if (!$phone) $errors[] = 'Enter a valid Ethiopian mobile number (e.g. 0911223344).';
    if (!$rows) $errors[] = 'Choose at least one sport.';
    foreach (['start_date', 'expiry_date'] as $k) {
        if (!DateTime::createFromFormat('Y-m-d', $m[$k])) $errors[] = 'Invalid date.';
    }
    $m['phone'] = $phone ?: ($_POST['phone'] ?? '');

    if (!$errors) {
        $isNew = !$id;
        $pdo = db();
        $pdo->beginTransaction();
        $vals = [$m['full_name'], $m['phone'], $m['plan'], $m['monthly_fee'], $m['start_date'], $m['expiry_date'], $m['sms_enabled'], $m['status'], $m['notes']];
        if ($id) {
            $pdo->prepare('UPDATE members SET full_name=?, phone=?, plan=?, monthly_fee=?, start_date=?, expiry_date=?, sms_enabled=?, status=?, notes=? WHERE id=?')
                ->execute([...$vals, $id]);
            $pdo->prepare('DELETE FROM member_sports WHERE member_id=?')->execute([$id]);
        } else {
            $pdo->prepare('INSERT INTO members (full_name, phone, plan, monthly_fee, start_date, expiry_date, sms_enabled, status, notes) VALUES (?,?,?,?,?,?,?,?,?)')
                ->execute($vals);
            $id = (int)$pdo->lastInsertId();
        }
        $ins = $pdo->prepare('INSERT INTO member_sports (member_id, sport_id, needs_rent, fee, rent_fee) VALUES (?,?,?,?,?)');
        foreach ($rows as $r) $ins->execute([$id, ...$r]);
        $pdo->commit();

        flash($isNew ? 'Member registered. Now record the first payment.' : 'Member updated.');
        header('Location: ' . ($isNew ? "pay.php?id=$id&first=1" : 'index.php'));
        exit;
    }
}

$history = [];
if ($id) {
    $st = db()->prepare('SELECT * FROM payments WHERE member_id=? ORDER BY paid_on DESC, id DESC LIMIT 20');
    $st->execute([$id]);
    $history = $st->fetchAll();
}

page_header($id ? 'Edit member' : 'Register member', $id ? 'members' : 'add');
?>
<div class="grid-2">
<form method="post" class="card form" id="memberForm">
    <h2><?= $id ? 'Edit member' : 'Register new member' ?></h2>
    <?php foreach ($errors as $er): ?><div class="flash err"><?= e($er) ?></div><?php endforeach; ?>
    <?= csrf_field() ?><input type="hidden" name="id" value="<?= $id ?>">
    <div class="row">
        <label>Full name<input name="full_name" value="<?= e($m['full_name']) ?>" required maxlength="100"></label>
        <label>Mobile number<input name="phone" value="<?= e($m['phone']) ?>" required placeholder="0911223344"></label>
    </div>

    <fieldset class="sports">
        <legend>Sports <small class="muted">(choose one or more)</small></legend>
        <?php if (!$sports): ?><p class="muted">No sports yet. <a href="settings.php">Add sports in Settings</a>.</p><?php endif; ?>
        <?php foreach ($sports as $sid => $s):
            $on = isset($chosen[$sid]);
            $rentOn = $on && $chosen[$sid]['needs_rent']; ?>
            <div class="sport-row <?= $on ? 'on' : '' ?>">
                <label class="sport-pick">
                    <input type="checkbox" name="sports[]" value="<?= $sid ?>" data-fee="<?= (float)$s['monthly_fee'] ?>" <?= $on ? 'checked' : '' ?>>
                    <span class="sport-name"><?= e($s['name']) ?><?= $s['is_active'] ? '' : ' <small class="muted">(inactive)</small>' ?></span>
                    <span class="sport-fee"><?= money($s['monthly_fee']) ?> / month</span>
                </label>
                <?php if ($s['rent_item']): ?>
                    <div class="rent-ask">
                        <span>Needs <b><?= e($s['rent_item']) ?></b> rent?</span>
                        <label><input type="radio" name="rent[<?= $sid ?>]" value="0" <?= $rentOn ? '' : 'checked' ?>> No</label>
                        <label><input type="radio" name="rent[<?= $sid ?>]" value="1" data-rent="<?= (float)$s['rent_fee'] ?>" <?= $rentOn ? 'checked' : '' ?>> Yes (+<?= money($s['rent_fee']) ?> / month)</label>
                    </div>
                <?php endif; ?>
            </div>
        <?php endforeach; ?>
        <div class="sum">
            <div>Calculated total: <b id="calc">0 ETB</b> / month</div>
            <label>Monthly fee to charge (ETB)
                <input type="number" name="monthly_fee" id="fee" value="<?= (float)$m['monthly_fee'] ? e((float)$m['monthly_fee']) : '' ?>" min="0" step="10">
            </label>
            <small class="muted">Filled in automatically. Change it only if you give a discount.</small>
        </div>
    </fieldset>

    <div class="row">
        <label>Start date<input type="date" name="start_date" value="<?= e($m['start_date']) ?>" required></label>
        <label>Next payment due<input type="date" name="expiry_date" value="<?= e($m['expiry_date']) ?>" required></label>
    </div>
    <div class="row">
        <label>Status
            <select name="status">
                <?php foreach (['active' => 'Active', 'frozen' => 'Frozen (no reminders)', 'cancelled' => 'Cancelled'] as $k => $v): ?><option value="<?= $k ?>" <?= $m['status'] === $k ? 'selected' : '' ?>><?= $v ?></option><?php endforeach; ?>
            </select>
        </label>
        <label class="check"><input type="checkbox" name="sms_enabled" value="1" <?= $m['sms_enabled'] ? 'checked' : '' ?>> Send monthly payment reminder SMS</label>
    </div>
    <label>Notes<input name="notes" value="<?= e($m['notes']) ?>" maxlength="255"></label>
    <div class="form-actions">
        <button class="btn primary"><i class="ri-save-line"></i> <?= $id ? 'Save' : 'Register & record payment' ?></button>
        <a href="index.php" class="btn">Cancel</a>
    </div>
</form>

<?php if ($id): ?>
<div>
    <div class="card">
        <h3>Payment history</h3>
        <?php if (!$history): ?><p class="muted">No payments recorded yet.</p><?php endif; ?>
        <ul class="history">
            <?php foreach ($history as $p): ?>
                <li><b><?= money($p['amount']) ?></b> · <?= (int)$p['months'] ?> month(s) · <span class="pill grey"><?= e($p['method']) ?></span>
                    <small><?= fmt_date($p['paid_on']) ?> → valid until <?= fmt_date($p['new_expiry']) ?><?= $p['reference'] ? ' · Ref: ' . e($p['reference']) : '' ?></small></li>
            <?php endforeach; ?>
        </ul>
        <a href="pay.php?id=<?= $id ?>" class="btn green"><i class="ri-money-dollar-circle-line"></i> Record payment</a>
    </div>
    <form method="post" action="action.php" class="card danger" onsubmit="return confirm('Delete this member and all their history? This cannot be undone.')">
        <?= csrf_field() ?><input type="hidden" name="do" value="delete"><input type="hidden" name="id" value="<?= $id ?>">
        <h3>Delete member</h3>
        <p class="muted">Tip: set status to "Cancelled" instead, to keep the history.</p>
        <button class="btn red"><i class="ri-delete-bin-line"></i> Delete</button>
    </form>
</div>
<?php endif; ?>
</div>
<script>
// Show the rent question only for ticked sports, and keep the monthly total up to date
(function () {
    const form = document.getElementById('memberForm');
    const fee = document.getElementById('fee'), calc = document.getElementById('calc');
    let lastCalc = null;
    function update(first) {
        let total = 0;
        form.querySelectorAll('.sport-row').forEach(row => {
            const box = row.querySelector('input[type=checkbox]');
            row.classList.toggle('on', box.checked);
            if (!box.checked) return;
            total += +box.dataset.fee;
            const yes = row.querySelector('input[data-rent]:checked');
            if (yes) total += +yes.dataset.rent;
        });
        calc.textContent = total.toLocaleString() + ' ETB';
        // Auto-fill, unless staff typed their own (discounted) amount
        if (fee.value === '' || (!first && +fee.value === lastCalc)) fee.value = total;
        lastCalc = total;
    }
    form.addEventListener('change', e => { if (e.target.closest('.sports')) update(false); });
    update(true);
})();
</script>
<?php page_footer();
