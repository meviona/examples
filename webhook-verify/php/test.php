<?php
// Run with: php test.php

declare(strict_types=1);

require __DIR__ . '/verify.php';

$v = json_decode(file_get_contents(__DIR__ . '/../test-vector.json'), true);
$ts = (int) $v['timestamp'];

$cases = [
    'accepts the known vector' => [true, $v['secret'], $v['timestamp'], $v['signature'], $v['body'], $v['now']],
    'rejects a changed body' => [false, $v['secret'], $v['timestamp'], $v['signature'], str_replace('Canvas', 'Linen', $v['body']), $v['now']],
    'rejects the wrong secret' => [false, 'other-secret', $v['timestamp'], $v['signature'], $v['body'], $v['now']],
    'rejects a changed timestamp' => [false, $v['secret'], '1797672601', $v['signature'], $v['body'], $v['now']],
    'rejects a delivery too old' => [false, $v['secret'], $v['timestamp'], $v['signature'], $v['body'], $ts + 301],
    'rejects a delivery from the future' => [false, $v['secret'], $v['timestamp'], $v['signature'], $v['body'], $ts - 301],
    'rejects an empty timestamp' => [false, $v['secret'], '', $v['signature'], $v['body'], $v['now']],
    'rejects a malformed timestamp' => [false, $v['secret'], 'abc', $v['signature'], $v['body'], $v['now']],
    'rejects a signature without its prefix' => [false, $v['secret'], $v['timestamp'], substr($v['signature'], 7), $v['body'], $v['now']],
];

$failed = 0;
foreach ($cases as $name => [$want, $secret, $timestamp, $signature, $body, $now]) {
    $got = verify_meviona_webhook($secret, $timestamp, $signature, $body, $now);
    echo ($got === $want ? 'ok' : 'FAIL') . " - $name\n";
    $failed += (int) ($got !== $want);
}
exit($failed === 0 ? 0 : 1);
