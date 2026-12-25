// Does the picture stay the same? The same moment drawn with the savings off and on (perf.savings), at many moments: all over the town, with the driving
// zoom too, in the phone's window or the wide browser view (--wide). node tools/perf/same.mjs [--wide] [--moments 60] [--limit 400]
// Prints the worst ones and fails when more than `limit` pixels differ clearly anywhere. --shot file.png keeps a picture of the worst place, both ways.
import { NEW, arg, open } from './lib.mjs';
const N = +arg('moments', 60), limit = +arg('limit', 400), p = await open(NEW, { query: arg('wide') ? '&view=browser' : '', setup: null, wide: !!arg('wide') }), out = [];
const SPOTS = [[0, 2], [17, -2], [19, 5], [-33, -1], [-12, 2], [0, -26], [-36, -30], [34, -30], [36, 0], [2, 18], [-22, -20], [-58, 5], [58, 5], [-45, 13], [45, 13], [20, -21], [54, -28], [-54, -28], [-8, 13], [44, -22]];
await p.run('__perf.run(1500)');
for (let i = 0; i < N; i++) {
  const [x, z] = SPOTS[(i * 7) % SPOTS.length], wideOut = i >= N * 0.75;      // the last quarter with the camera pulled back and ahead, as behind the wheel
  await p.run(`(__game.engine.setCameraZoom(${wideOut ? 1.15 : 1}), __game.engine.setCameraLead(${wideOut ? (i % 3 - 1) * 4 : 0}, 0), __perf.go(${x} + Math.sin(${i}) * 3, ${z} + Math.cos(${i} * 1.7) * 2, 0.4 + ${i % 4} * 0.7), 0)`);
  out.push({ i, at: `${x}, ${z}${wideOut ? ', zoomed out' : ''}`, ...(await p.run('__perf.same()')) });
}
out.sort((a, b) => b.big - a.big); const bad = out.filter((q) => q.big > limit), sum = (k) => out.reduce((s, q) => s + q[k], 0);
for (const q of out.slice(0, 6)) console.log(`  ${String(q.big).padStart(6)} clearly, ${String(q.n).padStart(6)} at all, moment ${q.i} at ${q.at}${q.box ? ' in ' + q.box : ''}   calls ${q.off} -> ${q.on}`);
console.log(`${out.length} moments (a quarter zoomed out as behind the wheel): calls ${Math.round(sum('off') / out.length)} -> ${Math.round(sum('on') / out.length)}, ${bad.length ? bad.length + ' of them DIFFER' : 'all the same'}`, p.errors.length ? p.errors : '', await p.run('__perf.errors'));
await p.close(); process.exit(bad.length ? 1 : 0);
