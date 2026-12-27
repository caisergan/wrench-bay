// The ferry in the page (one silent tab, ?autoplay&save=<slot>&view=mobile, 430 x 932; the slot: preset late):
//   const f = await import('/tools/gameplay-check/browser/page-ferry.mjs'); window.ps = await f.stage(5317)      the clock in our hands (page-strip.mjs)
//   await f.cost()        draw calls and milliseconds a frame on the square: without a ship, coming in, boarding, going out; the longest frame and when
//   await f.turn(ps, 'turn', { from: 'in', every: 3, n: 12 })      a sheet of the whole picture
const T = () => (window.__realTime?.now || performance.now.bind(performance))();
export async function stage(port = 5317) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); window.ps = ps; return ps; }
const F = () => window.__game.world.ferry;
async function probe(ps, name, sec, until = () => false) {
  const I = window.__game.engine.renderer.info.render; let calls = 0, sum = 0, top = 0, at = 0, n = 0;
  for (let i = 0; i < sec * 30 && !until(); i++) { const a = T(); ps.frame(1 / 30, true); const d = T() - a; sum += d; if (d > top) { top = d; at = i / 30; } calls = Math.max(calls, I.calls); n++; if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); }
  return `${name}: ${calls} calls, ${(sum / n).toFixed(2)} ms, longest ${top.toFixed(1)} at ${at.toFixed(1)}`;
}
export async function cost(ps = window.ps, x = 55.5, z = 20.2) {
  const out = []; window.__game.teleport(x, z); window.__game.ferry('away'); await ps.run(4); out.push(await probe(ps, 'no ship', 3)); await ps.runTo(() => F().phase === 'in', 90); out.push(await probe(ps, 'in', 34, () => F().phase !== 'in')); await ps.runTo(() => F().step === 'on', 60); out.push(await probe(ps, 'boarding', 14)); await ps.runTo(() => F().step === 'shut', 120); out.push(await probe(ps, 'shut and out', 18)); return out.join(' | ');
}
export async function turn(ps, name, { from = null, every = 3, n = 12, cols = 6, x = 55.5, z = 20.2 } = {}) { if (from) { window.__game.teleport(x, z); window.__game.ferry('away'); await ps.run(60); await ps.runTo(() => F().phase === from || F().step === from, 160); } const c = window.__game.engine.camTarget; return ps.strip(name, { every, n, cols, k: 1, cell: 330, tall: 1.55, at: () => ({ x: c.x, z: c.z + 2 }), lift: 0 }); }
