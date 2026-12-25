<?php

declare(strict_types=1);

const MEVIONA_TOLERANCE_SECONDS = 300;

/**
 * Check a Meviona webhook delivery.
 * X-Meviona-Signature is "sha256=" + hex HMAC-SHA256 of "<timestamp>.<raw body>",
 * keyed with the signing secret. X-Meviona-Timestamp is Unix seconds.
 */
function verify_meviona_webhook(string $secret, string $timestamp, string $signature, string $body, ?int $now = null): bool
{
    if ($secret === '' || !ctype_digit($timestamp)) {
        return false;
    }
    if (abs(($now ?? time()) - (int) $timestamp) > MEVIONA_TOLERANCE_SECONDS) {
        return false;
    }
    $expected = 'sha256=' . hash_hmac('sha256', $timestamp . '.' . $body, $secret);
    return hash_equals($expected, $signature);
}
