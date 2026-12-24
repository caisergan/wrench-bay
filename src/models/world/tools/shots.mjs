// Local helper for snap.js: POST /name.jpg writes a screenshot to the output folder, GET /snap.js serves the snippet.
//   node src/models/world/tools/shots.mjs [folder, default /tmp/world-shots]     port 5215, this machine only
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)), out = process.argv[2] ?? '/tmp/world-shots';
fs.mkdirSync(out, { recursive: true });
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*'); r.setHeader('Cache-Control', 'no-store');
  if (q.method === 'OPTIONS') return r.end();
  const name = path.basename(new URL(q.url, 'http://x').pathname);
  if (q.method === 'POST') { const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { fs.writeFileSync(path.join(out, name), Buffer.concat(b)); r.end('ok'); }); return; }
  const f = path.join(dir, name); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); fs.createReadStream(f).pipe(r);
}).listen(5215, '127.0.0.1');
