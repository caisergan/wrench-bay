// The driving half of the motion check: cars, the tow truck, traffic.
import { corners, moved, brokenNode } from '../lib/track.mjs';
import { effectParts, keyOf } from '../lib/mesh.mjs';
import { findWheels, ofWheel } from '../lib/wheels.mjs';
import { hub, frame, steerAngle } from './tyres.mjs';
import { PROBLEMS, lenient } from '../../../src/models/lab/registry.js';

const DEG = 180 / Math.PI, cm = (m) => `${(m * 100).toFixed(1)} cm`;
const BODY = 1.5, SLACK = 0.004;      // m/s a body part may move against the car while driving
const MAX_STEER = (32 * Math.PI) / 180;
/** Two wheels, one behind the other (measured, not declared): it must lean into a bend, where everything else rolls outwards. */
const isBike = (wheels) => wheels.length === 2 && wheels.every((w) => w.side === 'C') && wheels[0].front !== wheels[1].front;
/** The lean that balances a two-wheeler in the tightest bend of route(), in radians. */
const BALANCE = Math.atan((2.6 * 0.8) / 9.8);

/** 20 s of driving: speed (m/s) and turn rate (rad/s, left positive) at time t. */
export function route(t) {
  const ramp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  if (t < 5) return { v: t < 2 ? ramp(0, 5, t / 1.6) : t < 3 ? 5 : ramp(5, 0, (t - 3) / 0.9), w: 0 };                  // pull away, brake, stand
  if (t < 13) return { v: ramp(0, 2.6, (t - 5) / 0.8), w: Math.sin(((t - 5) / 8) * Math.PI * 2) * 0.8 };                 // figure of eight
  if (t < 17) return { v: t < 13.8 ? ramp(2.6, 0, (t - 13) / 0.6) : ramp(0, -1.6, (t - 14) / 0.7), w: t < 14.5 ? 0 : 0.35 };   // reverse in a bend
  return { v: ramp(-1.6, 0, (t - 17) / 0.5), w: 0 };
}

export default function run(ctx) {
  const { kind, id } = ctx;
  if (id === 'ferry') return ferry(ctx);
  for (const fps of [60, 30]) drive(ctx, fps, 'healthy', () => {}, BODY);
  if (kind === 'car') {
    drive(ctx, 60, 'all problems', (c) => { c.setProblems(PROBLEMS); c.setTyreStory('flat'); }, 15);   // coughs and a slamming hood: only broken numbers and leaps
    calm(ctx);
  } else if (ctx.make().api.setBoom) {
    const a = ctx.make();
    a.api.setBeacon(true);
    for (let i = 0; i <= 120; i++) { a.api.setBoom(i / 120); a.update(1 / 60, 0); if (brokenNode(a.group)) { ctx.fail(`broken numbers at setBoom(${(i / 120).toFixed(2)})`); break; } }
  } else { const a = ctx.make(); a.api.setDoors(true); for (let i = 0; i < 90; i++) a.update(1 / 60, 0); if (brokenNode(a.group)) ctx.fail('broken numbers with its doors open'); }
  hitch(ctx);
}

function drive(ctx, fps, name, prepare, limit) {
  const a = ctx.make(), wheels = findWheels(a);
  if (!wheels.length) { ctx.fail('no rolling wheels found'); return; }
  for (const w of wheels) hub(w);
  prepare(lenient(a.api));
  for (let i = 0; i < 90; i++) a.update(1 / 60, 0);
  const fx = effectParts(a), dt = 1 / fps, g = a.group, body = (p) => !fx.has(keyOf(p)) && !ofWheel(p, wheels);
  let last = corners(a, body), worst = { d: 0 }, hub0 = wheels.map((w) => local(g, frame(w).c)), hubWorst = 0;
  let steer = 0, lastSteer = 0, steerJump = 0, wrongSteer = 0, pitch = { brake: 0, pull: 0 }, roll = 0, tick = 0;
  const rest = last;
  for (let t = 0; t < 20; t += dt) {
    const { v, w } = route(t);
    g.rotation.y += w * dt;
    g.position.x += Math.sin(g.rotation.y) * v * dt; g.position.z += Math.cos(g.rotation.y) * v * dt;
    const before = name === 'healthy' && fps === 60 && t > 2.1 && t < 2.9 ? spinOf(wheels[0]) : null;
    a.update(dt, v);
    if (brokenNode(g)) { ctx.fail(`broken numbers (NaN) after ${t.toFixed(1)} s of driving, ${name}, ${fps} fps`); return; }
    const now = corners(a, body), m = moved(last, now);
    if (m.d > worst.d) worst = { ...m, t };
    last = now;
    wheels.forEach((wh, i) => { const c = local(g, frame(wh).c), h = hub0[i]; hubWorst = Math.max(hubWorst, Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2])); hub0[i] = c; });
    if (before) { tick++; rollCheck(ctx, wheels[0], before, v * dt, tick); }
    const s = steerAngle(a, wheels);
    steerJump = Math.max(steerJump, Math.abs(s - lastSteer) / dt); lastSteer = s;
    steer = Math.max(steer, Math.abs(s));
    if (Math.abs(v) > 1 && Math.abs(w) > 0.3 && Math.abs(s) > 0.05 && Math.sign(s) !== Math.sign(w * v)) wrongSteer++;
    const at = attitude(rest, now);
    if (at && t > 3.1 && t < 3.8) pitch.brake = extreme(pitch.brake, at.pitch);
    if (at && t > 0.1 && t < 1.4) pitch.pull = extreme(pitch.pull, at.pitch);
    if (at && w > 0.6) roll = extreme(roll, at.roll);
  }
  const lim = limit * dt + SLACK;
  if (worst.d > lim) ctx.fail(`a body part jumps ${cm(worst.d)} in one frame at ${worst.t.toFixed(1)} s (${name}, ${fps} fps, limit ${cm(lim)})`);
  if (hubWorst > lim) ctx.fail(`a wheel jumps ${cm(hubWorst)} against the car in one frame (${name}, ${fps} fps)`);
  if (name !== 'healthy') return;
  if (steer > MAX_STEER + 0.02) ctx.fail(`front wheels steer ${(steer * DEG).toFixed(0)} degrees, the limit is 32`);
  if (wrongSteer > 3) ctx.fail(`front wheels point the wrong way in a bend (${wrongSteer} frames at ${fps} fps)`);
  if (steerJump > 6) ctx.fail(`steering snaps at ${(steerJump * DEG).toFixed(0)} degrees a second (${fps} fps)`);
  if (fps !== 60) return;
  ctx.info(`steers ${(steer * DEG).toFixed(0)} deg, nose ${deg(pitch.brake)} deg on braking and ${deg(pitch.pull)} on pulling away (+ = down), rolls ${deg(roll)} deg in a left bend (+ = to the right, outwards)`);
  if (steer > 0.05) {   // a car with the new motion must also lean the right way
    if (pitch.brake < -0.003) ctx.fail('the nose rises on braking, it should dip');
    if (pitch.pull > 0.003) ctx.fail('the nose dips on pulling away, it should rise');
    if (!isBike(wheels)) { if (roll < -0.003) ctx.fail('the body leans into the bend, a car rolls outwards'); }
    else if (roll > -BALANCE * 0.3) ctx.fail(`leans ${deg(-roll)} deg into the bend: a two-wheeler needs about ${deg(BALANCE)}, or it falls over`);
    else if (roll < -BALANCE * 1.5) ctx.fail(`leans ${deg(-roll)} deg into the bend, about ${deg(BALANCE)} would balance it`);
  }
}
const deg = (r) => (r * DEG).toFixed(1), extreme = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
const spinOf = (w) => frameSpin(w);
function frameSpin(w) { const e = w.spin[0].mesh.matrixWorld.elements; return [e[4], e[5], e[6]].map((x) => x / Math.hypot(e[4], e[5], e[6])); }
/** The wheel turns by distance / radius, whatever the frame. */
function rollCheck(ctx, w, before, dist, tick) {
  const now = frameSpin(w), turned = Math.acos(Math.max(-1, Math.min(1, before[0] * now[0] + before[1] * now[1] + before[2] * now[2])));
  w.rolled = (w.rolled ?? 0) + turned; w.dist = (w.dist ?? 0) + dist;
  if (tick === 40) { const r = w.dist / w.rolled; if (!(Math.abs(r - w.r) < 0.12 * w.r)) ctx.fail(`wheels do not roll with the ground: one turn covers ${(r * 2 * Math.PI).toFixed(2)} m, the tyre is ${(w.r * 2 * Math.PI).toFixed(2)} m round`); }
}
function local(g, c) {
  const e = g.matrixWorld.elements, d = [c[0] - e[12], c[1] - e[13], c[2] - e[14]];
  return [0, 4, 8].map((k) => e[k] * d[0] + e[k + 1] * d[1] + e[k + 2] * d[2]);
}
/** Pitch (+ = nose down) and roll (+ = down on the car's right, local -x) of the biggest body part against its rest pose. */
function attitude(rest, now) {
  let best = null, size = 0;
  for (const [k, c] of rest) { const l = c[23] - c[2]; if (now.has(k) && Math.abs(l) > size) { size = Math.abs(l); best = k; } }
  if (!best) return null;
  const a = rest.get(best), b = now.get(best), dy = (i) => b[i * 3 + 1] - a[i * 3 + 1];
  const lz = Math.hypot(b[4 * 3] - b[0], b[13] - b[1], b[14] - b[2]), lx = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
  return { pitch: -(dy(4) - dy(0)) / lz, roll: (dy(1) - dy(0)) / lx };
}

/** Nothing may twitch while standing, on a lift, on the hook, at dt = 0, or when gameplay moves the car by hand. */
function calm(ctx) {
  const setup = () => {
    const a = ctx.make(), wheels = findWheels(a);
    for (const w of wheels) hub(w);
    for (let i = 0; i < 90; i++) a.update(1 / 60, 0);
    const fx = effectParts(a);
    return { a, wheels, body: (p) => !fx.has(keyOf(p)) && !ofWheel(p, wheels) };
  };
  const swing = (name, limit, frames, step) => {
    const { a, wheels, body } = setup(), rest = corners(a, body);
    let d = 0, s = 0;
    for (let i = 0; i < frames; i++) { step(a, i); d = Math.max(d, moved(rest, corners(a, body)).d); s = Math.max(s, Math.abs(steerAngle(a, wheels))); }
    if (!(d <= limit)) ctx.fail(`${name}: the body moves ${cm(d)}, limit ${cm(limit)}`);
    if (s > 0.09) ctx.fail(`${name}: the front wheels swing ${(s * DEG).toFixed(0)} degrees`);
  };
  swing('standing still', 0.012, 240, (a) => a.update(1 / 60, 0));
  swing('raised on a lift', 0.012, 180, (a, i) => { a.group.position.y = 0.9 * Math.min(1, i / 60); a.update(1 / 60, 0); });
  swing('teleported while standing', 0.016, 90, (a, i) => { if (i === 5) { a.group.position.set(30, 0, -12); a.group.rotation.y = 2.4; } a.update(1 / 60, 0); });
  swing('turned round in place by a tween', 0.016, 90, (a, i) => { a.group.rotation.y = Math.PI * Math.min(1, i / 60); a.update(1 / 60, 0); });

  const { a, body } = setup();
  for (let i = 0; i < 40; i++) { a.group.position.z += 4 / 60; a.update(1 / 60, 4); }
  a.update(0, 4);
  const p0 = corners(a, body);
  for (let i = 0; i < 5; i++) a.update(0, 4);
  const d = moved(p0, corners(a, body)).d;
  if (!(d < 1e-5)) ctx.fail(`update(0) moves the body by ${cm(d)}: a paused car must not change`);
  const t = setup();
  lenient(t.a.api).setTowed(1); t.a.update(1 / 60, 0);
  const r0 = corners(t.a, t.body); let td = 0, ts = 0;
  for (let i = 0; i < 180; i++) { t.a.group.rotation.y += (Math.sin(i / 20) * 0.5) / 60; t.a.update(1 / 60, 3); td = Math.max(td, moved(r0, corners(t.a, t.body)).d); ts = Math.max(ts, Math.abs(steerAngle(t.a, t.wheels))); }
  if (td > 0.06) ctx.fail(`on the hook the body moves ${cm(td)}: a towed car stays calm`);
  if (ts > 0.09) ctx.fail(`on the hook the front wheels steer ${(ts * DEG).toFixed(0)} degrees: they rest in the cradles`);
}

/** Cars far from the camera get rare, long steps: dt = 0.25, also mixed into normal frames. */
function hitch(ctx) {
  const a = ctx.make(), wheels = findWheels(a), fx = effectParts(a), body = (p) => !fx.has(keyOf(p)) && !ofWheel(p, wheels), g = a.group;
  for (let i = 0; i < 90; i++) a.update(1 / 60, 0);
  const rest = corners(a, body);
  let d = 0;
  for (let t = 0, i = 0; t < 20; i++) {
    const dt = t < 10 || i % 30 === 0 ? 0.25 : 1 / 60, { v, w } = route(t);
    t += dt;
    g.rotation.y += w * dt; g.position.x += Math.sin(g.rotation.y) * v * dt; g.position.z += Math.cos(g.rotation.y) * v * dt;
    a.update(dt, v);
    if (brokenNode(g)) { ctx.fail('broken numbers (NaN) with dt = 0.25'); return; }
    d = Math.max(d, moved(rest, corners(a, body)).d);
  }
  // a two-wheeler's top also moves sideways by the lean it needs
  const top = Math.max(...[...rest.values()].flatMap((c) => c.filter((_, i) => i % 3 === 1))), limit = 0.12 + (isBike(wheels) ? top * Math.sin(BALANCE) : 0);
  if (d > limit) ctx.fail(`with dt = 0.25 the body swings ${cm(d)} from its rest pose, limit ${cm(limit)}`);
}

function ferry(ctx) {
  const a = ctx.make();
  for (const k of [0, 0.5, 1]) { a.api.setRamp(k); for (let i = 0; i < 300; i++) a.update(1 / 30); if (brokenNode(a.group)) { ctx.fail(`broken numbers at setRamp(${k})`); return; } }
}
