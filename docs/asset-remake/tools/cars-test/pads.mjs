// Does a lift pad meet each car? The underside right above the pad, for the finished car and for the wreck.
//   node docs/asset-remake/tools/cars-test/pads.mjs "$PWD" bubble gt ...      The pads reach 0.15 to 0.34 (src/models/world/lift.js)
const root = process.argv[2], C = await import(root + '/src/models/cars.js'), L = await import(root + '/src/models/world/lift.js');
C.createCar({ type: 'sedan', color: 1 });
for (const id of process.argv.slice(3)) {
  const out = [3, 0].map((st) => { const c = C.createCar({ type: id, color: 0x5aa9e6 }); c.setRestore(st); c.group.position.y = 0.5; for (let i = 0; i < 90; i++) c.update(1 / 60, 0); c.group.position.y = 0;      // it was up on the lift: a wreck's wheels hang
    const y = L.sillOf({ group: c.group });      // without a type nothing is remembered
    return y === L.LIFT_PAD.y ? null : y; }), pad = C.createCar({ type: id, color: 1 }).dims.padY;
  console.log(id.padEnd(8), out.map((y) => (y == null ? 'NO BODY ABOVE THE PAD' : y.toFixed(3) + (y < 0.149 || y > 0.341 ? ' OUT OF REACH' : ' ok'))).join('   wreck ') + '   dims.padY ' + (pad == null ? null : pad.toFixed(3)));
}
