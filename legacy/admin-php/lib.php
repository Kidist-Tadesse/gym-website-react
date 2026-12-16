<?php
/**
 * Shared helpers: config, database, auth, CSRF, SMS sending.
 */
if (!file_exists(__DIR__ . '/config.php')) {
    http_response_code(500);
    exit('Missing admin/config.php – copy config.sample.php to config.php and fill it in.');
}
$CONFIG = require __DIR__ . '/config.php';
date_default_timezone_set($CONFIG['timezone'] ?? 'Africa/Addis_Ababa');

function cfg($key, $default = null) {
    global $CONFIG;
    return $CONFIG[$key] ?? $default;
}

/* ---------------- Database ---------------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . cfg('db_host') . ';dbname=' . cfg('db_name') . ';charset=utf8mb4';
        $pdo = new PDO($dsn, cfg('db_user'), cfg('db_pass'), [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

/* ---------------- Session / auth ---------------- */
function start_session() {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'httponly' => true,
            'secure'   => !empty($_SERVER['HTTPS']),
            'samesite' => 'Strict',
        ]);
        session_start();
    }
}
function require_login() {
    start_session();
    if (empty($_SESSION['admin'])) {
        header('Location: login.php');
        exit;
    }
}
function csrf_token(): string {
    start_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['csrf'];
}
function csrf_field(): string {
    return '<input type="hidden" name="csrf" value="' . csrf_token() . '">';
}
function check_csrf() {
    start_session();
    if (empty($_POST['csrf']) || !hash_equals($_SESSION['csrf'] ?? '', $_POST['csrf'])) {
        http_response_code(400);
        exit('Invalid form token. Go back and try again.');
    }
}

/* ---------------- Helpers ---------------- */
function e($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

function flash($msg = null, $type = 'ok') {
    start_session();
    if ($msg !== null) { $_SESSION['flash'] = [$msg, $type]; return null; }
    $f = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $f;
}

/** Normalise Ethiopian numbers to +2519XXXXXXXX / +2517XXXXXXXX. Returns null if invalid. */
function normalize_phone(string $p): ?string {
    $d = preg_replace('/\D+/', '', $p);
    if (preg_match('/^251([79]\d{8})$/', $d, $m)) return '+251' . $m[1];
    if (preg_match('/^0([79]\d{8})$/', $d, $m))   return '+251' . $m[1];
    if (preg_match('/^([79]\d{8})$/', $d, $m))    return '+251' . $m[1];
    return null;
}

function money($n): string { return number_format((float)$n) . ' ETB'; }

/* ---------------- Sports & payment methods ---------------- */
function sports_list(bool $activeOnly = true): array {
    $sql = 'SELECT * FROM sports' . ($activeOnly ? ' WHERE is_active=1' : '') . ' ORDER BY sort_order, name';
    return db()->query($sql)->fetchAll();
}
function payment_methods(bool $activeOnly = true): array {
    $sql = 'SELECT * FROM payment_methods' . ($activeOnly ? ' WHERE is_active=1' : '') . ' ORDER BY sort_order, name';
    return db()->query($sql)->fetchAll();
}
/** A member's sports with names, keyed by sport_id. */
function member_sports(int $memberId): array {
    $st = db()->prepare('SELECT ms.*, s.name, s.rent_item FROM member_sports ms JOIN sports s ON s.id = ms.sport_id WHERE ms.member_id=? ORDER BY s.sort_order, s.name');
    $st->execute([$memberId]);
    $rows = [];
    foreach ($st->fetchAll() as $r) $rows[(int)$r['sport_id']] = $r;
    return $rows;
}

function fmt_date($ymd): string { return $ymd ? date('d/m/Y', strtotime($ymd)) : '-'; }

function days_until($ymd): int {
    $today = new DateTime('today');
    $d = new DateTime($ymd);
    return (int)$today->diff($d)->format('%r%a');
}

/** Build SMS text from a template and a member row. */
function render_sms(string $type, array $m, array $extra = []): string {
    $tpl = cfg('templates')[$type] ?? '';
    $vars = [
        '{name}'   => explode(' ', trim($m['full_name']))[0],
        '{plan}'   => $m['plan'],
        '{amount}' => number_format((float)$m['monthly_fee']),
        '{date}'   => fmt_date($extra['date'] ?? $m['expiry_date']),
        '{days}'   => (string)abs(days_until($m['expiry_date'])),
        '{gym}'    => cfg('gym_name'),
        '{phone}'  => cfg('gym_phone'),
    ];
    return strtr($tpl, $vars);
}

/* ---------------- SMS sending ----------------
 * All gateway-specific code is in send_sms_gateway().
 * If your provider's API differs, only change that function.
 */
function send_sms_gateway(string $phone, string $message): array {
    $s = cfg('sms');

    // AfroMessage (https://www.afromessage.com/developers)
    // IMPORTANT: confirm the endpoint and parameter names in your AfroMessage
    // dashboard docs before going live, then test with "Send test SMS".
    $query = http_build_query(array_filter([
        'from'    => $s['identifier'] ?? '',
        'sender'  => $s['sender_name'] ?? '',
        'to'      => $phone,
        'message' => $message,
    ], 'strlen'));

    $ch = curl_init($s['api_url'] . '?' . $query);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $s['token']],
    ]);
    $body = curl_exec($ch);
    $err  = curl_error($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($body === false) return [false, 'cURL error: ' . $err];
    $json = json_decode($body, true);
    $ok = $code === 200 && is_array($json) && (($json['acknowledge'] ?? '') === 'success');
    return [$ok, mb_substr($body, 0, 1000)];
}

/**
 * Send (or dry-run) an SMS and write it to sms_log.
 * Returns true on success.
 */
function send_sms(?int $memberId, string $phone, string $message, string $type, ?string $dueDate = null): bool {
    $dry = !empty(cfg('sms')['dry_run']);
    if ($dry) {
        [$ok, $resp, $status] = [true, 'Dry run – not sent', 'dry-run'];
    } else {
        [$ok, $resp] = send_sms_gateway($phone, $message);
        $status = $ok ? 'sent' : 'failed';
    }
    db()->prepare('INSERT INTO sms_log (member_id, phone, type, due_date, message, status, response) VALUES (?,?,?,?,?,?,?)')
        ->execute([$memberId, $phone, $type, $dueDate, $message, $status, $resp]);
    return $ok;
}

/** Was this reminder type already sent for this member and due date? (prevents duplicates) */
function already_sent(int $memberId, string $type, string $dueDate): bool {
    $st = db()->prepare("SELECT 1 FROM sms_log WHERE member_id=? AND type=? AND due_date=? AND status IN ('sent','dry-run') LIMIT 1");
    $st->execute([$memberId, $type, $dueDate]);
    return (bool)$st->fetchColumn();
}
