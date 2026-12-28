// Tiny stand-ins for the self-test: a car and a person that pass every check, and `bug` names that break one thing each.
const rgb = (hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

export function makeFixtures(THREE) {
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  /** Box as flat triangles with one colour. */
  function box(w, h, d, hex, x = 0, y = 0, z = 0) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); g.translate(x, y, z);
    const n = g.attributes.position.count, c = rgb(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(c, i * 3);
    return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  function merge(list) {
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(list.flatMap((q) => [...q.attributes[k].array])), 3));
    return g;
  }
  const mesh = (g, m = lit) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  const wheelGeo = (() => { const g = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 24).rotateZ(Math.PI / 2).toNonIndexed(); g.deleteAttribute('uv'); return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.1), 3)); })();
  const bodyGeo = merge([box(0.6, 0.4, 2.6, 0xf26b5b, 0, 0.5, 0), box(0.5, 0.4, 1.1, 0xa8dcea, 0, 0.9, -0.2)]);
  const kept = [];   // the leaking cache of bug 'pileUp'

  function car(bug = null) {
    const group = new THREE.Group(), chassis = new THREE.Group();
    group.add(chassis);
    const L = [];
    const extra = (...a) => L.push(box(...a));
    if (bug === 'below') extra(0.2, 0.1, 0.2, 0x222222, 0, 0.02, 0);
    if (bug === 'wide') extra(0.1, 0.1, 0.1, 0x222222, 0.8, 0.8, 0);
    if (bug === 'inTyre') extra(0.05, 0.1, 0.1, 0x222222, 0.6, 0.45, 0.86);
    if (bug === 'inSteeredTyre') extra(0.04, 0.1, 0.04, 0x222222, 0.42, 0.3, 0.66);   // clear of a straight wheel
    const panel = (hex, y, x = 0) => L.push(box(0.2, 0.001, 0.4, hex, x, y - 0.0005, 0.9));
    if (bug === 'coplanar') { panel(0xffffff, 0.701); }
    if (bug === 'coplanarFar') panel(0xffffff, 0.705);
    if (bug === 'coplanarSame') panel(0xf26b5b, 0.701);
    if (bug === 'coplanarHidden') { panel(0xffffff, 0.701); extra(0.3, 0.05, 0.5, 0xf26b5b, 0, 0.73, 0.9); }
    let g = L.length ? merge([bodyGeo, ...L]) : bodyGeo;
    if (['nan', 'zeroArea', 'noColour', 'insideOut'].includes(bug)) {
      g = g.clone(); const p = g.attributes.position;
      if (bug === 'nan') p.array[4] = NaN;
      if (bug === 'zeroArea') p.array.copyWithin(3, 0, 3);
      if (bug === 'noColour') g.deleteAttribute('color');
      if (bug === 'insideOut') for (let i = 0; i < 36; i += 3) for (let k = 0; k < 3; k++) { const a = p.array[(i + 1) * 3 + k]; p.array[(i + 1) * 3 + k] = p.array[(i + 2) * 3 + k]; p.array[(i + 2) * 3 + k] = a; }
    }
    if (bug === 'pileUp') { g = g.clone(); kept.push(g); }
    chassis.add(mesh(g));
    if (bug === 'heavy') { const s = new THREE.SphereGeometry(0.2, 80, 60); s.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count * 3).fill(0.5), 3)); const m = mesh(s); m.position.y = 0.95; chassis.add(m); }
    if (bug === 'manyCalls') for (let i = 0; i < 4; i++) { const m = mesh(box(0.05, 0.05, 0.05, 0x222222)); m.position.set(0, 1.2, i * 0.1); chassis.add(m); }
    // 'bike...': two wheels in line that lean with everything on them; 'leanIn': a car that leans like one
    const wheels = [], bike = bug?.startsWith('bike'), LEAN = { leanIn: 1, bike: 1, bikeOut: -1, bikeOver: 2.2 }[bug] ?? 0, tilt = new THREE.Group();
    let lean = 0;
    group.add(tilt); tilt.add(chassis);
    for (const [sx, z] of bike ? [[0, 0.86], [0, -0.86]] : [[-1, 0.86], [1, 0.86], [-1, -0.86], [1, -0.86]]) {
      const pivot = new THREE.Group(), spin = mesh(wheelGeo);
      pivot.position.set(sx * 0.6 + (bug === 'wheelMoved' && z > 0 ? 0.04 * sx : 0), 0.27, z);   // 4 cm outwards
      pivot.add(spin); (bike ? tilt : group).add(pivot); wheels.push({ pivot, spin, front: z > 0 });
    }
    let steer = 0, yaw = null, t = 0, towed = false, door = null, doorK = 0, doorTo = 0;
    function update(dt, speed = 0) {
      t += dt;
      for (const w of wheels) w.spin.rotation.x += (speed * dt * (bug === 'skid' ? 2 : 1)) / 0.27;
      if (yaw === null || dt <= 0) { if (yaw === null) yaw = group.rotation.y; } else {
        const rate = (group.rotation.y - yaw) / dt; yaw = group.rotation.y;
        const want = !towed && Math.abs(speed) > 0.3 && Math.abs(rate) < 3 ? Math.atan((1.72 * rate) / speed) : 0;
        lean += (LEAN * Math.atan((speed * Math.max(-3, Math.min(3, rate))) / 9.8) * (towed ? 0 : 1) - lean) * Math.min(1, dt * 6); tilt.rotation.z = -lean;
        steer += (Math.max(-0.55, Math.min(0.55, want)) - steer) * Math.min(1, dt * 6);
      }
      for (const w of wheels) if (w.front) w.pivot.rotation.y = bug === 'steerWrong' ? -steer : steer;
      if (bug === 'jump' && t > 6) chassis.position.y = 0.3;
      if (bug === 'nanLate' && t > 6) chassis.position.y = NaN;
      if (bug === 'jitter') chassis.position.y = Math.sin(t * 40) * 0.03;
      if (bug === 'paused') chassis.position.y += 0.001;
      if (bug === 'perFrame') wheels[0].spin.geometry = wheelGeo.clone();
      if (door) { doorK += Math.sign(doorTo - doorK) * Math.min(Math.abs(doorTo - doorK), dt / 0.18); door.rotation.y = doorK * 1.1 * door.userData.s; door.visible = doorK > 0; }
    }
    const nop = () => {}, api = { group, look: { type: 'fake' }, update };
    for (const k of ['setProblems', 'setTyreStory', 'setShine', 'setColor', 'setStripe', 'setMasked', 'setDirt', 'setFoam', 'setWet', 'setGloss', 'setHazard', 'setTowed', 'setRestore']) api[k] = nop;
    api.setTowed = (k) => { towed = k > 0; };
    api.dims = { ax: 0.86 + (bug === 'dims' ? 0.03 : 0), wheelR: 0.27 };
    api.setDoor = (side, on) => {
      const s = (side === 'L' ? 1 : -1) * (bug === 'doorSide' ? -1 : 1);
      if (!door) { door = new THREE.Group(); door.add(mesh(box(0.03, 0.4, 0.6, 0xf26b5b, 0, 0.5, -0.3))); chassis.add(door); }
      door.position.set(s * 0.32, 0, 0.4); door.userData.s = -s; doorTo = on ? 1 : 0;
    };
    if (bug === 'apiGone') delete api.setShine;
    return { kind: 'car', api, group, update };
  }

  const BONES = { root: [null, 0, 0, 0], hips: ['root', 0, 0.52, 0], spine: ['hips', 0, 0.62, 0], chest: ['spine', 0, 0.8, 0], neck: ['chest', 0, 0.98, 0], head: ['neck', 0, 1.05, 0], headTop: ['head', 0, 1.45, 0] };
  for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(BONES, {
    [`upperArm${s}`]: ['chest', x * 0.2, 0.95, 0], [`foreArm${s}`]: [`upperArm${s}`, x * 0.22, 0.75, 0], [`hand${s}`]: [`foreArm${s}`, x * 0.24, 0.55, 0.05],
    [`thigh${s}`]: ['hips', x * 0.11, 0.5, 0], [`shin${s}`]: [`thigh${s}`, x * 0.11, 0.28, 0], [`foot${s}`]: [`shin${s}`, x * 0.11, 0.06, 0] });

  function person(bug = null, look = {}) {
    const group = new THREE.Group(), bones = {}, list = [];
    for (const [n, [p, x, y, z]] of Object.entries(BONES)) {
      const b = bones[n] = new THREE.Bone(); b.name = n;
      const q = p ? BONES[p] : [0, 0, 0, 0];
      b.position.set(x - q[1], y - q[2], z - q[3]); if (p) bones[p].add(b); list.push(b);
    }
    if (bug === 'mirrored') { bones.handR.name = 'handL'; bones.handL.name = 'handR'; }
    // one skinned mesh of boxes, each on one bone
    const boxes = [['chest', 0.34, 0.5, 0.24, 0xf26b5b, 0, 0.72, 0], ['head', 0.4, 0.42, 0.38, 0xedb98a, 0, 1.26, 0], ['footL', 0.12, 0.08, 0.24, 0x3a2e2a, 0.11, 0.04, 0.03], ['footR', 0.12, 0.08, 0.24, 0x3a2e2a, -0.11, 0.04, 0.03],
      ['handL', 0.08, 0.08, 0.08, 0xedb98a, 0.24, 0.55, 0.05], ['handR', 0.08, 0.08, 0.08, 0xedb98a, -0.24, 0.55, 0.05]];
    if (bug === 'tall') boxes.push(['head', 0.1, 0.5, 0.1, 0x222222, 0, 1.7, 0]);
    const geos = boxes.map(([, ...a]) => box(...a)), g = merge(geos), n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    boxes.forEach(([b], k) => { for (let i = k * 36; i < k * 36 + 36; i++) { si[i * 4] = list.indexOf(bones[b]); sw[i * 4] = 1; } });
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const body = new THREE.SkinnedMesh(g, lit); body.castShadow = true;
    group.add(body); body.add(bones.root); group.updateMatrixWorld(true); body.bind(new THREE.Skeleton(list));
    const sockets = {};
    for (const s of ['L', 'R']) { sockets[`hand${s}`] = new THREE.Object3D(); bones[`hand${s}`].add(sockets[`hand${s}`]); }
    const tool = mesh(box(0.04, 0.3, 0.04, 0xdfe4e6)); tool.visible = false; tool.position.x = bug === 'toolAway' ? -0.12 : 0; sockets.handR.add(tool);
    const sprayTip = new THREE.Object3D(), polishTip = new THREE.Object3D(), carryAnchor = new THREE.Object3D();
    sockets.handR.add(sprayTip, polishTip); carryAnchor.position.set(0, 0.95, 0.4); group.add(carryAnchor);
    let t = 0, phase = 0, act = null, stride = 0, carry = 0, carryTo = 0;
    const restL = bones.footL.position.clone();
    function update(dt, speed01 = 0, mps = speed01 * 2.4) {
      t += dt; phase = (phase + (dt * mps) / 1.0) % 1;   // one metre per full step pair
      ['footL', 'footR'].forEach((f, i) => {
        const p = (phase + i * 0.5) % 1, on = speed01 > 0.01;
        if (!i) stride += ((on ? 1 : 0) - stride) * Math.min(1, dt * 8);   // ease into the walk
        // first half planted: the foot goes back exactly as fast as the body goes forward
        const z = stride * (p < 0.5 ? 0.25 - p : -0.25 + (p - 0.5)), y = p < 0.5 ? 0 : stride * Math.sin((p - 0.5) * 2 * Math.PI) * 0.12;
        bones[f].position.set(restL.x, restL.y + (bug === 'inFloor' ? -0.05 : y), restL.z + (bug === 'slide' ? 0 : z));
      });
      if (bug === 'nanLate' && t > 5) bones.head.position.x = NaN;
      carry += (carryTo - carry) * Math.min(1, dt * 6);
      for (const [k, sx] of [['handL', 1], ['handR', -1]]) bones[k].position.set(sx * (0.02 - 0.04 * carry), -0.2 + 0.4 * carry, 0.05 + 0.35 * carry);
      if (bug === 'jump' && t % 3 > 1.5) bones.handL.position.y += 0.6;
      if (bug === 'paused') bones.chest.position.y += 0.0005;
      if (bug === 'perFrame') body.material = lit.clone();
    }
    const nop = () => {}, api = { group, carryAnchor, update, cheer: nop, setSprayColor: nop, setSuit: nop, sprayTip, polishTip, look, sockets, spraying: false, polishing: false, suited: false };
    for (const k of ['setSitting', 'setWaving']) api[k] = nop;
    api.setCarrying = (on) => { carryTo = on ? 1 : 0; };
    for (const k of ['setWorking', 'setSpraying', 'setPolishing', 'setEating']) api[k] = (on) => { act = on ? k : null; tool.visible = !!act; };
    if (bug === 'apiGone') delete api.setSitting;
    if (bug === 'manyCalls') { const m = mesh(box(0.05, 0.05, 0.05, 0x111111, 0, 1.5, 0)); group.add(m); }
    return { kind: 'person', api, group, update: (dt, s = 0, mps) => update(dt, s, mps) };
  }
  return { car, person };
}
