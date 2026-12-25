import hashlib
import hmac
import time
from typing import Optional

TOLERANCE_SECONDS = 300


def verify_meviona_webhook(
    secret: str, timestamp: str, signature: str, body: bytes, now: Optional[float] = None
) -> bool:
    """Check a Meviona webhook delivery.

    X-Meviona-Signature is "sha256=" + hex HMAC-SHA256 of b"<timestamp>.<raw body>",
    keyed with the signing secret. X-Meviona-Timestamp is Unix seconds.
    """
    if not secret or not timestamp or not timestamp.isdigit():
        return False
    if abs((time.time() if now is None else now) - int(timestamp)) > TOLERANCE_SECONDS:
        return False
    signed = timestamp.encode() + b"." + body
    expected = "sha256=" + hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected.encode(), (signature or "").encode())
