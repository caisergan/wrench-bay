// Takes the pictures of page-strip.mjs: node tools/gameplay-check/browser/shots.mjs [folder] [port]. Files land in /tmp/wb-assets/g2.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2] || '/tmp/wb-assets/g2', port = +(process.argv[3] || 5317);
fs.mkdirSync(dir, { recursive: true });
http.createServer((q, s) => {
  s.setHeader('Access-Control-Allow-Origin', '*'); s.setHeader('Access-Control-Allow-Headers', '*');
  if (q.method !== 'POST') return s.end('ok');
  const name = path.basename(decodeURIComponent(q.url)), parts = [];
  q.on('data', (d) => parts.push(d)); q.on('end', () => { fs.writeFileSync(path.join(dir, name), Buffer.concat(parts)); s.end('ok'); });
}).listen(port, '127.0.0.1');
