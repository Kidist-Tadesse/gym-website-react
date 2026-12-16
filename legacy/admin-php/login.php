<?php
require __DIR__ . '/lib.php';
start_session();

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    // Simple brute-force protection: max 5 attempts per 10 minutes per session
    $_SESSION['tries'] = array_filter($_SESSION['tries'] ?? [], fn($t) => $t > time() - 600);
    if (count($_SESSION['tries']) >= 5) {
        $error = 'Too many attempts. Wait 10 minutes.';
    } else {
        $hash = cfg('admin_password_hash');
        if ($hash && hash_equals(cfg('admin_user'), (string)($_POST['user'] ?? '')) && password_verify((string)($_POST['pass'] ?? ''), $hash)) {
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
            $_SESSION['tries'] = [];
            header('Location: index.php');
            exit;
        }
        $_SESSION['tries'][] = time();
        $error = $hash ? 'Wrong username or password.' : 'Admin password is not set in config.php yet.';
    }
}
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>Admin login</title>
<link href="https://cdn.jsdelivr.net/npm/remixicon@4.2.0/fonts/remixicon.css" rel="stylesheet">
<link href="admin.css" rel="stylesheet">
</head>
<body class="login-page">
<form method="post" class="login-card">
    <div class="brand big"><i class="ri-boxing-fill"></i> <?= e(cfg('gym_name')) ?></div>
    <p class="muted">Admin panel</p>
    <?php if ($error): ?><div class="flash err"><?= e($error) ?></div><?php endif; ?>
    <?= csrf_field() ?>
    <label>Username<input name="user" required autocomplete="username"></label>
    <label>Password<input type="password" name="pass" required autocomplete="current-password"></label>
    <button class="btn primary full">Log in</button>
</form>
</body>
</html>
