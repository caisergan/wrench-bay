// Runs checks on one asset. A check is { id, kinds, run(ctx), sample?(asset, M), whole? }; ctx.make() builds a fresh copy.
import { SETS, kindOf, groupOf, createAsset, withRandom, seeded } from '../../../src/models/lab/registry.js';

/** All assets of a group or set ('cars', 'people', 'vehicles', 'town', ...; null = everything), or only some ids / sets. */
export function assetList(M, group = null, only = null) {
  const all = [];
  for (const set of Object.keys(SETS)) if (!group || group === set || group === groupOf(set)) for (const id of SETS[set].ids(M)) all.push({ set, id, kind: kindOf(set) });
  if (!only) return all;
  // a word is an id, a set, or the start of ids ('mechanic' = mechanic-0, -1, -2)
  return all.filter((a) => only.some((o) => (all.some((b) => b.id === o) ? a.id === o : a.set === o || a.id.startsWith(o + '-'))));
}
export const groups = () => [...new Set(Object.keys(SETS).flatMap((s) => [groupOf(s), s]))];
export const baseOf = (baseline, as) => {
  const b = baseline?.assets?.[as.id];
  if (!b) return null;
  return { ...baseline.kinds?.[as.kind], ...b };
};
/** Findings of some checks on one asset. `make` may be given to test something that is not in the game (self-test). */
export async function runAsset(M, baseline, as, checks, { all = false, make = null, base = null } = {}) {
  const findings = [], ran = [];
  for (const c of checks) {
    if (!c.run || !c.kinds.includes(as.kind)) continue;
    if (!all && c.sample && !c.sample(as, M)) continue;
    ran.push(c.id);
    const add = (level) => (msg) => findings.push({ level, check: c.id, asset: as.id, msg });
    const ctx = {
      M, kind: as.kind, set: as.set, id: as.id, entry: SETS[as.set] ?? null, base: base ?? baseOf(baseline, as), fail: add('fail'), warn: add('warn'), info: add('info'),
      make: make ?? ((o) => withRandom(seeded(7), () => createAsset(M, as.set, as.id, o))),
    };
    // the models roll dice while they run: the same dice every time, so a finding can be reproduced
    const orig = Math.random;
    Math.random = seeded(11);
    try { await c.run(ctx); } catch (e) { ctx.fail(`crashed: ${String(e.stack ?? e).split('\n').slice(0, 3).join(' | ')}`); } finally { Math.random = orig; }
  }
  return { findings, ran };
}
