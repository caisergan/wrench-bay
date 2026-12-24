// How a car moves, worked out only from what gameplay already gives: the speed and the change of the group's heading.
//   steer        front wheels, bicycle model: tan(angle) = yaw rate * wheelbase / speed, at most 32 degrees
//   pitch, roll  a damped spring pulled by braking / pulling away and by cornering; it overshoots a little and settles
//   brake, reverse   lamps
// Cars are also teleported, tweened onto lifts, turned by hand and skipped while far from the camera. So: a jump in place
// or heading that no car could drive counts as "put there" and moves nothing, long frames are cut into short steps, and
// dt = 0 changes nothing.
const MAX_STEER = 32 * Math.PI / 180;
const PITCH = 0.0055, PITCH_MAX = 0.047;     // rad per m/s2 of braking, limit
const ROLL = 0.0042, ROLL_MAX = 0.05;
const W0 = 12.5, ZETA = 0.42;                // spring: about 2 Hz, one visible overshoot
const SINK = 0.15;                           // share of the tilt that goes down: the other side rises, so no arch meets its tyre
const HOLD = 0.9;                            // brake lamps stay on this long after stopping

const clamp = (v, m) => (v > m ? m : v < -m ? -m : v);
const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export class Motion {
  constructor(s) {
    this.sway = s.sway ?? 1;       // a tall car leans less, or its roof would swing too far
    this.base = s.ax - s.axR; this.half = this.base / 2; this.wx = s.wx;
    this.steer = 0; this.pitch = 0; this.roll = 0; this.lift = 0; this.brake = false; this.reverse = false;
    this.vp = 0; this.vr = 0; this.v = 0; this.acc = 0; this.rate = 0; this.stopT = 9; this.first = true;
    this.x = 0; this.z = 0; this.yaw = 0;
  }
  /** p: group.position, yaw: group.rotation.y, still: engine off, on a lift or towed (springs rest, no lamps). */
  update(dt, speed, p, yaw, still = false) {
    let dYaw = wrap(yaw - this.yaw);
    const moved = Math.hypot(p.x - this.x, p.z - this.z);
    const jump = this.first || Math.abs(dYaw) > 0.45 || moved > 0.6 + Math.abs(speed) * dt * 2.5;
    this.x = p.x; this.z = p.z; this.yaw = yaw;
    if (!(dt > 0)) return;
    if (jump) { this.first = false; dYaw = 0; this.v = speed; this.acc = 0; this.rate = 0; }
    const d = Math.min(dt, 0.1);
    // speed as the body feels it: gameplay sets it in steps, a car has weight
    const v0 = this.v;
    this.v += clamp(speed - this.v, 15 * d);
    const k = 1 - Math.exp(-d * 14);
    this.acc += ((this.v - v0) / d - this.acc) * k;
    this.rate += (clamp(dYaw / d, 6) - this.rate) * k;
    // front wheels: only while rolling; standing still they stay where they were left
    const av = Math.abs(speed);
    if (av > 0.12 && !still) {
      const goal = clamp(Math.atan(this.rate * this.base / (Math.sign(speed) * Math.max(av, 0.5))), MAX_STEER);
      this.steer += clamp((goal - this.steer) * (1 - Math.exp(-d * 11)), 4.5 * d);
    } else if (still) this.steer += clamp(-this.steer, 2.5 * d);
    const tp = still ? 0 : clamp(-this.acc * PITCH, PITCH_MAX) * this.sway, tr = still ? 0 : clamp(this.rate * this.v * ROLL, ROLL_MAX) * this.sway;
    for (let n = Math.ceil(d / 0.017), h = d / n; n > 0; n--) {
      this.vp += ((tp - this.pitch) * W0 * W0 - 2 * ZETA * W0 * this.vp) * h; this.pitch += this.vp * h;
      this.vr += ((tr - this.roll) * W0 * W0 - 2 * ZETA * W0 * this.vr) * h; this.roll += this.vr * h;
    }
    if (Math.abs(this.pitch) > PITCH_MAX) { this.pitch = clamp(this.pitch, PITCH_MAX); this.vp *= 0.5; }
    if (Math.abs(this.roll) > ROLL_MAX) { this.roll = clamp(this.roll, ROLL_MAX); this.vr *= 0.5; }
    if (Math.abs(this.pitch) + Math.abs(this.roll) + Math.abs(this.vp) + Math.abs(this.vr) < 1e-4 && !tp && !tr) this.pitch = this.roll = this.vp = this.vr = 0;
    this.lift = (Math.abs(this.pitch) * this.half + Math.abs(this.roll) * this.wx) * (1 - SINK);
    // lamps
    this.stopT = av < 0.05 ? this.stopT + d : 0;
    this.reverse = !still && speed < -0.1;
    this.brake = !still && (av < 0.05 ? this.stopT < HOLD : this.v * this.acc < -1.6 * Math.abs(this.v) && av > 0.15);
  }
}
