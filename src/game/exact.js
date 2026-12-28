// The rules of a ring one has to leave at the right moment: the perfect turn at a car (turn.js) and the exact fill at the pump (gas.js). Only the rules: what runs
// round, how it looks and what a hit brings is up to the two.
//   const zone = stretch(size, { from, end, late }, hard)   { from, to, late, hard, lost }: the bright stretch, somewhere between `from` and `end` (shares of the way round)
//   judge(zone, k)      somebody walks off with the ring at k: 'hit', 'early' (a try as well: from half way) or null (had something else to do)
//   passed(zone, k)     the stretch has gone by unused
/** late: share of the ring after its end that still counts: eye, thumb and screen are never quite on time. */
export function stretch(size, { from = 0.5, end = 0.95, late = 0 } = {}, hard = false) {
  const a = from + Math.random() * Math.max(0, end - from - size);
  return { from: a, to: a + size, late, hard, lost: false };
}
export const hits = (zone, k) => k >= zone.from - zone.late * 0.4 && k <= zone.to + zone.late;
export const judge = (zone, k) => (zone.lost ? null : hits(zone, k) ? 'hit' : k > 0.5 ? 'early' : null);
export const passed = (zone, k) => !zone.lost && k > zone.to + zone.late;
