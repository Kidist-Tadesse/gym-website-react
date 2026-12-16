<?php
/**
 * Join / Free-trial form handler for shared (cPanel) hosting.
 * 1. Change $TO to the gym's email address.
 * 2. Change $FROM to an address on YOUR domain (create it in cPanel > Email Accounts),
 *    otherwise many mail servers will mark the message as spam.
 */
$TO   = 'info@powerhousefitness.et';
$FROM = 'website@powerhousefitness.et';

header('Content-Type: application/json; charset=utf-8');

function respond($ok, $error = '', $code = 200) {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'error' => $error]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', 405);
}

// Honeypot: real users never fill this hidden field
if (!empty($_POST['website'])) {
    respond(true);
}

// Clean input: strip tags and remove line breaks from single-line fields (prevents header injection)
function clean_line($v, $max) {
    $v = trim(strip_tags((string)$v));
    $v = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $v);
    return mb_substr($v, 0, $max);
}

$name    = clean_line($_POST['name'] ?? '', 80);
$phone   = clean_line($_POST['phone'] ?? '', 20);
$email   = clean_line($_POST['email'] ?? '', 100);
$plan    = clean_line($_POST['plan'] ?? 'Free Trial', 30);
$message = mb_substr(trim(strip_tags((string)($_POST['message'] ?? ''))), 0, 1000);

if ($name === '' || $phone === '') {
    respond(false, 'Name and phone are required', 422);
}
if (!preg_match('/^[0-9+\-\s()]{7,20}$/', $phone)) {
    respond(false, 'Invalid phone number', 422);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Invalid email', 422);
}

$allowed_plans = ['Free Trial', 'Basic', 'Standard', 'Premium'];
if (!in_array($plan, $allowed_plans, true)) {
    $plan = 'Free Trial';
}

$subject = "New gym request: $plan - $name";
$body  = "New request from the website\n\n";
$body .= "Name:    $name\n";
$body .= "Phone:   $phone\n";
$body .= "Email:   " . ($email ?: '-') . "\n";
$body .= "Plan:    $plan\n";
$body .= "Message:\n" . ($message ?: '-') . "\n\n";
$body .= "Sent: " . date('Y-m-d H:i') . "\n";

$headers  = "From: PowerHouse Website <$FROM>\r\n";
if ($email !== '') {
    $headers .= "Reply-To: $email\r\n";
}
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

if (@mail($TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers)) {
    respond(true);
}
respond(false, 'Mail server error', 500);
