"""A standard-library receiver: python server.py, then point a Meviona webhook at
https://your-site.example/webhooks/meviona (through a tunnel or proxy)."""
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

from verify_meviona import verify_meviona_webhook

SECRET = os.environ["MEVIONA_WEBHOOK_SECRET"]
MAX_BODY_BYTES = 1024 * 1024
# shortcut: in-memory, lost on restart and not shared between processes; use a database or Redis in production.
HANDLED = set()


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/webhooks/meviona":
            return self._answer(404)
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_BODY_BYTES:
            return self._answer(413)
        # Verify the raw bytes: re-serialising parsed JSON changes them.
        body = self.rfile.read(length)
        ok = verify_meviona_webhook(
            SECRET,
            self.headers.get("X-Meviona-Timestamp", ""),
            self.headers.get("X-Meviona-Signature", ""),
            body,
        )
        if not ok:
            return self._answer(401, b"invalid signature")
        # Deliveries are at least once; every retry carries the same id.
        delivery_id = self.headers.get("X-Meviona-Delivery")
        if delivery_id not in HANDLED:
            HANDLED.add(delivery_id)
            event = json.loads(body)
            print("received", self.headers.get("X-Meviona-Event"), event.get("data"))
        # Answer within 10 seconds; do slow work after responding.
        self._answer(204)

    def _answer(self, status, body=b""):
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    HTTPServer(("", int(os.environ.get("PORT", "3000"))), Handler).serve_forever()
