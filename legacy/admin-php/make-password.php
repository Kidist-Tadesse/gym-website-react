<?php
/**
 * One-time helper to create the admin password hash.
 * Open admin/make-password.php in the browser, type a password, copy the hash
 * into config.php ('admin_password_hash'), then DELETE this file from the server.
 */
$hash = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $p = (string)($_POST['p'] ?? '');
    $hash = strlen($p) >= 8 ? password_hash($p, PASSWORD_DEFAULT) : 'Password must be at least 8 characters.';
}
?><!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Make password</title>
<style>body{font-family:system-ui;max-width:560px;margin:60px auto;padding:0 20px}input,button{padding:10px;font-size:16px}code{display:block;word-break:break-all;background:#f1f5f9;padding:12px;border-radius:8px;margin:12px 0}</style></head>
<body>
<h2>Create admin password hash</h2>
<form method="post"><input type="password" name="p" placeholder="New admin password" required minlength="8"> <button>Create hash</button></form>
<?php if ($hash): ?><p>Copy this into <b>config.php</b> → <b>admin_password_hash</b>:</p><code><?= htmlspecialchars($hash) ?></code><p style="color:#dc2626"><b>Then delete make-password.php from the server.</b></p><?php endif; ?>
</body></html>
