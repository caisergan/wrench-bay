// Triangles, draw calls and shadow triangles of new cars at rest: node docs/asset-remake/tools/cars-test/count.mjs "$PWD" sedan sports
const root = process.argv[2], C = await import(root + '/src/models/cars.js');
for (const type of process.argv.slice(3)) for (const vip of type === 'sports' ? [false, true] : [false]) {
  const t0 = performance.now(), car = C.createCar(vip ? C.randomCarLook({ vip: true }) : { type, color: 0x5aa9e6 }), ms = performance.now() - t0;
  car.setProblems([]); car.update(1 / 60, 0);
  let tris = 0, draws = 0, shadow = 0, sdraws = 0;
  car.group.traverseVisible((o) => {
    if (!o.isMesh) return;
    const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    tris += n; draws++;
    if (o.castShadow) { shadow += o.geometry.userData.shadowTriangles ?? n; sdraws++; }
  });
  console.log(`${type}${vip ? ' VIP' : ''}: ${tris} triangles, ${draws} draws, shadow ${shadow} in ${sdraws} draws, built in ${ms.toFixed(0)} ms`);
  if (tris > 5000 || draws > 6 || shadow > 2000) { console.log('FAIL over budget'); process.exitCode = 1; }
}
