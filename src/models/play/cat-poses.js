// How the garage cat holds itself: every state writes one flat list of channels as a function of time; cat.js blends the lists and turns them into
// bones. Angles in radians. Pitch (x) is positive with the nose going down, yaw (y) positive towards the cat's own left (+x), roll (z) positive
// when its left side goes up. Paws are placed on the ground in the cat's own space, the legs follow.
import { TAIL } from './cat-body.js';
import { clamp, lerp, ramp, smooth } from '../people/util.js';

const names = ['hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'lrx', 'lry', 'srx', 'sry', 'crx', 'cry', 'crz', 'nrx', 'nry', 'krx', 'kry', 'krz', 'nz', 'earLf', 'earRf', 'earLo', 'earRo', 'shut', 'breath', 'sh', 'duck', 'wide'];
for (let i = 0; i < TAIL; i++) names.push('tp' + i, 'ty' + i);
/** Paws: place on the ground (x, y, z), p = pitch of the paw (toes down +), m = tilt of the hind foot (heel down -). */
export const PAWS = ['FL', 'FR', 'HL', 'HR'];
for (const n of PAWS) for (const c of ['x', 'y', 'z', 'p', 'm']) names.push(n + c);
export const C = Object.fromEntries(names.map((n, i) => [n, i])), NC = names.length;
export const FOOT = PAWS.map((n) => C[n + 'x']);
/** Where the four paws stand at rest. */
export const STAND = [[0.066, 0, 0.128], [-0.066, 0, 0.128], [0.074, 0, -0.146], [-0.074, 0, -0.146]];

export const REST = new Float32Array(NC);
STAND.forEach((s, i) => { REST[FOOT[i]] = s[0]; REST[FOOT[i] + 1] = s[1]; REST[FOOT[i] + 2] = s[2]; });

const sin = Math.sin, TAU = Math.PI * 2;
/** The tail as a curve: root pitch (up +) and yaw, then how much each joint bends on, growing (or shrinking) by gp / gy towards the tip. */
export function tail(p, up, bend, gp = 0, yaw = 0, turn = 0, gy = 0) {
  for (let i = 0; i < TAIL; i++) { p[C.tp0 + i * 2] = i ? bend + gp * (i - 1) : up; p[C.ty0 + i * 2] = i ? turn + gy * (i - 1) : yaw; }
}
/** Lets a swing run down the tail like a whip. */
const swish = (p, t, amp, speed, lag = 0.55) => { for (let i = 0; i < TAIL; i++) p[C.ty0 + i * 2] += amp * (0.35 + 0.65 * (i / (TAIL - 1))) * sin(t * speed - i * lag); };
const foot = (p, i, x, y, z, pitch = 0, m = 0) => { const k = FOOT[i]; p[k] = x; p[k + 1] = y; p[k + 2] = z; p[k + 3] = pitch; p[k + 4] = m; };

// ---- the states: f(p, t, o). p starts as REST; o = { a, b }: slow random turns of the head, -1..1
function sitting(p) {
  p[C.hy] = -0.098; p[C.hz] = 0.035; p[C.hrx] = -0.86; p[C.lrx] = -0.1; p[C.srx] = 0.1; p[C.crx] = 0.16; p[C.nrx] = 0.34; p[C.krx] = 0.32; p[C.sh] = 1; p[C.duck] = 0.5; p[C.wide] = 1;
  foot(p, 0, 0.05, 0, 0.098); foot(p, 1, -0.05, 0, 0.098); foot(p, 2, 0.108, 0, 0.028, 0, -0.62); foot(p, 3, -0.108, 0, 0.028, 0, -0.62);
}
export const STATES = {
  stand(p, t, o) {
    p[C.hrz] = 0.02 * sin(t * 0.7); p[C.hy] = -0.004 + 0.002 * sin(t * 1.6); p[C.kry] = 0.28 * o.a; p[C.krx] = -0.06 + 0.08 * o.b;
    tail(p, 0.55 + 0.08 * sin(t * 0.8), 0.16, 0.05, 0.1 * sin(t * 0.6)); swish(p, t, 0.17, 1.9);
  },
  sit(p, t, o) {
    sitting(p); p[C.kry] = 0.42 * o.a; p[C.krx] += 0.08 * o.b;
    // the tail lies round to the front paws; only its tip taps
    tail(p, -0.9, 0.06, -0.02, -0.55, -0.42, -0.03); const k = 0.5 + 0.5 * sin(t * 0.55), tap = Math.max(0, sin(t * 2.6)) ** 3 * k; p[C.tp0 + 12] += 0.55 * tap; p[C.tp0 + 10] += 0.25 * tap;
  },
  /** Sits and looks up at somebody close in front; the tail stands behind it and sways. */
  lookUp(p, t, o) {
    sitting(p); p[C.hrx] = -0.9; p[C.nrx] = 0.06; p[C.krx] = 0.02 - 0.03 * sin(t * 1.3); p[C.krz] = 0.16 * sin(t * 0.7); p[C.kry] = 0.12 * o.a;
    tail(p, -0.86, 0.1, 0.045, -0.2, -0.1, -0.03); swish(p, t, 0.14, 2.3); p[C.earLf] = p[C.earRf] = 0.12;
  },
  /** Sits with one front paw up, licks it and draws it over its cheek. */
  lick(p, t) {
    sitting(p);
    const u = (t % 5.2) / 5.2, wash = ramp(u, 0.52, 0.6) * (1 - ramp(u, 0.92, 1)), s = sin(t * 7.4), rub = sin(((u - 0.56) / 0.36) * TAU * 2);
    p[C.nrx] = 0.44; p[C.krx] = lerp(0.62 + 0.1 * s, 0.4 + 0.1 * rub, wash); p[C.kry] = lerp(0.2, 0.34, wash); p[C.krz] = lerp(-0.12, -0.34 - 0.1 * rub, wash); p[C.crz] = -0.04;
    foot(p, 0, lerp(0.052, 0.1, wash), lerp(0.262 + 0.008 * s, 0.29 + 0.045 * rub, wash), lerp(0.262, 0.242 - 0.012 * rub, wash), lerp(-0.75, -0.95, wash));
    foot(p, 1, -0.036, 0, 0.105); p[C.shut] = 0.62 + 0.38 * wash; p[C.earLf] = 0.25 * wash;
    tail(p, -0.9, 0.06, -0.02, -0.55, -0.42, -0.03); swish(p, t, 0.03, 1.2);
  },
  /** Crouched at a bowl (its middle BOWL_AT ahead), the head going down and up in small bites. */
  eat(p, t) {
    const u = (t % 6.5) / 6.5, look = ramp(u, 0.84, 0.88) * (1 - ramp(u, 0.96, 1)), b = 0.5 + 0.5 * sin(t * 8.2), c = 0.5 + 0.5 * sin(t * 8.2 - 1);
    p[C.hy] = -0.04; p[C.hrx] = 0.1; p[C.srx] = 0.03; p[C.crx] = 0.06; p[C.nrx] = lerp(0.3, 0.0, look); p[C.krx] = lerp(0.2 + 0.09 * b, -0.05, look); p[C.kry] = 0.05 * sin(t * 0.9) + 0.4 * look * sin(t * 0.43); p[C.nz] = lerp(0.012 * c, 0, look);
    foot(p, 0, 0.078, 0, 0.15); foot(p, 1, -0.078, 0, 0.15); foot(p, 2, 0.092, 0, -0.1, 0, -0.3); foot(p, 3, -0.092, 0, -0.1, 0, -0.3);
    tail(p, -0.42, 0.13, 0.0, 0.12, 0.06, 0.02); swish(p, t, 0.1, 1.1); p[C.shut] = 0.45 * (1 - look); p[C.earLf] = p[C.earRf] = -0.1;
  },
  /** Curled up, nose on the tail. Breathes slowly (cat.js), an ear twitches now and then. */
  sleep(p, t) {
    p[C.hy] = -0.091; p[C.hx] = -0.11; p[C.hz] = 0.035; p[C.hry] = -0.62; p[C.hrz] = -0.2; p[C.lry] = 0.62; p[C.sry] = 0.66; p[C.cry] = 0.66; p[C.crx] = 0.1; p[C.crz] = -0.05; p[C.nry] = 0.62; p[C.nrx] = 0.42; p[C.kry] = 0.5; p[C.krx] = 0.16; p[C.krz] = -0.2; p[C.breath] = 1; p[C.shut] = 1; p[C.nz] = -0.004;
    foot(p, 0, 0.115, 0.0, -0.045, 0.1); foot(p, 1, 0.045, 0.005, -0.005, 0.1); foot(p, 2, 0.045, 0.0, -0.105, 0, -0.9); foot(p, 3, -0.035, 0.0, -0.095, 0, -0.9);
    tail(p, -0.62, 0.075, -0.012, -0.55, -0.47, 0.0); p[C.earLf] = p[C.earRf] = -0.15;
  },
  /** Being stroked: stands, pushes its back and head into the hand, tail straight up, eyes shut. The back stays at BACK. */
  enjoy(p, t) {
    const u = (t / 1.35) % 1, k = sin(u * TAU);
    p[C.hy] = 0.006 + 0.006 * k; p[C.hrx] = 0.05 * k; p[C.lrx] = -0.03; p[C.crx] = -0.04 * k; p[C.nrx] = -0.12; p[C.krx] = -0.1 + 0.1 * k; p[C.krz] = 0.18 * sin(t * 1.5); p[C.kry] = 0.12 * sin(t * 0.8); p[C.shut] = 1;
    // milk treading: the front paws take turns
    for (const [i, s] of [[0, 1], [1, -1]]) p[FOOT[i] + 1] = 0.02 * Math.max(0, s * sin(t * 3.1));
    tail(p, 1.35, 0.05, -0.02); swish(p, t, 0.08, 2.4); p[C.tp0 + 12] = -0.5; p[C.tp0 + 10] = -0.35;
  },
};
export const BACK = 0.3, BOWL_AT = 0.42;

// ---- one-shots: f(p, t) over DUR seconds, on top of REST; both ends are the standing cat
export const SHOTS = {
  /** The long stretch: front low and far out, rump high; then forward over the paws, one hind leg after the other drawn out long. */
  stretch: { dur: 4.2, f(p, t) {
    const a = ramp(t, 0.1, 0.9) * (1 - ramp(t, 1.75, 2.3)), b = ramp(t, 2.0, 2.6) * (1 - ramp(t, 3.7, 4.15)), hl = ramp(t, 2.25, 2.65) * (1 - ramp(t, 2.95, 3.25)), hr = ramp(t, 3.0, 3.35) * (1 - ramp(t, 3.65, 4.05)), q = 0.02 * sin(t * 21) * smooth((a - 0.9) * 10);
    p[C.hz] = -0.055 * a + 0.05 * b; p[C.hy] = 0.03 * a - 0.006 * b; p[C.hrx] = 0.52 * a - 0.08 * b; p[C.lrx] = 0.02 * a - 0.04 * b; p[C.srx] = -0.12 * a; p[C.crx] = -0.22 * a - 0.03 * b; p[C.nrx] = -0.24 * a - 0.12 * b; p[C.krx] = -0.2 * a - 0.12 * b; p[C.shut] = Math.max(a, b * 0.9); p[C.nz] = 0.015 * b;
    p[FOOT[0] + 2] += 0.125 * a + q; p[FOOT[1] + 2] += 0.105 * a - q; p[FOOT[0] + 1] = 0.035 * sin(Math.PI * clamp((t - 0.1) / 0.45, 0, 1)); p[FOOT[1] + 1] = 0.035 * sin(Math.PI * clamp((t - 0.4) / 0.45, 0, 1));
    if (t > 1.7) { p[FOOT[0] + 1] = 0.03 * sin(Math.PI * clamp((t - 1.75) / 0.4, 0, 1)); p[FOOT[1] + 1] = 0.03 * sin(Math.PI * clamp((t - 1.92) / 0.4, 0, 1)); }
    for (const [i, h] of [[2, hl], [3, hr]]) { p[FOOT[i] + 1] = 0.055 * h; p[FOOT[i] + 2] -= 0.15 * h; p[FOOT[i] + 3] = 1.25 * h; p[FOOT[i] + 4] = 0.95 * h; }
    tail(p, 0.55 + 0.75 * a - 0.35 * b, 0.16 + 0.04 * a - 0.08 * b, 0.05); swish(p, t, 0.17 * (1 - Math.max(a, b)), 1.9); p[C.earLf] = p[C.earRf] = -0.5 * a;
  } },
  /** Puts down what it carries in its mouth, gives it a small push with the nose and looks up. The coin lies there from COIN_DOWN on. */
  drop: { dur: 1.9, f(p, t) {
    const a = ramp(t, 0.05, 0.6) * (1 - ramp(t, 0.95, 1.5)), n = Math.max(0, sin((t - 0.72) * 14)) * (t > 0.72 && t < 0.95 ? 1 : 0), up = ramp(t, 1.25, 1.65) * (1 - ramp(t, 1.8, 1.9) * 0.4);
    p[C.hrx] = 0.14 * a; p[C.crx] = 0.17 * a; p[C.srx] = 0.05 * a; p[C.nrx] = 0.4 * a - 0.1 * up; p[C.krx] = -0.06 + 0.2 * a - 0.3 * up; p[C.nz] = 0.012 * n; p[C.hz] = 0.012 * a;
    tail(p, 0.55 + 0.5 * a, 0.16, 0.05); swish(p, t, 0.17, 1.9);
  } },
};
export const COIN_DOWN = 0.62;

/** Walk, trot and run in one: ph = 0..1 through one cycle, v m/s, w rad/s of turning (left +). Paws on the ground move exactly as the ground does. */
const smoothTo = (v, a, b) => ramp(v, a, b);
export function gaitOf(v) {
  const tr = smoothTo(v, 0.75, 1.5), ga = smoothTo(v, 2.6, 3.7);
  const duty = lerp(lerp(0.64, 0.46, tr), 0.3, ga), reach = lerp(lerp(0.2 + 0.08 * clamp(v / 0.7, 0, 1), 0.29, tr), 0.37, ga);     // reach = metres one paw stays under the moving body
  return { tr, ga, duty, stride: (reach / duty) * (1 + 0.24 * ga * clamp((v - 3.4) / 2, 0, 1)) };
}
export function go(p, ph, v, w, t) {
  const { tr, ga, duty, stride } = gaitOf(v), speed = Math.max(v, Math.abs(w) * 0.12, 0.05), T = stride / speed, Ts = T * duty;
  const offs = [lerp(lerp(0.25, 0.5, tr), 0.52, ga), lerp(lerp(0.75, 1.0, tr), 0.62, ga), 0, lerp(0.5, 0.1, ga)], lift = lerp(lerp(0.042, 0.055, tr), 0.075, ga);
  for (let i = 0; i < 4; i++) {
    const u = (((ph + offs[i]) % 1) + 1) % 1, s = STAND[i], k = FOOT[i], hind = i > 1; let q, y = 0, toe = 0, m = 0;
    if (u < duty) { q = u / duty - 0.5; const late = ramp(q, 0.18, 0.5); m = hind ? 0.45 * late : 0; toe = 0.0; }
    else { const a = (u - duty) / (1 - duty), e = a - (sin(a * TAU) / TAU) * (hind ? lerp(0.9, 1.3, tr) : 1.3); q = 0.5 - e; y = lift * (hind ? 0.5 : 1) * sin(Math.PI * a) ** 0.9 * (1 - 0.25 * a); toe = (hind ? 0.55 : 1) * sin(Math.PI * Math.min(1, a * 1.25)) - 0.35 * sin(Math.PI * clamp(a * 2 - 1, 0, 1)); m = hind ? 0.45 * (1 - ramp(a, 0.2, 0.7)) : 0; }
    // (the swing overshoots a little and draws the paw back before it touches down, so it does not land at the speed of the body)
    // through the stance the paw stays put while the body moves on (v) and turns (w)
    const tau = q * Ts, a = w * tau, c = Math.cos(a), n = sin(a), X = s[0] * (1 - 0.3 * Math.min(1, v / 1.2)) - 0.5 * v * w * tau * tau, Z = s[2] + ga * (hind ? 0.03 : 0.05) - v * tau * (1 - (a * a) / 6);
    p[k] = X * c - Z * n; p[k + 1] = y; p[k + 2] = Z * c + X * n; p[k + 3] = toe; p[k + 4] = m;
  }
  const A = ph * TAU, f = Math.min(1, v / 0.5), walk = (1 - tr) * f, run = ga;
  p[C.hy] = -0.012 * f - 0.012 * run + lerp(0.004 * sin(A * 2 + 0.6), 0.009 * sin(A * 2 + 1.2), tr) * f * (1 - run) + 0.024 * run * sin(A - 1.2);
  p[C.hry] = 0.075 * sin(A + 0.4) * f * (1 - run); p[C.lry] = -0.06 * sin(A + 0.4) * f * (1 - run); p[C.cry] = -0.075 * sin(A + 0.4) * f * (1 - run); p[C.hrz] = 0.05 * walk * sin(A - 0.3); p[C.crz] = -0.045 * walk * sin(A + 1.3);
  // running, the back folds and opens once per cycle
  const fold = run * sin(A + 0.5); p[C.hrx] = -0.24 * fold; p[C.lrx] = 0.2 * fold; p[C.srx] = 0.18 * fold; p[C.crx] = -0.08 * fold; p[C.nrx] = -0.02 - 0.04 * fold + 0.1 * run; p[C.krx] = 0.02 - 0.04 * fold;
  // the head stays quiet: it takes back what the trunk does
  p[C.kry] = 0.06 * sin(A + 0.4) * f * (1 - run); p[C.krz] = 0.03 * walk * sin(A + 1.3); p[C.nz] = 0.006 * walk * sin(A * 2) + 0.012 * run;
  const bend = clamp(w * 0.11, -0.3, 0.3); p[C.lry] += bend * 0.6; p[C.sry] += bend * 0.6; p[C.cry] += bend * 0.6; p[C.hry] -= bend * 0.7; p[C.nry] += bend * 0.8; p[C.kry] += bend * 0.7;
  // tail up with a hook at its tip (a friendly cat), level behind it when it runs
  tail(p, lerp(1.02 + 0.05 * sin(A * 2), 0.32 - 0.1 * fold, run), lerp(0.1, 0.04, run), lerp(0.02, 0.0, run)); p[C.tp0 + 10] -= 0.55 * (1 - run); p[C.tp0 + 12] -= 0.7 * (1 - run); swish(p, t, 0.1, 2.2); for (let i = 0; i < TAIL; i++) p[C.ty0 + i * 2] -= bend * 0.35 * run;
  return T;
}

/** A leap, u = 0..1 in the air (rise = height gained in m), and what comes before (crouch 0..1) and after it (land 0..1..0). */
export function leap(p, crouch, u, land, slope) {
  if (crouch > 0) {
    p[C.hy] = -0.075 * crouch; p[C.hz] = -0.045 * crouch; p[C.hrx] = -0.12 * crouch; p[C.crx] = 0.06 * crouch; p[C.nrx] = -0.2 * crouch; p[C.krx] = -0.3 * crouch;
    foot(p, 2, 0.08, 0, -0.09 * crouch - 0.146 * (1 - crouch), 0, -0.25 * crouch); foot(p, 3, -0.08, 0, -0.09 * crouch - 0.146 * (1 - crouch), 0, -0.25 * crouch); p[FOOT[0] + 2] += 0.012 * crouch; p[FOOT[1] + 2] += 0.012 * crouch;
    tail(p, 0.35, 0.05, 0.02);
  }
  if (u >= 0) {
    const open = 1 - ramp(u, 0.0, 0.42), down = ramp(u, 0.5, 0.95);                                       // hind legs long behind it, then drawn under; front paws tucked, then out ahead
    p[C.hrx] = -slope; p[C.lrx] = -0.1 * open + 0.16 * (1 - open) * (1 - down); p[C.srx] = 0.1 * (1 - open) * (1 - down); p[C.crx] = 0.05; p[C.nrx] = 0.1 + slope * 0.35; p[C.krx] = slope * 0.45;
    const s = sin(slope), c = Math.cos(slope), put = (i, x, y, z, a, m) => { const k = FOOT[i], Y = y - 0.21; p[k] = x; p[k + 1] = 0.21 + Y * c + (z + 0.14) * s; p[k + 2] = -0.14 + (z + 0.14) * c - Y * s; p[k + 3] = a - slope; p[k + 4] = m; };
    for (const [i, x] of [[0, 0.056], [1, -0.056]]) put(i, x, lerp(0.085, -0.005, down) + 0.03 * open, lerp(0.19, 0.2, down) + 0.05 * open, lerp(1.1, -0.1, down), 0);
    for (const [i, x] of [[2, 0.07], [3, -0.07]]) put(i, x, lerp(lerp(0.05, -0.03, open), 0.0, down), lerp(lerp(-0.12, -0.29, open), -0.1, down), lerp(0.2, 1.1, open) * (1 - down), lerp(0, 1.0, open) * (1 - down));
    tail(p, lerp(0.15, 0.75, down), 0.05, 0.02);
  }
  if (land > 0) { p[C.hy] = -0.06 * land; p[C.hrx] = 0.1 * land; p[C.crx] = 0.05 * land; p[C.nrx] = -0.1 * land; p[C.krx] = -0.06 * land; tail(p, 0.55 + 0.4 * land, 0.12, 0.05); }
}
