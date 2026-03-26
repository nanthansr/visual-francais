#!/usr/bin/env python3
"""
VisualFrançais — local server
Serves static files and proxies /api/messages → Gemini 2.0 Flash.
No external packages needed; pure Python 3 stdlib.

Usage:
    export GEMINI_API_KEY=your_key_here
    python server.py
Then open: http://localhost:8080
"""

import http.server
import urllib.request
import urllib.error
import json
import os

PORT = 8080

GEMINI_URL = (
    'https://generativelanguage.googleapis.com/v1beta/models/'
    'gemini-2.0-flash:generateContent?key={key}'
)


def _anthropic_to_gemini(body_bytes):
    """Translate Anthropic-format request body → Gemini request body."""
    data = json.loads(body_bytes)

    system_text = data.get('system', '')
    messages    = data.get('messages', [])
    max_tokens  = data.get('max_tokens', 3500)

    # Build Gemini contents array (user turns only — no assistant prefill in Gemini)
    contents = []
    for msg in messages:
        if msg.get('role') == 'user':
            contents.append({'role': 'user', 'parts': [{'text': msg['content']}]})

    gemini_body = {
        'systemInstruction': {'parts': [{'text': system_text}]},
        'contents':          contents,
        'generationConfig':  {'maxOutputTokens': max_tokens},
    }
    return json.dumps(gemini_body).encode()


def _gemini_to_anthropic(gemini_bytes):
    """Translate Gemini response → Anthropic-format response."""
    data = json.loads(gemini_bytes)
    text = (
        data.get('candidates', [{}])[0]
            .get('content', {})
            .get('parts', [{}])[0]
            .get('text', '')
    )
    anthropic_resp = {
        'stop_reason': 'end_turn',
        'content':     [{'type': 'text', 'text': text}],
    }
    return json.dumps(anthropic_resp).encode()


class VFHandler(http.server.SimpleHTTPRequestHandler):

    # ── CORS preflight ───────────────────────────────────────────────────────
    def do_OPTIONS(self):
        self.send_response(200)
        self._add_cors_headers()
        self.end_headers()

    # ── POST: only /api/messages is accepted ─────────────────────────────────
    def do_POST(self):
        if self.path == '/api/messages':
            self._proxy_gemini()
        else:
            self.send_error(404)

    # ── Proxy logic ──────────────────────────────────────────────────────────
    def _proxy_gemini(self):
        api_key = os.environ.get('GEMINI_API_KEY', '')
        if not api_key:
            self.send_response(500)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(
                {'error': {'message': 'GEMINI_API_KEY not set on server'}}
            ).encode())
            return

        length     = int(self.headers.get('Content-Length', 0))
        body_bytes = self.rfile.read(length)

        try:
            gemini_body = _anthropic_to_gemini(body_bytes)
        except Exception as exc:
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': {'message': str(exc)}}).encode())
            return

        req = urllib.request.Request(
            GEMINI_URL.format(key=api_key),
            data=gemini_body,
            headers={'Content-Type': 'application/json'},
            method='POST',
        )

        try:
            with urllib.request.urlopen(req) as resp:
                payload = _gemini_to_anthropic(resp.read())
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self._add_cors_headers()
                self.end_headers()
                self.wfile.write(payload)

        except urllib.error.HTTPError as exc:
            err_body = exc.read()
            try:
                err_data = json.loads(err_body)
                msg = err_data.get('error', {}).get('message', 'Gemini API error')
            except Exception:
                msg = 'Gemini API error'
            self.send_response(exc.code)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': {'message': msg}}).encode())

        except Exception as exc:
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self._add_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({'error': {'message': str(exc)}}).encode())

    # ── Helpers ──────────────────────────────────────────────────────────────
    def _add_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin',  '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def log_message(self, fmt, *args):
        pass


# ── Entry point ──────────────────────────────────────────────────────────────
if __name__ == '__main__':
    api_key = os.environ.get('GEMINI_API_KEY', '')
    if not api_key:
        print('⚠  GEMINI_API_KEY not set. Export it before starting:')
        print('   export GEMINI_API_KEY=your_key_here')
    server = http.server.HTTPServer(('', PORT), VFHandler)
    print(f'VisualFrançais → http://localhost:{PORT}')
    print('Appuyez sur Ctrl+C pour arrêter le serveur.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nServeur arrêté.')
