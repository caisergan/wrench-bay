#!/usr/bin/env node
// Copies the lab page into the untouched old checkout, so ?ab=1 can show the old models there (port 5209).
// Only src/models/lab.html, lab.js and lab/ are written; they stay uncommitted.  node tools/asset-check/sync-baseline.mjs
import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BASELINE_ROOT, REPO } from './lib/load.mjs';

const to = join(BASELINE_ROOT, 'src/models');
if (!existsSync(join(to, 'cars.js'))) { console.error(`no old checkout at ${BASELINE_ROOT} (set WB_BASELINE)`); process.exit(1); }
for (const f of ['lab.html', 'lab.js', 'lab']) cpSync(join(REPO, 'src/models', f), join(to, f), { recursive: true });
console.log(`lab copied to ${to}`);
