<?php
function page_header(string $title, string $active = '') {
    $f = flash();
    ?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= e($title) ?> · <?= e(cfg('gym_name')) ?> Admin</title>
<link href="https://cdn.jsdelivr.net/npm/remixicon@4.2.0/fonts/remixicon.css" rel="stylesheet">
<link href="admin.css" rel="stylesheet">
</head>
<body>
<header class="top">
    <a href="index.php" class="brand"><i class="ri-boxing-fill"></i> <?= e(cfg('gym_name')) ?> <small>Admin</small></a>
    <nav>
        <a href="index.php" class="<?= $active === 'members' ? 'on' : '' ?>"><i class="ri-team-line"></i> Members</a>
        <a href="member.php" class="<?= $active === 'add' ? 'on' : '' ?>"><i class="ri-user-add-line"></i> Register</a>
        <a href="payments.php" class="<?= $active === 'payments' ? 'on' : '' ?>"><i class="ri-money-dollar-circle-line"></i> Payments</a>
        <a href="settings.php" class="<?= $active === 'settings' ? 'on' : '' ?>"><i class="ri-settings-3-line"></i> Settings</a>
        <a href="sms-log.php" class="<?= $active === 'sms' ? 'on' : '' ?>"><i class="ri-message-3-line"></i> SMS log</a>
        <a href="logout.php"><i class="ri-logout-box-r-line"></i></a>
    </nav>
</header>
<?php if (!empty(cfg('sms')['dry_run'])): ?>
<div class="banner"><i class="ri-information-line"></i> <b>Test mode:</b> SMS are only saved to the log, not sent. Set <code>dry_run</code> to <code>false</code> in config.php when your SMS account is ready.</div>
<?php endif; ?>
<main class="wrap">
<?php if ($f): ?><div class="flash <?= e($f[1]) ?>"><?= e($f[0]) ?></div><?php endif;
}

function page_footer() {
    ?></main>
</body>
</html><?php
}
