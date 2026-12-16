<?php
/** Settings: sports (prices + rent item) and payment methods. */
require __DIR__ . '/lib.php';
require __DIR__ . '/layout.php';
require_login();

function clean_name($s, $max) { return trim(mb_substr((string)$s, 0, $max)); }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $pdo = db();
    $pdo->beginTransaction(); // save all rows or none
    try {
        if (($_POST['do'] ?? '') === 'sports') {
            $upd = $pdo->prepare('UPDATE sports SET name=?, monthly_fee=?, rent_item=?, rent_fee=?, is_active=?, sort_order=? WHERE id=?');
            $ins = $pdo->prepare('INSERT INTO sports (name, monthly_fee, rent_item, rent_fee, is_active, sort_order) VALUES (?,?,?,?,?,?)');
            foreach ((array)($_POST['s'] ?? []) as $key => $r) {
                $name = clean_name($r['name'] ?? '', 60);
                if ($name === '') continue;
                $item = clean_name($r['rent_item'] ?? '', 60);
                $vals = [$name, max(0, (float)($r['fee'] ?? 0)), $item ?: null, $item ? max(0, (float)($r['rent_fee'] ?? 0)) : 0,
                         !empty($r['active']) ? 1 : 0, (int)($r['sort'] ?? 0)];
                $key === 'new' ? $ins->execute($vals) : $upd->execute([...$vals, (int)$key]);
            }
            flash('Sports saved. New prices apply to members you register or edit from now on.');
        }
        if (($_POST['do'] ?? '') === 'methods') {
            $upd = $pdo->prepare('UPDATE payment_methods SET name=?, needs_ref=?, is_active=?, sort_order=? WHERE id=?');
            $ins = $pdo->prepare('INSERT INTO payment_methods (name, needs_ref, is_active, sort_order) VALUES (?,?,?,?)');
            foreach ((array)($_POST['p'] ?? []) as $key => $r) {
                $name = clean_name($r['name'] ?? '', 40);
                if ($name === '') continue;
                $vals = [$name, !empty($r['ref']) ? 1 : 0, !empty($r['active']) ? 1 : 0, (int)($r['sort'] ?? 0)];
                $key === 'new' ? $ins->execute($vals) : $upd->execute([...$vals, (int)$key]);
            }
            flash('Payment methods saved.');
        }
        $pdo->commit();
    } catch (PDOException $ex) {
        $pdo->rollBack();
        flash($ex->getCode() === '23000' ? 'That name already exists. Names must be different.' : 'Could not save: ' . $ex->getMessage(), 'err');
    }
    header('Location: settings.php');
    exit;
}

$sports = sports_list(false);
$methods = payment_methods(false);
page_header('Settings', 'settings');
?>
<form method="post" class="card">
    <?= csrf_field() ?><input type="hidden" name="do" value="sports">
    <h2><i class="ri-run-line"></i> Sports &amp; prices</h2>
    <p class="muted">If a sport has a <b>rent item</b>, the registration form asks “Needs … rent?” for that sport. Leave it empty if there is nothing to rent. Untick “Active” to hide a sport (members who already have it keep it).</p>
    <div class="table-card">
    <table class="edit">
        <thead><tr><th>Sport</th><th>Monthly fee (ETB)</th><th>Rent item</th><th>Rent / month (ETB)</th><th>Order</th><th>Active</th></tr></thead>
        <tbody>
        <?php foreach ($sports as $s): $k = (int)$s['id']; ?>
            <tr>
                <td><input name="s[<?= $k ?>][name]" value="<?= e($s['name']) ?>" maxlength="60" required></td>
                <td><input type="number" name="s[<?= $k ?>][fee]" value="<?= e((float)$s['monthly_fee']) ?>" min="0" step="10"></td>
                <td><input name="s[<?= $k ?>][rent_item]" value="<?= e($s['rent_item']) ?>" maxlength="60" placeholder="e.g. Boxing gloves"></td>
                <td><input type="number" name="s[<?= $k ?>][rent_fee]" value="<?= e((float)$s['rent_fee']) ?>" min="0" step="10"></td>
                <td><input type="number" name="s[<?= $k ?>][sort]" value="<?= (int)$s['sort_order'] ?>" class="xs"></td>
                <td><input type="checkbox" name="s[<?= $k ?>][active]" value="1" <?= $s['is_active'] ? 'checked' : '' ?>></td>
            </tr>
        <?php endforeach; ?>
            <tr class="new-row">
                <td><input name="s[new][name]" maxlength="60" placeholder="+ New sport (e.g. Swimming)"></td>
                <td><input type="number" name="s[new][fee]" min="0" step="10" placeholder="0"></td>
                <td><input name="s[new][rent_item]" maxlength="60" placeholder="optional"></td>
                <td><input type="number" name="s[new][rent_fee]" min="0" step="10" placeholder="0"></td>
                <td><input type="number" name="s[new][sort]" value="<?= count($sports) + 1 ?>" class="xs"></td>
                <td><input type="checkbox" name="s[new][active]" value="1" checked></td>
            </tr>
        </tbody>
    </table>
    </div>
    <div class="form-actions"><button class="btn primary"><i class="ri-save-line"></i> Save sports</button></div>
</form>

<form method="post" class="card">
    <?= csrf_field() ?><input type="hidden" name="do" value="methods">
    <h2><i class="ri-bank-card-line"></i> Payment methods</h2>
    <p class="muted">Tick “Ask reference” to require a transaction / receipt number (recommended for Telebirr and bank payments).</p>
    <div class="table-card">
    <table class="edit">
        <thead><tr><th>Method</th><th>Ask reference</th><th>Order</th><th>Active</th></tr></thead>
        <tbody>
        <?php foreach ($methods as $p): $k = (int)$p['id']; ?>
            <tr>
                <td><input name="p[<?= $k ?>][name]" value="<?= e($p['name']) ?>" maxlength="40" required></td>
                <td><input type="checkbox" name="p[<?= $k ?>][ref]" value="1" <?= $p['needs_ref'] ? 'checked' : '' ?>></td>
                <td><input type="number" name="p[<?= $k ?>][sort]" value="<?= (int)$p['sort_order'] ?>" class="xs"></td>
                <td><input type="checkbox" name="p[<?= $k ?>][active]" value="1" <?= $p['is_active'] ? 'checked' : '' ?>></td>
            </tr>
        <?php endforeach; ?>
            <tr class="new-row">
                <td><input name="p[new][name]" maxlength="40" placeholder="+ New method (e.g. Bank transfer – Wegagen)"></td>
                <td><input type="checkbox" name="p[new][ref]" value="1" checked></td>
                <td><input type="number" name="p[new][sort]" value="<?= count($methods) + 1 ?>" class="xs"></td>
                <td><input type="checkbox" name="p[new][active]" value="1" checked></td>
            </tr>
        </tbody>
    </table>
    </div>
    <div class="form-actions"><button class="btn primary"><i class="ri-save-line"></i> Save payment methods</button></div>
</form>
<?php page_footer();
