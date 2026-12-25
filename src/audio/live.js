// Loops that something turns while they run: fuel by how full the tank is, the reel by how hard the fish pulls, the cat by nothing but its breath.
// Used by the game (src/game/soundscape.js) and by the listening page, so both sound the same.
//   const s = createLive(player, 'pump-flow', { bus, vol, pan, key }); s.set({ fill, vol, pan }, dt) every frame; s.stop()     null = no room or not loaded
const clamp = (x) => Math.max(0, Math.min(1, x)), ramp = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;

const KIND = {
  // the stream gets higher as the tank fills, like a bottle; near the end it thins out and the gulps come one by one
  'pump-flow': { id: 'pump_flow', stop: 0.06, start: () => ({ next: 0.05 }),
    set(s, h, o, dt, player) {
      const k = clamp(o.fill ?? 0), slow = ramp(k, 0.55, 1); h.set({ vol: o.vol * mix(1, 0.4, slow), pan: o.pan, rate: 0.82 * 1.62 ** k }, undefined, 0.08);
      if ((s.next -= dt) > 0) return; s.next = mix(0.16, 0.36, slow) * (0.85 + Math.random() * 0.3);
      player.play('pump-glug', { bus: o.bus, vol: o.vol, pan: o.pan, x: { fill: k } });
    } },
  // a hard pull makes the pawl slow, low and dull
  reel: { id: 'reel', stop: 0.05, set(s, h, o) { const k = clamp(o.load ?? 0.3); h.set({ vol: o.vol * mix(0.8, 1, k), pan: o.pan, rate: mix(1.28, 0.52, k ** 0.8), tone: mix(9000, 2600, k) }, undefined, 0.07); } },
  'cat-purr': { id: 'purr', stop: 0.45, fade: 0.6, set(s, h, o) { h.set({ vol: o.vol, pan: o.pan }, undefined, 0.15); } },
};
export const isLive = (name) => name in KIND;

export function createLive(player, name, o = {}) {
  const K = KIND[name], h = player.loop(K.id, { bus: o.bus, vol: o.vol, pan: o.pan, fade: K.fade, key: o.key }); if (!h) return null;
  const s = K.start?.() || {};
  return { get on() { return h.on; }, set(v, dt) { K.set(s, h, { bus: o.bus, vol: 1, pan: 0, ...v }, dt, player); }, stop(fade) { h.stop(fade ?? K.stop); } };
}
