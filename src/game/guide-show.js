// How the guide moves (guide.js says where): the pin that grows out of the floor, breathes, hops, dips and pops; the outline of the
// target; the trail. Models: models/world/guide-pin.js and guide-floor.js (two draw calls together). At the edge of the screen the
// pin takes the seat ui/guidance.js gives it among the other pointers.
import * as THREE from 'three';
import { camera, viewSize } from '../core/engine.js';
import { PART_TYPES } from '../config.js';
import { state, townOpen } from '../core/state.js';
import { ui } from '../ui/index.js';
import { createGuidePins, warmPictures, PIN_TIP } from '../models/world/guide-pin.js';
import { createGuideFloor, GAP as STEP, CHEVRONS } from '../models/world/guide-floor.js';
import { createWays, onWay } from './guide-way.js';
import { bayZone } from './guide-steps.js';
import { angleDiff, clamp, damp } from './util.js';

const DOWN = Math.PI / 2;
const T_IN = 0.35, T_SINK = 0.26, T_POP = 0.24, HOP_EVERY = 2.5, HOP = 0.52, RIPPLE = 0.8, T_EDGE = 0.4;
const FLOW = 1.25;                         // m/s of the chevrons
const LEARN = 2;                           // so many times a kind of step shows its trail at once
const WAIT = 1.5;                          // later: after so long standing still or going the wrong way
const TOWN_REACH = 10.5;                   // metres of trail one sees in the town
const TILTS = [0, 0.62, -0.62, 1.15, -1.15, 1.7, -1.7, 2.4, -2.4, Math.PI];

const PICTURES = [...PART_TYPES, 'steer', 'cash', 'lift', 'wrench', 'arrowUp', 'junk', 'flag', 'tow', 'phone', 'beacon', 'sprayGun', 'showroom', 'gauge', 'mystery', 'ferry', 'premium', 'sparkle', 'burger', 'pie', 'shake', 'lunch'];

const back = (k) => { const c = 1.9, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; };       // eases out a little past the end
const smooth = (k) => k * k * (3 - 2 * k);
const v3 = new THREE.Vector3(), O = { x: 0, y: 0, ok: true };
/** World to pixels of the view. */
function px(x, y, z) { v3.set(x, y, z).project(camera); O.x = (v3.x * 0.5 + 0.5) * viewSize.w; O.y = (0.5 - v3.y * 0.5) * viewSize.h; O.ok = v3.z < 1; return O; }

export function createGuideShow(ctx) {
  const pins = createGuidePins(), floor = createGuideFloor(), ways = createWays(ctx);
  ctx.root.add(pins.mesh, floor.mesh);
  warmPictures(PICTURES);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)');       // no hop, no flow
  const calm = () => !!still && still.matches === true;

  // ---- the pins: `now` is the one that shows the target, the other one goes
  const actors = [0, 1].map((i) => ({ i, phase: 'off', age: 0, hop: 0, ripple: -1, tilt: 0, vel: 0, want: 0, lift: 0, liftTo: 0, liftV: 0, gap: 0, sx: 0, sy: 0, g0: 0, x0: 0, y0: 0, edge: 0, edgeT: 0, swing: 0, dir: DOWN, fresh: true, kind: '', icon: 'flag', seen: 0, here: false,
    pos: { x: 0, y: 0, z: 0 }, zone: null, ring: null, glow: 0, sparkled: false }));
  let now = null, next = null, tgt = null, waitIn = 0;
  const seat = ui.pointer?.({ kind: 'guide' });           // the pin's place at the edge: laid out with the other pointers, drawn here
  const ghost = typeof seat?.x === 'number' ? seat : null;
  const boxes = new Float32Array(4 * 24); let boxT = 0;

  // ---- the trail
  const run = { slot: 0, i: 0, s: 0, off: 0, laid: 0, way: null, need: false, last: -9, still: 0, wrong: 0, right: 0, lit: false, first: false, level: 0, prev: 0, prog: 0 };
  let flow = 0, clock = 0;
  const seen = (kind) => state.town.hints['way_' + kind] | 0;

  const sys = {
    pins, floor, ways, run, actors, get now() { return now; },
    /** A new target (or null). done: the old step has been done. */
    target(t, done) {
      if (now) { if (now.phase === 'in' || now.phase === 'on') leave(now, done || now.here); else if (now.phase === 'dip') now.phase = 'pop'; else if (now.phase === 'fold') now.phase = 'sink'; else off(now); now = null; }
      if (done && tgt && run.first) learnt(tgt.kind);
      tgt = t; next = t; waitIn = t ? 0.06 : 0;
      ghost?.setVisible(false);
      endTrail();
      if (t) { run.lit = run.first = seen(t.kind) < LEARN; run.need = true; run.last = -9; run.still = run.wrong = run.right = 0; run.prog = 0; }
    },
    /** The free bays that glow quietly while a car is on its way to one; null = none. */
    bays(list) {
      free.n = 0;
      if (list) for (const b of list) if (free.n < 8) free.list[free.n++] = b;
      free.on = !!list && list.length > 0;
    },
    update,
    /** Somebody plays a toy: pin and trail step back, whatever they point at. '' = no, 'all' = outline too, 'own' = it is the toy's own first lesson, its outline stays lit. */
    hush(how) { if (how === hushed) return; hushed = how; ghost?.setVisible(!how && !!now); },
    dispose() { pins.dispose(); floor.dispose(); ghost?.remove(); },
  };
  let hushed = '';
  const free = { list: new Array(8).fill(null), n: 0, on: false, level: 0 };

  function learnt(kind) { const h = state.town.hints, k = 'way_' + kind; h[k] = Math.min(9, (h[k] | 0) + 1); run.first = false; }

  function enter(a, t) {
    a.phase = 'in'; a.age = 0; a.hop = 0; a.ripple = -1; a.kind = t.kind; a.icon = t.icon; a.zone = t.zone; a.yaw = t.yaw; a.ring = t.ring; a.here = false; a.sparkled = false; a.glow = 0;
    a.pos.x = t.pos.x; a.pos.y = t.pos.y; a.pos.z = t.pos.z; a.up = t.up;
    if (ghost) { ghost.setPos(v3.set(t.pos.x, t.up, t.pos.z)); ghost.setVisible(!hushed); }
    place(a); a.edge = a.edgeT = ghost && ghost.look() ? 1 : 0; a.fresh = true;
    a.tilt = a.want = a.edge ? 0 : choose(a, true); a.vel = 0;
    now = a; next = null;
  }
  /** It goes: from the height and the shape it has at this moment (in the middle of a breath or a hop). */
  function go(a, phase) { a.phase = phase; a.age = 0; a.g0 = a.gap; a.x0 = a.sx; a.y0 = a.sy; }
  function leave(a, pop) { go(a, pop && !a.edge ? 'pop' : 'sink'); }
  function off(a) { a.phase = 'off'; pins.list[a.i].alpha = 0; floor.zone(a.i, null); floor.spot(a.i, 0, 0, 0, 0.1, 0); }
  const outside = () => !!ghost && ghost.off;

  /** The outline follows its target; pads and rings that pulse take it along. */
  function place(a) {
    const z = a.zone; if (!z) return;
    const k = a.ring?.visible ? a.ring.scale.x : 1;
    q.x = a.pos.x; q.y = a.pos.y + (z.y ?? 0.03); q.z = a.pos.z; q.w = z.w * k; q.d = z.d * k; q.r = z.r * k; q.yaw = a.yaw || 0; q.tone = z.tone || 0;
    floor.zone(a.i, q);
  }
  const q = { x: 0, y: 0, z: 0, w: 1, d: 1, r: 0.2, yaw: 0, tone: 0 };

  /** Does the player stand (or drive) on the target? */
  function arrived(a) {
    const p = ctx.player.car?.pos || ctx.player.vehicle?.pos || ctx.player.pos, z = a.zone, c = Math.cos(a.yaw || 0), s = Math.sin(a.yaw || 0), dx = p.x - a.pos.x, dz = p.z - a.pos.z, m = a.here ? 0.35 : 0.1;
    return Math.abs(c * dx - s * dz) < z.w / 2 + m && Math.abs(s * dx + c * dz) < z.d / 2 + m;
  }

  // ---- a place that covers nothing: the pin leans round its spot, the tip stays on it
  const PXM = () => viewSize.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * 33.8);           // pixels a metre has where the player is
  const HEAD = 17.6, scale = () => clamp(PXM() / 31.7, 0.96, 1.6);                     // the pin is drawn in pixels of the 430 x 932 phone
  function cover(x, y, r, n) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.min(x + r, boxes[i * 4 + 2]) - Math.max(x - r, boxes[i * 4]), h = Math.min(y + r, boxes[i * 4 + 3]) - Math.max(y - r, boxes[i * 4 + 1]);
      if (w > 0 && h > 0) sum += w * h;
    }
    return sum / (4 * r * r);
  }
  function choose(a, fresh) {
    const k = scale() * (a.zone?.pin?.k ?? 1), R = HEAD * k, s = px(a.pos.x, a.up + 0.05, a.pos.z), sx = s.x, sy = s.y, far = (PIN_TIP + 9) * k;
    let n = ui.labelBoxes?.(sx, sy, far + R * 2, boxes);
    if (typeof n !== 'number') n = 0;
    if (ctx.player.group.visible !== false && n < 24) {      // the player's head and shoulders
      const p = ctx.player.pos, h = px(p.x, 1.62, p.z), hx = h.x, hy = h.y, f = px(p.x, 0.75, p.z);
      boxes[n * 4] = hx - 15; boxes[n * 4 + 1] = hy - 3; boxes[n * 4 + 2] = hx + 15; boxes[n * 4 + 3] = f.y; n++;
    }
    // straight above whatever lies over the spot (a job bubble hides the ring at its car): the tip then stands on its upper edge
    let top = sy - 8 * k;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) if (boxes[i * 4 + 1] > 0 && boxes[i * 4] < sx + R && boxes[i * 4 + 2] > sx - R && boxes[i * 4 + 3] > top - far - R && boxes[i * 4 + 1] < top) top = boxes[i * 4 + 1] - 3;
    const lift = clamp(sy - 8 * k - top, 0, 150);
    let best = a.want, bc = 1e9;
    for (const t of TILTS) {
      const up = t === 0 ? lift : 0, x = sx + Math.sin(t) * far, y = sy - Math.cos(t) * far - up;
      let c = up * 0.02 + cover(x, y, R * 1.2, n) * 9 + Math.abs(t) * 0.75 + (!fresh && t === a.want ? -0.7 : 0);
      if (x < R * 1.4 || x > viewSize.w - R * 1.4 || y < R * 1.4) c += 6;
      if (c < bc) { bc = c; best = t; }
    }
    const to = best === 0 ? lift : 0; if (fresh || Math.abs(to - a.liftTo) > 3) a.liftTo = to; if (fresh) { a.lift = to; a.liftV = 0; }
    return best;
  }

  function moveActor(a, dt) {
    const p = pins.list[a.i];
    if (a.phase === 'off') { p.alpha = 0; return; }
    a.age += dt;
    const R = scale() * (a.zone?.pin?.k ?? 1), m = PXM(), on = a.phase === 'in' || a.phase === 'on';
    if (a === now && tgt) { a.pos.x = tgt.pos.x; a.pos.y = tgt.pos.y; a.pos.z = tgt.pos.z; a.up = tgt.up; a.icon = tgt.icon; a.zone = tgt.zone; a.yaw = tgt.yaw; a.ring = tgt.ring; }
    place(a);
    // over the target or at the edge of the screen
    const out = a === now ? outside() : a.edge > 0.5;
    a.edgeT = clamp(a.edgeT + (out ? dt : -dt) / T_EDGE, 0, 1); a.edge = smooth(a.edgeT);
    // arrived: it dips and pops, the outline stays lit; it comes back when the player leaves without having done it
    if (a === now) {
      const here = !!hushed || arrived(a);
      if (here && !a.here && on) {                          // (already there when the target came up, on the mat with the work before them: no pin at all, only the outline)
        if (a.phase === 'in' && a.age < 0.1) { a.here = true; a.phase = 'away'; a.age = 0; } else { a.here = true; go(a, hushed ? 'fold' : 'dip'); }
      }
      else if (!here && a.here && a.phase === 'away' && a.age > 0.6) { a.here = false; a.phase = 'in'; a.age = 0; a.sparkled = false; a.tilt = a.want = choose(a, true); a.vel = 0; }
    }

    let k = 1, gap = 0.36 * m, sx = 1, sy = 1, alpha = 1;
    if (a.phase === 'in') {
      k = Math.min(1, a.age / T_IN); const b = back(k); gap *= smooth(k); alpha = Math.min(1, k * 4); sy = b * (1 + 0.16 * Math.sin(k * Math.PI)); sx = b * (1 - 0.1 * Math.sin(k * Math.PI));
      if (k >= 1) { a.phase = 'on'; a.age = 0; a.hop = 0; }
    } else if (a.phase === 'on') {
      const w = (1 - Math.cos((a.age / 1.6) * Math.PI * 2)) / 2;
      gap += 0.1 * m * smooth(w);
      if (!calm()) {
        a.hop += dt;
        const h = a.hop - (HOP_EVERY - HOP);
        if (h > 0) {                                     // crouch, jump, land
          const u = h / HOP;
          if (u < 0.2) { const c = smooth(u / 0.2); sy = 1 - 0.13 * c; sx = 1 + 0.09 * c; gap -= 0.1 * m * c; }
          else if (u < 0.8) { const c = (u - 0.2) / 0.6, j = 4 * c * (1 - c), q = c < 0.4 ? 1 - smooth(c / 0.4) : 0; gap += 0.42 * m * j - 0.1 * m * q; sy = 1 + 0.09 * j - 0.13 * q; sx = 1 - 0.05 * j + 0.09 * q; }
          else { const c = Math.sin(((u - 0.8) / 0.2) * Math.PI); sy = 1 - 0.15 * c; sx = 1 + 0.1 * c; if (a.ripple < 0) a.ripple = 0; }
          if (u >= 1) a.hop = 0;
        }
      }
    } else if (a.phase === 'dip' || a.phase === 'pop') {
      k = Math.min(1, a.age / T_POP); const c = smooth(Math.min(1, k / 0.45));
      gap = a.g0 * (1 - c);
      if (k < 0.45) { sy = a.y0 + (0.76 - a.y0) * c; sx = a.x0 + (1.16 - a.x0) * c; } else { const e = (k - 0.45) / 0.55; sx = 1.16 + 0.12 * e; sy = 0.76 + 0.5 * e; alpha = 1 - e * e; if (!a.sparkled) { a.sparkled = true; if (!a.edge) ctx.fx.sparkle(v3.set(a.pos.x, a.up + 0.5, a.pos.z)); } }
      if (k >= 1) { alpha = 0; if (a.phase === 'dip') { a.phase = 'away'; a.age = 0; } else { off(a); return; } }
    } else if (a.phase === 'away') { alpha = 0; } else if (a.phase === 'sink' || a.phase === 'fold') {
      k = Math.min(1, a.age / T_SINK); const e = k * k; gap = a.g0 * (1 - smooth(k)); sx = a.x0 * (1 - e); sy = a.y0 * (1 - e); alpha = 1 - Math.max(0, k - 0.6) / 0.4;
      if (k >= 1) { if (a.phase === 'sink') { off(a); return; } a.phase = 'away'; a.age = 0; alpha = 0; }
    }
    // nothing of the interface may hide it when its target is under the head of the screen
    if (a === now && ghost && ghost.off && !ghost.shown) alpha = 0;

    a.gap = gap; a.sx = sx; a.sy = sy;

    // lean, and stand on what lies over the spot: both on soft springs, they never start or stop from one frame to the next
    if (a === now && on && boxT <= 0) a.want = choose(a, false);
    const f = -95 * angleDiff(a.want, a.tilt) - 18 * a.vel; a.vel += f * Math.min(dt, 0.03); a.tilt += a.vel * Math.min(dt, 0.03);
    a.liftV += (100 * (a.liftTo - a.lift) - 20 * a.liftV) * Math.min(dt, 0.03); a.lift += a.liftV * Math.min(dt, 0.03);
    const over = DOWN + a.tilt, len = gap + a.lift + ((a.zone?.pin?.up ?? 0) + PIN_TIP * sy) * R;
    p.x = a.pos.x; p.y = a.up + 0.05; p.z = a.pos.z; p.edge = a.edge;
    p.ox = -Math.cos(over) * len; p.oy = -Math.sin(over) * len;
    if (a === now && ghost && (ghost.shown || a.edge > 0)) { a.ex = ghost.x; a.ey = ghost.y;
      // (the target crosses the seat when it comes into the picture: on the way back the tip does not look at it any more)
      if (out || a.fresh) { const to = Math.atan2(ghost.sy - ghost.y, ghost.sx - ghost.x); a.dir = a.fresh ? to : a.dir + angleDiff(a.dir, to) * damp(12, dt); a.fresh = false; }
    }
    if (a.edge > 0) { p.ex = a.ex || 0; p.ey = a.ey || 0; const nod = a.phase === 'on' && !calm() ? 0.5 - 0.5 * Math.cos((a.age / 1.1) * Math.PI * 2) : 0; p.ex += Math.cos(a.dir) * nod * 4; p.ey += Math.sin(a.dir) * nod * 4; }
    // from "down at the spot" to "out over the edge": on the way it keeps to the side it has begun to turn to
    let w = angleDiff(over, a.dir || DOWN); if (a.edge > 0 && a.edge < 1) { if (w - a.swing > Math.PI) w -= Math.PI * 2; else if (a.swing - w > Math.PI) w += Math.PI * 2; } a.swing = w;
    p.dir = over + w * a.edge;
    p.r = R; p.sx = Math.max(0.01, sx); p.sy = Math.max(0.01, sy); p.alpha = alpha; p.icon = a.icon;

    // its shadow, the outline, the ripple
    const flat = 1 - a.edge, low = 1 - clamp(gap / (0.9 * m), 0, 0.75);
    floor.spot(a.i, a.pos.x, a.zone?.y ?? 0.03, a.pos.z, (0.3 + 0.2 * (1 - low)) * Math.min(1, sx), a.phase === 'away' ? 0 : 0.85 * low * alpha * flat);
    a.glow += ((on || a.phase === 'dip' || a.phase === 'away' || a.phase === 'fold') && hushed !== 'all' ? 1 - a.glow : -a.glow) * damp(a.phase === 'pop' || a.phase === 'sink' ? 14 : 8, dt);
    const z = floor.zones[a.i]; z.alpha = a.glow * (a.phase === 'away' ? 0.6 : 1);
    if (a.ripple >= 0) { a.ripple += dt / RIPPLE; if (a.ripple >= 1) a.ripple = -1; }
    const beat = a.ripple >= 0 ? Math.max(0, 1 - a.ripple * 1.6) : 0;
    z.ripple = Math.max(0, a.ripple); z.pulse = Math.max(beat, a.phase === 'on' ? 0.28 * (0.5 - 0.5 * Math.cos((a.age / 1.6) * Math.PI * 2)) : 0);
  }

  // ---- the trail
  function endTrail() { run.way = null; run.need = false; ways.drop(); }
  function lay(way, p) {
    run.slot ^= 1; run.way = way; run.i = 0; const w = onWay(way, p.x, p.z, run); run.prev = w.s; run.laid = w.s;
    floor.trail(run.slot, way, w.s); run.level = 0;
  }
  function moveTrail(dt) {
    const pl = ctx.player, body = pl.car || pl.vehicle || null, p = body?.pos || pl.pos;
    flow = calm() ? 0 : flow + dt * FLOW;
    // still, right way, wrong way
    const speed = body ? Math.abs(body.speed ?? pl.drive.dSpeed) : pl.speed;
    let goal = 0;
    if (tgt && now && !now.here) {
      const busy = pl.working || (!pl.onFoot && !body);
      if (ways.step()) { lay(ways.way, p); run.prog = 0; }
      if (run.way) {
        onWay(run.way, p.x, p.z, run);
        const v = dt > 0 ? (run.s - run.prev) / dt : 0; run.prev = run.s;
        run.prog += (v - run.prog) * damp(6, dt);
        const w = run.way, max = w.partial ? w.length - 14 : 1e9, lost = body ? 2.4 : 1.5;
        if ((run.off > lost || run.s > max) && clock - run.last > 0.5) { run.last = clock; if (ways.again(p)) lay(ways.way, p); else run.need = true; }
        // the chevrons in view move along with the player on a long way
        if (run.s - run.laid > 6 || run.s < run.laid - 0.1) { run.laid = Math.max(0, run.s - 0.5); floor.trail(run.slot, w, run.laid); }
      }
      if (busy) run.still = run.wrong = 0;
      else if (speed < 0.4) { run.still += dt; run.right = 0; }
      else if (run.way && run.prog > speed * 0.35) { run.right += dt; run.still = 0; run.wrong = 0; }
      else { run.wrong += dt; run.still = 0; run.right = 0; }
      if (run.still > WAIT || run.wrong > WAIT) run.lit = true;
      if (ways.state === 'none' && !run.way && clock - run.last > 2) run.need = true;                  // somebody stood in the way: look again
      if (run.need && ways.state !== 'busy' && clock - run.last > 0.5) {
        const t = tgt; run.need = false; run.last = clock;
        ways.seek(p, t.to || t.pos, { mode: t.mode, tail: t.tail, skip: t.skip || body, bounds: t.bounds });
      }
      if (run.lit && run.way) goal = run.right > 0.35 ? (body ? 0.62 : 0.36) : 1;      // (at the wheel, on dark streets that turn, it stays clearer than on foot)
    }
    const T = floor.trails[run.slot], O2 = floor.trails[run.slot ^ 1];
    run.level += (goal - run.level) * damp(goal > run.level ? 5 : 3.2, dt);
    T.alpha = run.way ? run.level : T.alpha * (1 - damp(9, dt));
    O2.alpha *= 1 - damp(9, dt); if (O2.alpha < 0.01) O2.alpha = 0;
    if (run.way) {
      const z = tgt?.zone, stop = tgt?.tail ? 0.2 : z ? Math.min(z.w, z.d) / 2 + 0.05 : 0.4, reach = townOpen() && run.way.length - run.s > 18 ? TOWN_REACH : (CHEVRONS - 2) * STEP - 6;
      T.at = run.s; T.end = Math.min(run.way.partial ? 1e9 : run.way.length - stop, run.s + reach);
    }
  }

  function update(dt) {
    clock += dt; boxT -= dt;
    if (next) {
      waitIn -= dt;
      const a = actors.find((x) => x.phase === 'off');
      if (waitIn <= 0 && a && !(actors[0].phase === 'in' || actors[1].phase === 'in')) enter(a, next);
    }
    if (now && tgt && ghost) ghost.setPos(v3.set(tgt.pos.x, tgt.up, tgt.pos.z));
    for (const a of actors) moveActor(a, dt);
    if (boxT <= 0) boxT = 0.2;
    moveTrail(dt);
    // free bays: a quiet green, the one the guide leads to has its own outline
    free.level += ((free.on ? 0.62 : 0) - free.level) * damp(6, dt);
    if (free.level > 0.01) for (let i = 0; i < 8; i++) {
      const b = i < free.n ? free.list[i] : null;
      if (b && free.on && !(tgt?.bay === b && now)) { const z = bayZone(b); q.x = b.x; q.y = 0.03; q.z = b.z + z.dz; q.w = z.w; q.d = z.d; q.r = z.r; floor.bay(i, q); } else if (free.on) floor.bay(i, null);
    }
    floor.bays.alpha = free.level; floor.bays.pulse = calm() ? 0.2 : 0.2 + 0.2 * Math.sin(clock * 2.4);
    pins.sync(viewSize.w, viewSize.h); floor.sync(flow);
  }
  return sys;
}
