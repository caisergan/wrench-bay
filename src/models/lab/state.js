// The lab's whole state lives in the URL: read it, change it, apply it to an asset.
import { POSES } from './registry.js';

/** Every key with its default. A key at its default is left out of the URL. Documented in tools/asset-check/README.md. */
export const DEFAULTS = {
  set: 'cars', id: '', color: '', cam: 'close', az: '', el: '', dist: '', spin: '', yaw: '0', mag: '1', ab: '', ui: '1', labels: '1', cols: '', y: '0', seed: '7',
  pause: '', rate: '1', t: '0',
  // cars
  p: '', tyre: 'flat', dirt: '0', foam: '0', tri: '', wet: '', mask: '', stripe: '', gloss: '', hazard: '', towed: '0', restore: '', shine: '', sweep: '', door: '', driver: '',
  drive: '', v: '4',
  // people
  pose: '', act: '', play: '', carry: '0', walk: '0', path: 'line', mood: '', look: '',
  // vehicles
  boom: '0', beacon: '', doors: '', ramp: '0',
};
/** Changing one of these builds the asset again (its setters cannot be undone). */
const REBUILD = ['set', 'id', 'color', 'seed', 'restore', 'sweep', 't', 'yaw', 'cols', 'drive', 'path'];

export function readState(search = location.search) {
  const q = new URLSearchParams(search), s = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (q.has(k)) s[k] = q.get(k);
  return s;
}
export function toQuery(s, extra = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...s, ...extra })) if (v !== '' && String(v) !== DEFAULTS[k]) q.set(k, v);
  return '?' + q.toString().replaceAll('%2B', '+').replaceAll('%2C', ',');
}
export const needsRebuild = (a, b) => REBUILD.some((k) => a[k] !== b[k]);
export const list = (v) => (v ? v.split(/[+ ,]/).filter(Boolean) : []);
export const hexOf = (v) => (v ? parseInt(v.replace('#', ''), 16) : null);

/** Bring an asset from state `a` (null = fresh) to state `b`. Calls only setters the asset has. */
export function applyState(M, asset, a, b) {
  const { api } = asset, ch = (...ks) => ks.some((k) => (a ? a[k] : DEFAULTS[k]) !== b[k]), call = (fn, ...x) => api[fn]?.(...x);
  asset.group.position.y = +b.y;
  if (asset.kind === 'car') {
    if (ch('tyre') || !a) call('setTyreStory', b.tyre);
    if (ch('p')) call('setProblems', list(b.p));
    if (ch('restore') && b.restore !== '') call('setRestore', +b.restore);
    if (ch('sweep') && b.sweep !== '') call('setColor', 0x3b82c4, +b.sweep);
    if (ch('dirt')) call('setDirt', +b.dirt);
    if (ch('foam', 'tri')) call('setFoam', +b.foam, { tri: !!b.tri });
    if (ch('wet')) call('setWet', !!b.wet);
    if (ch('mask')) call('setMasked', !!b.mask);
    if (ch('stripe')) call('setStripe', hexOf(b.stripe));
    if (ch('gloss')) { const g = list(b.gloss).map(Number); call('setGloss', g.length > 1 ? g : Array(4).fill(g[0] ?? 0.5)); }
    if (ch('hazard')) call('setHazard', !!b.hazard);
    if (ch('towed')) call('setTowed', +b.towed);
    if (ch('shine')) call('setShine', !!b.shine);
    if (ch('door')) for (const s of ['L', 'R']) call('setDoor', s, b.door.includes(s));
    if (ch('driver')) call('setDriver', hexOf(b.driver));
  } else if (asset.kind === 'person') {
    if (ch('pose')) for (const [n, set] of Object.entries(POSES)) set(api, list(b.pose).includes(n));
    if (ch('act')) call('setActivity', b.act || null);
    if (ch('mood')) call('setMood', b.mood || 'neutral');
    if (ch('carry')) {
      if (+b.carry > 0) call('setCarrying', true); else if (!list(b.pose).includes('carrying')) call('setCarrying', false);
      for (const c of [...api.carryAnchor.children]) if (c.userData.lab) c.removeFromParent();
      for (let i = 0; i < +b.carry; i++) { const p = M.P.createPart(['tire', 'oil', 'battery', 'engine'][i % 4]); p.position.y = i * M.P.PART_H; p.userData.lab = true; api.carryAnchor.add(p); }
    }
    if (ch('look')) {   // look=degrees to the person's left, or empty
      if (b.look === '') call('lookAt', null);
      else { const r = (+b.look * Math.PI) / 180 + asset.group.rotation.y; call('lookAt', asset.group.position.clone().add(new M.THREE.Vector3(Math.sin(r) * 3, 1.3, Math.cos(r) * 3))); }
    }
  } else if (asset.kind === 'vehicle') {
    if (ch('boom')) call('setBoom', +b.boom);
    if (ch('beacon')) { call('setBeacon', !!b.beacon); call('setSiren', !!b.beacon); }
    if (ch('doors')) call('setDoors', !!b.doors);
    if (ch('ramp')) call('setRamp', +b.ramp);
  }
}
/** Restart things that run out by themselves (shine, wet) or happen once (play). Returns seconds until the next time. */
export function fireOnce(asset, s) {
  const { api } = asset;
  if (asset.kind === 'car') { if (s.shine) api.setShine?.(true); if (s.wet) api.setWet?.(true); return 3; }
  if (asset.kind !== 'person' || !s.play) return 1;
  if (s.play === 'cheer' && !api.play) { api.cheer(); return 2; }
  if (s.play === 'cheer') api.cheer(); else if (api.play) return (api.play(s.play) || 1) + 1;
  return 2;
}

const ramp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
/** Speed (m/s) and turn rate (rad/s) at time t for the drive and walk modes. */
export function motionAt(kind, s, t) {
  if (kind === 'person') {
    const v = +s.walk;
    if (s.path === 'circle') return { v, w: v / 1.6 };
    if (s.path === 'stop') { const p = t % 4.5; return { v: p < 2.5 ? ramp(0, v, p / 0.35) : ramp(v, 0, (p - 2.5) / 0.3), w: 0 }; }
    return { v, w: 0 };
  }
  const v = +s.v;
  if (s.drive === 'straight') { const p = t % 7; return { v: p < 3.4 ? ramp(0, v, p / 1.4) : ramp(v, 0, (p - 3.4) / 0.9), w: 0 }; }
  if (s.drive === 'eight') { const u = Math.min(v, 3.2); return { v: ramp(0, u, t / 0.8), w: (Math.sin((t / 9) * Math.PI * 2) * u) / 3 }; }
  if (s.drive === 'reverse') { const p = t % 7, u = -Math.min(v, 2.4); return { v: p < 4 ? ramp(0, u, p / 0.8) : ramp(u, 0, (p - 4) / 0.6), w: p < 4 ? Math.sin((p / 4) * Math.PI) * 0.45 : 0 }; }
  return { v: 0, w: 0 };
}
