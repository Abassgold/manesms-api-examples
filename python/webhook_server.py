"""Minimal Mane SMS webhook receiver (standard library only).

Usage: MANESMS_WEBHOOK_SECRET=... python webhook_server.py  (listens on :8080; put it behind HTTPS)
"""
import hashlib
import hmac
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer

SECRET = os.environ["MANESMS_WEBHOOK_SECRET"].encode()


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("content-length", 0)))
        expected = hmac.new(SECRET, body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, self.headers.get("x-signature", "")):
            self.send_response(401)
            self.end_headers()
            return
        event = json.loads(body)
        if event.get("event") == "sms_received":
            print(f"Activation {event['activationId']}: code {event['code']}", flush=True)
        self.send_response(200)  # any 2xx = delivered; anything else is retried
        self.end_headers()


if __name__ == "__main__":
    HTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
