# Verify Meviona webhook signatures: Node.js

Guide: [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures)

[`verify.mjs`](verify.mjs) is the check, [`server.mjs`](server.mjs) a receiver on `node:http`, [`verify.test.mjs`](verify.test.mjs) the tests. Requires Node.js 18 or later; no dependencies.

```sh
MEVIONA_WEBHOOK_SECRET=... node server.mjs   # listens on :3000
node --test
```

The receiver answers `401` for a bad signature or a timestamp more than five minutes off, and `204` once the delivery is accepted. See [the parent README](../README.md) for the headers and a signed `curl` to try it.
