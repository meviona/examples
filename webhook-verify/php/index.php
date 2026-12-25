<?php
// A plain PHP receiver: php -S localhost:3000 index.php, then point a Meviona
// webhook at https://your-site.example/webhooks/meviona (through a tunnel or proxy).

declare(strict_types=1);

require __DIR__ . '/verify.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) !== '/webhooks/meviona') {
    http_response_code(404);
    exit;
}

$secret = getenv('MEVIONA_WEBHOOK_SECRET') ?: '';
// Verify the raw bytes: re-serialising parsed JSON changes them.
$body = file_get_contents('php://input');
$ok = verify_meviona_webhook(
    $secret,
    $_SERVER['HTTP_X_MEVIONA_TIMESTAMP'] ?? '',
    $_SERVER['HTTP_X_MEVIONA_SIGNATURE'] ?? '',
    $body,
);
if (!$ok) {
    http_response_code(401);
    echo 'invalid signature';
    exit;
}

// Deliveries are at least once: remember $_SERVER['HTTP_X_MEVIONA_DELIVERY'] in your
// database and skip an id you have already handled.
$event = json_decode($body, true);
error_log('received ' . ($_SERVER['HTTP_X_MEVIONA_EVENT'] ?? '') . ' ' . json_encode($event['data'] ?? null));

// Answer within 10 seconds; do slow work after responding.
http_response_code(204);
