#!/usr/bin/env python3
"""
VisualFrançais — local server
Serves index.html and proxies /api/messages → api.anthropic.com
No external packages needed; pure Python 3 stdlib.

Usage:
    python server.py
Then open: http://localhost:8080
"""

import http.server
import urllib.request
import urllib.error
import json

PORT = 8080


class VFHandler(http.server.SimpleHTTPRequestHandler):

    # ── CORS preflight ───────────────────────────────────────────────────────
    def do_OPTIONS(self):
        self.send_response(200)
        self._add_cors_headers()
        self.end_headers()

    # ── POST: only /api/messages is accepted ─────────────────────────────────
    def do_POST(self):
        if self.path == '/api/messages':
            self._proxy_anthropic()
        else:
            self.send_error(404)

    # ── Proxy logic ──────────────────────────────────────────────────────────
    def _proxy_anthropic(self):
        length = int(self.headers.get('Content-Length', 0))
        body   = self.rfile.read(length)

        # Pass the API key and version headers through unchanged
        api_key = self.headers.get('x-api-key', '')
        version = self.headers.get('anthropic-version', '2023-06-01')

        req = urllib.request.Request(
            'https://api.anthropic.com/v1/messages',
            data=body,
            headers={
                'Content-Type':      'application/json',
                'x-api-key':         api_key,
                'anthropic-version': version,
            },
            method='POST',
        )

        try:
            with urllib.request.urlopen(req) as resp:
                payload = resp.read()
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self._add_cors_headers()
                self.end_headers()
                self.wfile.write(payload)

        except urllib.error.HTTPError as exc:
            payload = exc.read()
            self.send_response(exc.code)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(payload)

        except Exception as exc:
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(exc)}).encode())

    # ── Helpers ──────────────────────────────────────────────────────────────
    def _add_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin',  '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers',
                         'Content-Type, x-api-key, anthropic-version')

    def log_message(self, fmt, *args):
        # Suppress noisy request logs; keep it silent
        pass


# ── Entry point ──────────────────────────────────────────────────────────────
if __name__ == '__main__':
    server = http.server.HTTPServer(('', PORT), VFHandler)
    print(f'VisualFrançais → http://localhost:{PORT}')
    print('Appuyez sur Ctrl+C pour arrêter le serveur.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nServeur arrêté.')
