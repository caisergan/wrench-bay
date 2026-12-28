// A thumb that drives laps of the time trial (Node and browser). R = the module src/game/trial-lap.js. see: metres ahead it can see (a newcomer), Infinity = knows the way;
// lag: seconds late; slip: how far its direction is off (rad); gates: false = does not care for them; cars(): [{ x, z, v }] to go round.
/** Where such a thumb pushes the stick now (radians): aimer(R, rnd, { see, lag, slip, gates }) -> (dt, lap, pos, speed). */
export function aimer(R, rnd = Math.random, { see = Infinity, lag = 0.12, slip = 0.05, gates = true, cars = null } = {}) {
  let wob = 0, dodge = 0; const late = [];
  return (dt, L, pos, v) => {
    const s = L.s ?? 0, lat = L.lat;
      // where it wants to be a few metres on: on the way to the next gate it knows of, and set up for the one after it
      // knows it: the line that swings through all gates; a newcomer steers for a gate once it is in the picture, and stays in his lane until then
      const ahead = 1.6 + v * 0.17, run = L.run; let want = lat * 0.8; const m = run + ahead, list = R.GATES;
      if (gates) { let b = list.findIndex((x) => x.s > m); const g1 = list[b < 0 ? 0 : b], g0 = list[(b < 0 ? list.length : b) - 1] || list[list.length - 1], s1 = b < 0 ? g1.s + R.LENGTH : g1.s, s0 = b === 0 ? g0.s - R.LENGTH : g0.s, k = Math.min(1, Math.max(0, (m - s0 - 1) / Math.max(1, s1 - s0 - 3)));
        if (s1 - run < see) want = see === Infinity ? g0.lat + (g1.lat - g0.lat) * k * k * (3 - 2 * k) : lat + (g1.lat - lat) * Math.min(1, ahead / Math.max(0.5, s1 - run - 1.5)); else if (m - s0 < 1) want = g0.lat; } else want = 0.3;
if (cars) want = round(want, s, lat, v);
      const p = R.place(s + ahead, want); wob += (rnd() * 2 - 1) * slip * Math.sqrt(dt) * 9 - wob * dt * 3; const a = Math.atan2(p.x - pos.x, p.z - pos.z) + wob; late.push(a); const now = late[Math.max(0, late.length - 1 - Math.round(lag / dt))]; if (late.length > 60) late.shift();
    return now;
  };
  /** Somebody in the way: the lane with more room, as anybody would drive. */
  function round(want, s, lat, v) {
    const list = cars().map((c) => { const q = R.locate(c.x, c.z, s, 26); if (!q || q.d > 3) return null; const d = ((q.s - s + R.LENGTH * 1.5) % R.LENGTH) - R.LENGTH / 2; return { d, lat: q.lat, v: c.v || 0 }; }).filter((q) => q && q.d > -1.5 && q.d < 4 + Math.max(0, v - q.v) * 1.5 + 2);
    const clear = (l) => list.reduce((m, q) => (Math.abs(q.lat - l) < 1.75 ? Math.min(m, q.d) : m), 99), lanes = [want, dodge, 1.0, -1.0, -1.7, 1.7].map((l, i) => ({ l, m: clear(l) - i * 0.4 - Math.abs(l - lat) * 0.3 })); if (clear(want) > 90) { dodge = want; return want; } lanes.sort((a, b) => b.m - a.m); return (dodge = lanes[0].l);
  }
}
