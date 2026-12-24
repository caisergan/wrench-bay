// Update time of 40 people, old against new checkout in one process, round by round, so other load on the machine hits both
// alike. About 15 s: node docs/asset-remake/tools/people-test/cost.mjs [old checkout = ../asset-remake]
import { resolve } from 'node:path';
import { loadModels, REPO } from '../../../../tools/asset-check/lib/load.mjs';
const roots = [resolve(process.argv[2] || resolve(REPO, '../asset-remake')), REPO], N = 40, ROUNDS = 60;
const cases = {
  idle: () => 0, walking: () => 1, working: (p) => { p.setWorking(true); return 0; },
  carrying: (p) => { p.setCarrying(true); return 1; }, sitting: (p) => { p.setSitting(true); return 0; },
};
const sets = [];
for (const root of roots) {
  const { H } = await loadModels(root), o = {};
  for (const [name, set] of Object.entries(cases)) { const people = Array.from({ length: N }, (_, i) => H.createCharacter(H.pedestrianLook(i))); o[name] = { people, speed: people.map(set), t: [] }; }
  sets.push(o);
}
const run = ({ people, speed }, n) => { for (let f = 0; f < n; f++) for (let i = 0; i < N; i++) people[i].update(1 / 60, speed[i]); };
for (const name in cases) for (const s of sets) run(s[name], 400);
for (let r = 0; r < ROUNDS; r++) for (const name in cases) for (const s of r % 2 ? sets : [...sets].reverse()) { const a = performance.now(); run(s[name], 60); s[name].t.push((performance.now() - a) / 60); }
const med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
for (const name in cases) { const [a, b] = sets.map((s) => med(s[name].t)); console.log(name.padEnd(9), `old ${a.toFixed(3)} ms a frame, new ${b.toFixed(3)} (${b > a ? '+' : ''}${((b / a - 1) * 100).toFixed(0)} %)`); }
