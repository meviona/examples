# Verify Meviona webhook signatures: PHP

Guide: [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures)

[`verify.php`](verify.php) is the check (`hash_hmac` + `hash_equals`), [`index.php`](index.php) a receiver, [`test.php`](test.php) the tests. PHP 8.0 or later, no dependencies.

```sh
MEVIONA_WEBHOOK_SECRET=... php -S localhost:3000 index.php
php test.php
```

The receiver answers `401` for a bad signature or a timestamp more than five minutes off, and `204` once the delivery is accepted. See [the parent README](../README.md) for the headers and a signed `curl` to try it.
