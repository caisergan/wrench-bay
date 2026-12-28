// Takes files from a test page and gives them back (GET): node tools/sound/receive.mjs <dir>  then in the page fetch('http://127.0.0.1:52130/<name>', { method: 'POST', body })
import { createServer } from 'node:http';
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { basename } from 'node:path';
const dir = process.argv[2]; mkdirSync(dir, { recursive: true });
createServer((q, r) => {
  r.setHeader('access-control-allow-origin', '*'); r.setHeader('access-control-allow-headers', '*');
  const f = `${dir}/${basename(decodeURIComponent(q.url))}`;
  if (q.method !== 'POST') return existsSync(f) && statSync(f).isFile() ? createReadStream(f).pipe(r) : r.end('ok');
  q.pipe(createWriteStream(f)).on('finish', () => r.end('saved'));
}).listen(52130, '127.0.0.1');
