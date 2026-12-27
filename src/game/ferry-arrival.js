// The second half of the voyage: the next town in the morning (ferry-voyage.js calls it when the mist has closed).
export function arrive(V) {
  let t = 0;
  return { update(ctx, dt) { t += dt; if (t > 1) V.end(); }, skip() { V.end(); } };
}
