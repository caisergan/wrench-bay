// Play that does not exist yet, as a list of what will be called and when (names and events: docs/sound-overhaul/briefs/sound-4.md), sent through the real
// ctx.sfxAt of the running town. So names, loops, distances and the limit of 16 sounds are checked before the game itself calls them.
// One entry: [second, name, mine, extra, dx, dz, seconds]: dx, dz = metres from the player; with seconds it is a loop and extra(0..1) is asked every frame.
const say = (t, name, mine = true, extra = null, dx = 0, dz = 0) => [t, name, mine, extra, dx, dz];
const run = (t, sec, name, extra, mine = true, dx = 0, dz = 0) => [t, name, mine, extra, dx, dz, sec];
const ease = (u) => 1 - (1 - u) ** 1.7;

/** One pit stop: the crew takes the front wheels, the player the back, `slow` = how much longer than a good one. */
function stop(t, band, slow, row) {
  const L = [say(t, 'pit-ready', false, null, 2, -1), say(t + 2.2, 'pit-go')], z = t + 2.2, wheel = (a, mine, dx, k) => {
    L.push(say(a, 'pit-gun', mine, null, dx, -1), say(a + 0.85 * k, 'wheel-off', mine, null, dx, -1), say(a + 1.6 * k, 'wheel-drop', mine, null, dx, -0.5), say(a + 3 * k, 'wheel-on', mine, null, dx, -1), say(a + 3.5 * k, 'pit-gun', mine, null, dx, -1));
  };
  wheel(z + 0.5, true, 0, slow); wheel(z + 5 * slow, true, 1, slow); wheel(z + 0.8, false, 3.5, 1.35); wheel(z + 1.1, false, 5, 1.45); const end = z + 9.2 * slow;
  L.push(say(end, 'pit-done', true, { band })); if (row) L.push(say(end, 'pit-record')); L.push(say(end + 1.4, 'coin'), say(end + 1.5, 'coin'), say(end + 1.65, 'coin')); return L;
}
/** A tank: nozzle, fuel, and the round number (row) or not (0 = too early, -1 = clicked off by itself). */
function tank(t, sec, row) { const top = row > 0 ? 0.92 : row ? 1 : 0.6; return [say(t, 'pump-nozzle'), run(t + 0.9, sec, 'pump-flow', (u) => ({ fill: top * ease(u) })), say(t + 0.9 + sec, row > 0 ? 'pump-perfect' : 'pump-stop', true, { row }), say(t + 2 + sec, 'pump-nozzle')]; }

export const PLAYS = {
  // Quick-Fit, 60 s: a slow stop, a good one, a golden one with a new record; ordinary cars on the street
  pit: { place: 'quickfit', visit: 'quickfit', list: () => [...stop(1, 1, 1.45, false), ...stop(23, 2, 1.12, false), ...stop(41, 3, 0.9, true)] },
  // Pump & Go: three round numbers in a row light the globe; then too early, then clicked off; the attendant fills beside you
  pumps: { place: 'gas', visit: 'gas', list: () => [...tank(1, 4.2, 1), ...tank(9, 4.6, 2), ...tank(18, 4.2, 3), say(23.4, 'globe-on', false, null, -3, -3), run(24, 9, 'pump-flow', (u) => ({ fill: u }), false, 4, -4), ...tank(26, 2.4, 0), ...tank(33, 5.4, -1), say(33.2, 'pump-stop', false, null, 4, -4)] },
  // the quay: a cast, a bite, a fish; one that gets away; the golden one; a boot; the ferry comes in
  fishing: { place: 'quay', list: () => {
    const L = [], one = (t, wait, end, load) => { L.push(say(t, 'rod-cast'), say(t + 0.75, 'float-plop', false, null, 0, 4), say(t + wait, 'float-dip', false, { shy: true }, 0, 4), say(t + wait + 0.9, 'float-dip', false, null, 0, 4), say(t + wait + 1.3, 'rod-strike'), run(t + wait + 1.7, 3.4, 'reel', load)); const z = t + wait + 5.2; if (end === 'away') L.push(say(z, 'fish-away', false, null, 0, 3)); else L.push(say(z, 'fish-out', false, null, 0, 2), say(z + 1.1, end)); };
    one(1, 3.2, 'catch-new', (u) => ({ load: 0.4 + 0.35 * Math.sin(u * 12) })); one(13, 4, 'away', (u) => ({ load: u })); one(26, 3, 'catch-gold', (u) => ({ load: 0.75 + 0.25 * Math.sin(u * 17) })); one(38, 3.5, 'catch-odd', () => ({ load: 0.15 })); L.push(say(49, 'ferry-in', false, null, 6, 6)); return L; } },
  // a lap: three lights, the ghost, the line, gold and a record; a bus on the way
  trial: { place: 'street', street: true, list: () => [say(1, 'trial-light', false), say(2, 'trial-light', false), say(3, 'trial-light', false), say(4, 'trial-go', false), say(12, 'ghost-by', false, null, 2, 0), say(17, 'bus-stop', false, null, 6, 2), say(23, 'bus-go', false, null, 6, 2), say(26, 'ghost-by', false, null, -2, 0), say(30, 'trial-lap'), say(30.5, 'trial-medal', true, { band: 3 }), say(30.5, 'trial-record'), say(36, 'trial-medal', true, { band: 1 }), say(39, 'trial-medal', true, { band: 2 })] },
  // the cat, beside the garage's door
  cat: { place: 'yard', list: () => [say(1, 'cat-meow', false, null, 5, 0), say(4, 'cat-meow', false, null, 3, 0), say(7, 'cat-chirp', false, null, 1, 0), run(9, 7, 'cat-purr', () => null, false, 0.5, 0), ...Array.from({ length: 12 }, (_, i) => say(18 + i * 0.42, 'cat-eat', false, null, 1, 0)), say(25, 'cat-jump', false, null, 2, 0), say(25.6, 'cat-land', false, null, 3, 0), run(28, 8, 'cat-purr', () => null, false, 3, 0), say(37, 'cat-yawn', false, null, 3, 0), say(39, 'cat-land', false, null, 2, 0), say(41, 'cat-coin', false, null, 1, 0), say(44, 'cat-meow', false, null, 1, 0), say(47, 'cat-meow', false, null, 2, 0)] },
};
/** Plays a list in the running game: call every frame with the seconds since its start. */
export function createPlay(G, scene) {
  const list = PLAYS[scene].list().sort((a, b) => a[0] - b[0]); let i = 0; const on = [], S = (e, extra) => { const p = G.ctx.player.pos; G.ctx.sfxAt(e[1], { x: p.x + e[4], z: p.z + e[5] }, e[2], extra); };
  return (t) => {
    while (i < list.length && list[i][0] <= t) { const e = list[i++]; if (e[6]) on.push(e); else S(e, e[3]); }
    for (let k = on.length - 1; k >= 0; k--) { const e = on[k], u = (t - e[0]) / e[6]; if (u >= 1) on.splice(k, 1); else S(e, e[3](u)); }
  };
}
