// Bakes the menu pictures: node src/ui/pics/bake.mjs [dev server, default http://127.0.0.1:5173] [ids, comma separated]
// Prints a link; open it in any browser. The page renders shots.js and posts the pictures here, `cwebp` (brew install webp)
// packs them into src/ui/pics/<id>.webp, and the script ends.
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, statSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.argv[2] || 'http://127.0.0.1:5173', only = process.argv[3];
const tmp = mkdtempSync(path.join(tmpdir(), 'pics-'));
let total = 0;
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', '*');
  const name = path.basename(new URL(req.url, 'http://x').pathname);
  if (req.method !== 'POST') return res.end();
  const parts = [];
  req.on('data', (d) => parts.push(d));
  req.on('end', () => {
    res.end('ok');
    if (name === 'done') {
      console.log(`${(total / 1024).toFixed(0)} KB in all`);
      rmSync(tmp, { recursive: true }); server.close(); server.closeAllConnections?.();
      return;
    }
    if (!/^[\w-]+\.png$/.test(name)) return;
    const png = path.join(tmp, name), webp = path.join(here, name.replace('.png', '.webp'));
    writeFileSync(png, Buffer.concat(parts));
    execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '92', '-m', '6', png, '-o', webp]);
    const kb = statSync(webp).size; total += kb;
    console.log(`${path.basename(webp)}  ${(kb / 1024).toFixed(1)} KB`);
  });
});
server.listen(0, '127.0.0.1', () => {
  const u = new URL('/src/ui/pics/studio.html', base);
  u.searchParams.set('to', server.address().port);
  if (only) u.searchParams.set('only', only);
  console.log('Open ' + u.href);
});
