import json
import pathlib
import unittest

from verify_meviona import verify_meviona_webhook

V = json.loads((pathlib.Path(__file__).parent.parent / "test-vector.json").read_text())
BODY = V["body"].encode()


class VerifyMevionaWebhookTest(unittest.TestCase):
    def check(self, secret=V["secret"], timestamp=V["timestamp"], signature=V["signature"], body=BODY, now=V["now"]):
        return verify_meviona_webhook(secret, timestamp, signature, body, now=now)

    def test_accepts_known_vector(self):
        self.assertTrue(self.check())

    def test_rejects_changed_body(self):
        self.assertFalse(self.check(body=BODY.replace(b"Canvas", b"Linen")))

    def test_rejects_wrong_secret(self):
        self.assertFalse(self.check(secret="other-secret"))

    def test_rejects_changed_timestamp(self):
        self.assertFalse(self.check(timestamp="1797672601"))

    def test_rejects_outside_replay_window(self):
        self.assertFalse(self.check(now=int(V["timestamp"]) + 301))
        self.assertFalse(self.check(now=int(V["timestamp"]) - 301))

    def test_rejects_missing_or_malformed_headers(self):
        self.assertFalse(self.check(timestamp=""))
        self.assertFalse(self.check(timestamp="abc"))
        self.assertFalse(self.check(signature=""))
        self.assertFalse(self.check(signature=V["signature"][7:]))


if __name__ == "__main__":
    unittest.main()
