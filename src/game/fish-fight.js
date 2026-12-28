// One fish on the hook (fishing.js): how near it is, how far the rod bends, when it runs. No drawing, no sound, so the check can play a thousand of them.
//   const f = createFight(FISHING.kinds.pike, { easy, seconds })      f.step(dt, pull 0..1) -> null | 'landed' | 'away'
//   Pull while it is calm: it comes nearer. When it runs, give it line: whoever goes on pulling bends the rod too far, and after `hold` seconds of that the
//   fish is gone. Letting go loses nothing. Pulling again just as it tires (0.5 s) is a heave: it comes a good bit nearer at once.
//   f.left 1..0, f.bend 0..1, f.strain 0..1 (1 = gone), f.phase 'calm' | 'sign' | 'run', f.runs, f.heave (a heave right now), f.on(event) 'sign' | 'run' | 'calm' | 'heave'
const rand = (r, rnd) => r[0] + (r[1] - r[0]) * rnd();
const SIGN = 0.32, TIRED = 0.5, GIVE = 0.35;      // seconds from the jerk to the run; how long after a run a pull is a heave; strain up to here still counts as having let go

export function createFight(K, { easy = false, absent = 14, len = K.len, rnd = Math.random, on = () => {} } = {}) {
  const runs = !!K.calm;                       // a boot does not run
  let phase = 'calm', t = runs ? 0.7 + rand(K.calm, rnd) * 0.6 : Infinity, pull = 0, bend = 0.5, strain = 0, left = 1, tired = 9, gave = false, burst = 0, idle = 0;
  const f = {
    runs: 0, time: 0, heaves: 0, get left() { return left; }, get bend() { return bend; }, get strain() { return strain; }, get phase() { return phase; }, get heave() { return burst > 0; }, get pull() { return pull; },
    step(dt, want) {
      f.time += dt; pull += (want - pull) * Math.min(1, 16 * dt); idle = want > 0.2 ? 0 : idle + dt; tired += dt; burst = Math.max(0, burst - dt);
      if ((t -= dt) <= 0) {
        if (phase === 'calm') { phase = 'sign'; t = easy ? SIGN * 1.6 : SIGN; on('sign'); }
        else if (phase === 'sign') { phase = 'run'; t = rand(K.run, rnd); gave = false; f.runs++; on('run'); }
        else { phase = 'calm'; t = rand(K.calm, rnd) * (left < 0.25 ? 1.5 : 1); tired = 0; on('calm'); }
      }
      const run = phase === 'run';
      if (run && want < 0.2 && strain < GIVE + 0.3) gave = true;
      if (tired < TIRED && gave && want > 0.4) { gave = false; burst = 0.4; f.heaves++; on('heave'); }
      // the rod: half bent by a pull, nearly round when it runs against it
      const goal = run ? 0.3 + pull * (0.5 + 0.2 * K.force) : 0.1 + pull * (0.34 + 0.2 * K.force) + (phase === 'sign' ? 0.12 : 0) + (burst > 0 ? 0.12 : 0);
      bend += (goal + strain * 0.14 - bend) * Math.min(1, 12 * dt);
      strain = run && pull > 0.5 ? Math.min(1, strain + dt / (K.hold ?? 9)) : Math.max(0, strain - dt * 1.5);
      left -= dt * pull * (run ? 0.18 : 1) / len + (burst > 0 ? dt * 0.24 : 0);
      if (left <= 0) return 'landed';
      if (strain >= 1 && !easy) return 'away';
      return idle > absent ? 'away' : null;
    },
  };
  return f;
}
