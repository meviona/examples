# Verify Meviona webhook signatures: Python

Guide: [Verify Meviona webhook signatures](https://meviona.com/docs/verify-webhook-signatures)

[`verify_meviona.py`](verify_meviona.py) is the check, [`server.py`](server.py) a receiver on `http.server`, [`test_verify_meviona.py`](test_verify_meviona.py) the tests. Standard library only, Python 3.9 or later. In Django, pass `request.body` and `request.headers` to the same function.

```sh
MEVIONA_WEBHOOK_SECRET=... python3 server.py   # listens on :3000
python3 -m unittest
```

The receiver answers `401` for a bad signature or a timestamp more than five minutes off, and `204` once the delivery is accepted. See [the parent README](../README.md) for the headers and a signed `curl` to try it.
