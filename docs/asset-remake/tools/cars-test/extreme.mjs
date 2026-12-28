// Which point of a car reaches furthest out, per state (world and own coordinates)?   node .../extreme.mjs "$PWD" gsuv
const root = process.argv[2], C = await import(root + '/src/models/cars.js'), THREE = await import(root + '/node_modules/three/build/three.module.js');
for (const id of process.argv.slice(3)) for (const [n, f] of Object.entries({ rest() {}, flat1(c) { c.setProblems(['tire']); c.setTyreStory('flat'); }, flat2(c) { c.setProblems(['tire', 'tire']); c.setTyreStory('flat'); }, masked(c) { c.setMasked(true); }, towed(c) { c.setTowed(1); } })) {
  const c = C.createCar({ type: id, color: 1 }), v = new THREE.Vector3(), best = {}; f(c); for (let i = 0; i < 120; i++) c.update(1 / 60, 0); c.group.updateMatrixWorld(true);
  c.group.traverseVisible((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < (ix?.count ?? p.count); i++) { const j = ix ? ix.array[i] : i; v.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld);
    for (const [k, s] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) { const d = v[k] * s, K = (s > 0 ? '+' : '-') + k; if (!best[K] || d > best[K][0]) best[K] = [d, [p.getX(j), p.getY(j), p.getZ(j)].map((e) => e.toFixed(3)).join(' ')]; } } });
  console.log(id, n.padEnd(7), Object.entries(best).map(([k, [d, p]]) => `${k} ${d.toFixed(3)} (${p})`).join('   '));
}
