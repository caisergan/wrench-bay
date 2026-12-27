// Puts the watchdog into a script that is no job of run.mjs (the long games of tools/balance/play.mjs): node --import .../watch-preload.mjs, faults go to WATCH_OUT.
import { writeFileSync } from 'node:fs';
import { createWatch } from './watch.mjs';
globalThis.__watch = createWatch();
process.on('exit', () => { if (process.env.WATCH_OUT) writeFileSync(process.env.WATCH_OUT, JSON.stringify(globalThis.__watch.faults)); });
