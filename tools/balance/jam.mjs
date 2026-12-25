// Does the street get stuck while the player is at a side business? Cars and the truck that have not moved for a minute, over ten minutes with a real save.
//   node tools/balance/jam.mjs save=tools/balance/saves/fame17.json [at=gas|quickfit|garage] [min=10] [seed=1] [spot=h5: this rescue call comes first]
import { readFileSync } from 'node:fs';
import { bootGame } from '../gameplay-check/lib/world.mjs';
import { fakeClock, seeded } from './lib/ledger.mjs';
const A = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), at = { gas: [-52.6, 6.6], quickfit: [52.6, 7.4], garage: [0, 2.4] }[A.at || 'gas'], clock = fakeClock(); seeded(A.seed || 1);
const G = await bootGame(JSON.parse(readFileSync(A.save, 'utf8')), { env: true }), still = new Map(), DT = 1 / 20; let t = 0, repaired = 0, worst = null, stuckFor = 0; G.events.on('car:repaired', () => { repaired++; });
G.ctx.player.teleport(...at); if (A.spot) { G.step(8, DT); G.game.rescue?.(A.spot); }
G.step((A.min || 10) * 60, DT, (dt) => {
  t += dt; clock.t += dt; const T = G.ctx.vehicles.get('tow'), list = [...(G.ctx.traffic?.cars || []).map((c) => ['visitor', c]), ...G.ctx.facilities.garage.cars.list.filter((c) => c.mode === 'arriving').map((c) => ['garage customer', c]), ...(T && T.mode === 'auto' ? [['tow truck', T]] : [])]; const now = [];
  for (const [k, c] of list) { const q = still.get(c), x = c.pos.x, z = c.pos.z; if (!q || Math.hypot(q.x - x, q.z - z) > 0.4) still.set(c, { x, z, t }); else if (t - q.t > 60) now.push(`${k} ${x.toFixed(1)}, ${z.toFixed(1)}`); }
  if (now.length > 1) { stuckFor += dt; if (!worst || now.length > worst.length) worst = now; } return false;
});
console.log(`seed ${A.seed || 1}: ${(stuckFor / 60).toFixed(1)} of ${A.min || 10} minutes with two or more standing for over a minute; garage finished ${repaired} cars; call ${G.ctx.rescue?.calls.map((c) => `${c.spot.id} ${c.state}`)}${worst ? '\n   ' + worst.join(' | ') : ''}`);
process.exit(0);
