<?php
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $code = ''): void {
    http_response_code($status);
    echo json_encode($status === 200 ? ['ok' => true] : ['ok' => false, 'code' => $code]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(405, 'method_not_allowed');
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 16384) respond(413, 'request_too_large');
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) respond(415, 'invalid_content_type');

// This directory must be a sibling of public_html, never inside it.
$private = dirname(__DIR__, 2) . '/private';
$configFile = $private . '/click-mail-config.php';
if (!is_file($configFile)) respond(503, 'mail_unavailable');
$config = require $configFile;
if (!is_array($config)) respond(503, 'mail_unavailable');
$expectedOrigin = rtrim((string)($config['site_origin'] ?? ''), '/');
if ($expectedOrigin === '') respond(503, 'mail_unavailable');
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $expectedOrigin || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') respond(403, 'invalid_origin');

$stream = fopen('php://input', 'rb');
if ($stream === false) respond(400, 'invalid_request');
$raw = stream_get_contents($stream, 16385);
fclose($stream);
if ($raw === false || strlen($raw) > 16384) respond(413, 'request_too_large');
$data = json_decode($raw, true);
if (!is_array($data) || substr(ltrim($raw), 0, 1) !== '{') respond(400, 'invalid_request');
if (!empty($data['website'])) respond(200);

function value(array $data, string $key): string {
    return isset($data[$key]) && is_string($data[$key]) ? trim($data[$key]) : '';
}
function length(string $value): int {
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

$name = value($data, 'name');
$email = value($data, 'email');
$phone = value($data, 'phone');
$message = value($data, 'message');
if (length($name) < 2 || length($name) > 120 || preg_match('/[\r\n\x00]/', $name)
    || strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || strlen($phone) < 7 || strlen($phone) > 30 || !preg_match('/^\+?[0-9\s().-]+$/D', $phone)
    || length($message) < 5 || length($message) > 5000 || strpos($message, "\0") !== false) respond(400, 'invalid_fields');

$to = (string)($config['to_email'] ?? '');
$from = (string)($config['from_email'] ?? '');
$host = (string)($config['smtp_host'] ?? '');
$user = (string)($config['smtp_user'] ?? '');
$password = (string)($config['smtp_password'] ?? '');
$port = (int)($config['smtp_port'] ?? 465);
if (!filter_var($to, FILTER_VALIDATE_EMAIL) || !filter_var($from, FILTER_VALIDATE_EMAIL)
    || $host === '' || $user === '' || $password === '' || !in_array($port, [465, 587], true)) respond(503, 'mail_unavailable');

// A locked private file enforces a limit shared by PHP workers on this host.
$rateDir = $private . '/click-contact-rate';
if (!is_dir($rateDir) && !@mkdir($rateDir, 0700, true) && !is_dir($rateDir)) respond(503, 'mail_unavailable');
$key = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rateFile = $rateDir . '/' . $key . '.json';
$rateHandle = @fopen($rateFile, 'c+');
if ($rateHandle === false || !flock($rateHandle, LOCK_EX)) respond(503, 'mail_unavailable');
$bucket = json_decode(stream_get_contents($rateHandle) ?: '{}', true);
$now = time();
if (!is_array($bucket) || $now - (int)($bucket['start'] ?? 0) >= 900) $bucket = ['start' => $now, 'count' => 0];
if ((int)($bucket['count'] ?? 0) >= 5) {
    flock($rateHandle, LOCK_UN); fclose($rateHandle); respond(429, 'rate_limited');
}
$bucket['count'] = (int)($bucket['count'] ?? 0) + 1;
rewind($rateHandle); ftruncate($rateHandle, 0); fwrite($rateHandle, json_encode($bucket)); fflush($rateHandle);
flock($rateHandle, LOCK_UN); fclose($rateHandle);

$vendor = $private . '/PHPMailer/src';
foreach (['Exception.php', 'PHPMailer.php', 'SMTP.php'] as $file) {
    if (!is_file($vendor . '/' . $file)) respond(503, 'mail_unavailable');
    require_once $vendor . '/' . $file;
}

try {
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $host;
    $mail->SMTPAuth = true;
    $mail->Username = $user;
    $mail->Password = $password;
    $mail->Port = $port;
    $mail->SMTPSecure = $port === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
    $mail->SMTPOptions = ['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'allow_self_signed' => false]];
    $mail->Timeout = 20;
    $mail->SMTPDebug = 0;
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($from, 'Click Business Solutions');
    $mail->addAddress($to);
    $mail->addReplyTo($email, $name);
    $mail->Subject = 'Click website — new contact request';
    $mail->isHTML(false);
    $mail->Body = "New message from the Click Business Solutions website\n\nName: {$name}\nWhatsApp: {$phone}\nEmail: {$email}\n\nMessage:\n{$message}";
    if (!$mail->send()) respond(502, 'delivery_failed');
    respond(200);
} catch (Throwable $error) {
    // Provider errors may contain private addresses or credentials; never echo them.
    respond(502, 'delivery_failed');
}
