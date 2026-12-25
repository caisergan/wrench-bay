"""Takes the files a page sends (film.js, sheets) and stops: python3 receive.py <folder> [how many = 1]. Port 5291, only this machine, names without a path."""
import http.server, os, re, sys
class H(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        name = os.path.basename(self.path); ok = re.fullmatch(r'[a-z0-9-]+\.(h264|jpg)', name); data = self.rfile.read(min(int(self.headers['Content-Length']), 40_000_000))
        if ok: open(os.path.join(sys.argv[1], name), 'wb').write(data)
        self.send_response(204 if ok else 400); self.end_headers()
    def log_message(self, *a): pass
s = http.server.HTTPServer(('127.0.0.1', 5291), H); s.timeout = 240
for _ in range(int(sys.argv[2]) if len(sys.argv) > 2 else 1): s.handle_request()
