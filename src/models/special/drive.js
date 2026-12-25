// Props of the test drive (game/special-drive.js): a gate of two traffic cones with a painted line between them, and the mug of coffee that
// rides on the roof with five sparks over it. The mug is far too big on purpose: it has to read from the game camera.
import * as THREE from 'three';
import { Sculpt, softMat } from '../world/sculpt.js';
import { cone } from '../world/stuff.js';
import { TONE } from '../world/color.js';

const once = {};
const shared = (k, f) => (once[k] ||= f());
/** Clones share the geometry; still = false: they move. */
const sculpted = (key, fn) => shared(key, () => { const k = new Sculpt(), g = new THREE.Group(); fn(k); k.build(g, softMat, { still: false }); return g; }).clone();

// ------------------------------------------------------------------ gate
const LINE = { next: new THREE.Color(0xffe08a), after: new THREE.Color(0xfbf6ea), done: new THREE.Color(0x7be3a4) };
/** Two cones `width` apart (across local x; the way through is local z) and a chequered line. set('next' | 'after'), pass(), knock(side, vx, vz). */
export function createGate(width = 2.5) {
  const group = new THREE.Group(), cones = [-1, 1].map((s) => { const g = sculpted('cone', (k) => cone(k, 0, 0, { s: 1.75 })); g.position.x = s * width / 2; group.add(g); return { g, s, v: null, spin: 0, a: 0, ax: new THREE.Vector3() }; });
  const geo = shared('line' + width, () => {
    const p = [], idx = [], n = 8, w = (width - 0.7) / n, d = 0.24;            // two rows of squares, like a finishing line
    for (let r = 0; r < 2; r++) for (let i = r; i < n; i += 2) { const x = -((width - 0.7) / 2) + i * w, z = (r - 1) * d, b = p.length / 3; p.push(x, 0, z, x + w, 0, z, x + w, 0, z + d, x, 0, z + d); idx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
  });
  const under = new THREE.Mesh(shared('under' + width, () => new THREE.PlaneGeometry(width - 0.62, 0.56).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x22384a, transparent: true, opacity: 0.8, depthWrite: false }));
  const line = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: LINE.after, transparent: true, depthWrite: false }));
  under.position.y = 0.03; line.position.y = 0.036; under.renderOrder = 1; line.renderOrder = 2; group.add(under, line);
  let state = 'after', t = 0, gone = -1, size = 0.01;
  group.name = 'drive-gate';
  return {
    group, cones,
    set(s) { state = s; },
    /** Through it: the line lights up green, the cones give a hop, then it is cleared away. */
    pass() { state = 'done'; gone = 0; },
    /** A bumper hit the cone on this side (-1 / 1, in the gate's own frame): it tumbles away with this speed. */
    knock(side, vx, vz) {
      const c = cones[side < 0 ? 0 : 1]; if (c.v) return;
      c.v = new THREE.Vector3(vx, 2.6, vz); c.spin = 5 + Math.hypot(vx, vz) * 0.5; c.ax.set(vz, 0, -vx).normalize();
    },
    update(dt) {
      t += dt; if (gone >= 0) gone += dt;
      const want = gone > 0.9 ? 0 : state === 'after' ? 0.78 : 1;
      size += (want - size) * Math.min(1, dt * 9);
      line.material.color.copy(LINE[state]);
      line.material.opacity = (state === 'next' ? 0.75 + 0.25 * Math.sin(t * 7) : state === 'done' ? 1 : 0.6) * Math.min(1, size * 1.2);
      under.material.opacity = 0.8 * Math.min(1, size);
      for (const c of cones) {
        c.g.scale.setScalar(Math.max(0.001, size));
        if (!c.v) { c.g.position.y = state === 'done' && gone < 0.4 ? 0.5 * Math.sin(gone / 0.4 * Math.PI) : 0; continue; }
        // it flies, lands on its side and slides out
        c.v.y -= 14 * dt; c.g.position.addScaledVector(c.v, dt);
        if (c.g.position.y < 0.12) { c.g.position.y = 0.12; c.v.y = Math.abs(c.v.y) > 1.4 ? -c.v.y * 0.35 : 0; c.v.x *= 1 - Math.min(1, dt * 5); c.v.z *= 1 - Math.min(1, dt * 5); c.spin *= 1 - Math.min(1, dt * 4); }
        c.a = c.g.position.y > 0.13 || c.a < 1.3 ? c.a + c.spin * dt : c.a + (Math.round((c.a - 1.45) / Math.PI) * Math.PI + 1.45 - c.a) * Math.min(1, dt * 8);
        c.g.quaternion.setFromAxisAngle(c.ax, c.a);
      }
      return gone < 1.6;
    },
    dispose() { under.material.dispose(); line.material.dispose(); group.removeFromParent(); },
  };
}

// ------------------------------------------------------------------ mug + sparks
const R = 0.3, H = 0.44, COFFEE = 0x5b3420;
function sparkRow() {
  const p = [], idx = [], P = [], I = [], add = (a, b, x, size) => {
    const c = a.length / 3; a.push(x, 0, 0);
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2, r = i % 2 ? size * 0.5 : size; a.push(x + Math.sin(t) * r, Math.cos(t) * r, 0); }
    for (let i = 0; i < 10; i++) b.push(c, c + 1 + i, c + 1 + ((i + 1) % 10));
  };
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.43; add(p, idx, x, 0.19); add(P, I, x, 0.28); }
  const geo = (q, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(i); return g; };
  return [geo(p, idx), geo(P, I)];
}
const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, forceSinglePass: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });

/** The highest flat place on a car's roof, in the car's frame: { y, z }. */
export function roofOf(model) {
  const ray = new THREE.Raycaster(), g = model.group, at = g.position.clone(), rot = g.rotation.y, best = { y: 0, z: 0 };
  g.position.set(0, 0, 0); g.rotation.y = 0; g.updateMatrixWorld(true);
  const down = new THREE.Vector3(0, -1, 0), o = new THREE.Vector3(), meshes = []; g.traverse((m) => { if (m.isMesh && m.visible) meshes.push(m); });
  const y = (x, z) => { const h = ray.set(o.set(x, 4, z), down) || ray.intersectObjects(meshes, false)[0]; return h ? h.point.y : 0; };
  for (let z = -0.8; z <= 0.45; z += 0.125) { const v = [y(0, z), y(0, z + 0.2), y(0, z - 0.2), y(0.2, z), y(-0.2, z)], low = Math.min(...v); if (low > best.y + 0.004) { best.y = low; best.z = z; } }
  g.position.copy(at); g.rotation.y = rot; g.updateMatrixWorld(true);
  return best;
}

/** parent: the car's group; root: the world (splashes fall there). */
export function createMug(parent, roof, root) {
  const base = new THREE.Group(); base.position.set(0, roof.y, roof.z); parent.add(base);
  const cup = sculpted('mug', (k) => {
    k.lathe([[0.2, 0], [R - 0.02, 0.05, 0.05, 2], [R, H, 0.02], [R - 0.055, H, 0.02], [R - 0.07, 0.1]], TONE.cream, 0, 0, 0, { seg: 20, fade: 0.1 });
    k.lathe([[R + 0.004, 0.15], [R + 0.004, 0.27]], TONE.coral, 0, 0, 0, { seg: 20, fade: 0 });
    k.tube([[R - 0.03, 0.34, 0], [R + 0.21, 0.32, 0], [R + 0.21, 0.13, 0], [R - 0.03, 0.11, 0]], 0.052, TONE.cream, 0, 0, 0, { sides: 8, bend: 0.12 });
  });
  const saucer = sculpted('saucer', (k) => k.lathe([[0, 0.012], [0.2, 0.012], [R + 0.16, 0.055, 0.02], [R + 0.16, 0.035], [0.2, 0]], TONE.coral, 0, 0, 0, { seg: 22, fade: 0 }));
  const coffee = new THREE.Mesh(shared('disc', () => new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2)), shared('coffeeMat', () => new THREE.MeshLambertMaterial({ color: COFFEE, emissive: 0x1c0d05 })));
  cup.add(coffee); cup.position.y = 0.03; base.add(saucer, cup);
  const blotMat = new THREE.MeshLambertMaterial({ color: COFFEE, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const [starGeo, rimGeo] = shared('sparks', sparkRow), row = new THREE.Group(), rim = new THREE.Mesh(rimGeo, flat(0x16242f)), gold = new THREE.Mesh(starGeo.clone(), flat(0xffc21f)), grey = new THREE.Mesh(starGeo, flat(0x5d6d79));
  rim.renderOrder = 70; grey.renderOrder = 71; gold.renderOrder = 72; for (const m of [rim, grey, gold]) { m.frustumCulled = false; row.add(m); }
  row.visible = false; root.add(row);
  const drops = [], blots = [];
  const S = { x: 0, z: 0, vx: 0, vz: 0 };
  let left = 5, level = 1, tip = 0, pop = 0, t = 0;
  function splash(n, vx, vz) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(shared('drop', () => new THREE.IcosahedronGeometry(1, 1)), coffee.material), a = Math.random() * Math.PI * 2, q = 0.6 + Math.random() * 1.3;
      m.scale.setScalar(0.045 + Math.random() * 0.06); cup.getWorldPosition(m.position); m.position.y += H;
      root.add(m); drops.push({ m, v: new THREE.Vector3(vx * 0.35 + Math.cos(a) * q, 2.2 + Math.random() * 1.4, vz * 0.35 + Math.sin(a) * q), age: 0 });
    }
  }
  return {
    base, get left() { return left; },
    /** Acceleration in the car's own frame (x to its left, z ahead), m/s2: the mug leans the other way and swings back. */
    push(ax, az, dt) {
      const k = 95, c = 6.5;
      S.vx += (-ax * 0.9 - S.x * k - S.vx * c) * dt; S.vz += (-az * 0.9 - S.z * k - S.vz * c) * dt;
      S.x += S.vx * dt; S.z += S.vz * dt;
      const d = Math.hypot(S.x, S.z); if (d > 0.34) { S.x *= 0.34 / d; S.z *= 0.34 / d; S.vx *= 0.6; S.vz *= 0.6; }
    },
    /** One spark less: coffee over the rim, a blot on the roof; with one left the mug lies on its side. vx, vz: the car's speed. */
    lose(vx = 0, vz = 0) {
      if (left <= 1) { splash(3, vx, vz); return; }
      left--; pop = 1; level = Math.max(0.12, (left - 0.6) / 4.4);
      splash(9, vx, vz); S.vx += (Math.random() - 0.5) * 5; S.vz += (vz || vx ? 3 : 0) + (Math.random() - 0.5) * 3;
      const a = Math.random() * Math.PI * 2, b = new THREE.Mesh(coffee.geometry, blotMat), r = 0.1 + Math.random() * 0.07;
      b.position.set(Math.cos(a) * 0.4, 0.012 + blots.length * 0.002, Math.sin(a) * 0.4); b.scale.set(r * 1.3, 1, r); b.rotation.y = a; base.add(b); blots.push(b);
    },
    update(dt, camera, show = 1) {
      t += dt;
      const down = left <= 1 ? 1 : 0; tip += (down - tip) * Math.min(1, dt * 9);
      cup.rotation.set(-S.z + tip * 0.25, 0, S.x + tip * 1.42); cup.position.y = 0.03 + tip * (R - 0.04); cup.position.x = tip * -0.06;
      // the surface stays level while the mug leans
      const l = tip > 0.5 ? 0.06 : level; coffee.position.y = 0.1 + (H - 0.16) * l + 0.01 * Math.sin(t * 9) * Math.min(1, Math.hypot(S.vx, S.vz)); coffee.scale.setScalar(R - 0.065);
      coffee.rotation.set(S.z * 0.8, 0, -S.x * 0.8); coffee.visible = tip < 0.6;
      pop = Math.max(0, pop - dt * 2.4);
      row.visible = show > 0.01;
      base.getWorldPosition(row.position); row.position.y += 1.55; row.quaternion.copy(camera.quaternion); row.scale.setScalar(show * (1 + 0.22 * Math.sin(pop * Math.PI)));
      gold.geometry.setDrawRange(0, left * 30);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.age += dt; d.v.y -= 12 * dt; d.m.position.addScaledVector(d.v, dt);
        if (d.m.position.y < 0.03) { d.m.position.y = 0.03; d.v.set(0, 0, 0); d.m.scale.y = 0.006; }
        if (d.age > 2.2) { d.m.removeFromParent(); drops.splice(i, 1); }
      }
    },
    /** The owner takes the mug down again. */
    hide() { base.visible = false; row.visible = false; },
    dispose() { for (const d of drops) d.m.removeFromParent(); for (const m of [rim, gold, grey]) m.material.dispose(); gold.geometry.dispose(); blotMat.dispose(); base.removeFromParent(); row.removeFromParent(); },
  };
}
