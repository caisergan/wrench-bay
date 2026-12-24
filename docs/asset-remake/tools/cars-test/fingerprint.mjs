// Did a kit change touch finished cars? Prints one hash per type and state of every vertex, colour and index that is drawn.
//   node docs/asset-remake/tools/cars-test/fingerprint.mjs "$PWD" compact sedan > before.txt    (change the kit, run again, diff)
// Compare runs with the same list of types in the same order: what was built before in the process has a small influence.
import { createHash } from 'node:crypto';
let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const root = process.argv[2], C = await import(root + '/src/models/cars.js');
const STATES = {
  rest() {}, open(c) { c.setProblems(['battery']); c.setDoor('L', true); c.setDoor('R', true); c.setDriver(0xf26b5b); }, damage(c) { c.setProblems(['paint', 'tire', 'tire', 'oil', 'engine']); c.setTyreStory('flat'); },
  driver(c) { c.setDriver(0xf26b5b); c.setHazard(true); }, foam(c) { c.setFoam(1); }, dirt(c) { c.setDirt(1); c.setWet(true); }, masked(c) { c.setMasked(true); }, wreck(c) { c.setRestore(0); }, towed(c) { c.setTowed(1); c.setBeacon(true); },
};
C.createCar({ type: 'sedan', color: 0x5aa9e6 });      // the first car of a page is drawn differently (build.js, opener): not one of ours
for (const id of process.argv.slice(3)) for (const [n, f] of Object.entries(STATES)) {
  seed = 7;
  const look = id === 'vip' ? { type: 'sports', color: 0xf0b429, vip: true } : C.SERVICE_IDS.includes(id) ? { service: id } : { type: id, color: 0x5aa9e6 };
  const c = C.createCar(look), h = createHash('sha1');
  f(c); for (let i = 0; i < 90; i++) c.update(1 / 60, 0);
  c.group.updateMatrixWorld(true);
  c.group.traverseVisible((o) => { if (!o.isMesh) return; const g = o.geometry; h.update(new Uint8Array(new Float32Array(o.matrixWorld.elements).buffer));
    for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k].array; h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); } if (g.index) { const a = g.index.array; h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); } });
  console.log(id, n, h.digest('hex').slice(0, 12));
}
