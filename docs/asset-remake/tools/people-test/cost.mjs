// Update time of 40 people, in Node: node docs/asset-remake/tools/people-test/cost.mjs [checkout]. Median of several rounds.
import { loadModels, REPO } from '../../../../tools/asset-check/lib/load.mjs';
const M = await loadModels(process.argv[2] || REPO), N = 40;
const looks = Array.from({ length: N }, (_, i) => M.H.pedestrianLook(i));
const cases = {
  idle: () => 0, walking: () => 1,
  working: (p) => { p.setWorking(true); return 0; }, carrying: (p) => { p.setCarrying(true); return 1; }, sitting: (p) => { p.setSitting(true); return 0; },
};
for (const [name, set] of Object.entries(cases)) {
  const people = looks.map((l) => M.H.createCharacter(l)), speed = people.map(set);
  const run = (n) => { for (let f = 0; f < n; f++) for (let i = 0; i < N; i++) people[i].update(1 / 60, speed[i]); };
  run(1500);
  const t = [];
  for (let r = 0; r < 15; r++) { const a = performance.now(); run(200); t.push((performance.now() - a) / 200); }
  t.sort((a, b) => a - b);
  console.log(name.padEnd(9), `${t[7].toFixed(4)} ms a frame for ${N} people (best ${t[0].toFixed(4)})`);
}
