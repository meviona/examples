# Verify Meviona webhook signatures

Guide: [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures)

Every delivery is a `POST` with a JSON body and these headers:

| Header | Value |
| --- | --- |
| `X-Meviona-Event` | The event type, such as `order_paid` |
| `X-Meviona-Delivery` | The delivery id; every retry carries the same id |
| `X-Meviona-Timestamp` | When this attempt was signed, in Unix seconds |
| `X-Meviona-Signature` | `sha256=` + hex HMAC-SHA256 of `<timestamp>.<raw body>`, keyed with the signing secret |

Each example:

1. reads the body as raw bytes (re-serialising parsed JSON changes the bytes),
2. refuses a timestamp more than 300 seconds from the server's clock,
3. compares signatures in constant time,
4. parses the JSON only after the check passes,
5. skips a delivery id it has already handled (deliveries are at least once),
6. answers `2xx` quickly: no answer within 10 seconds counts as a failure and is retried.

| Folder | Run | Test |
| --- | --- | --- |
| [`node`](node) | `MEVIONA_WEBHOOK_SECRET=... node server.mjs` | `node --test` |
| [`python`](python) | `MEVIONA_WEBHOOK_SECRET=... python3 server.py` | `python3 -m unittest` |
| [`php`](php) | `MEVIONA_WEBHOOK_SECRET=... php -S localhost:3000 index.php` | `php test.php` |

Each receiver listens on `/webhooks/meviona`. In the admin, create a webhook under **Webhooks → Webhooks** with a public HTTPS target such as `https://your-site.example/webhooks/meviona`; the signing secret is shown once, right after you save. Private and local addresses are refused as targets, so expose a local receiver through a tunnel while you develop.

[`test-vector.json`](test-vector.json) holds a known delivery signed with the secret `test-secret`. All three test suites check it.

## Send a signed request yourself

```sh
BODY='{"event_type":"order_paid","data":{}}'
TS=$(date +%s)
SIG="sha256=$(printf '%s.%s' "$TS" "$BODY" | openssl dgst -sha256 -hmac "$MEVIONA_WEBHOOK_SECRET" -hex | awk '{print $NF}')"
curl -i -X POST http://localhost:3000/webhooks/meviona \
  -H "X-Meviona-Event: order_paid" -H "X-Meviona-Delivery: test-1" \
  -H "X-Meviona-Timestamp: $TS" -H "X-Meviona-Signature: $SIG" \
  --data-binary "$BODY"
```
