// The real game world in plain Node: src/core/state.js, src/game/* and the models as they are, with stand-ins only for the
// renderer, the interface and the joystick. One world per process (the game keeps its state in modules).
//   const G = await bootGame(save)   save = a save object, the id of a dev tool preset, or null for a new game
//   G.step(seconds, dt = 1 / 30)     run the simulation
//   bootGame(save, { env: true })    with the real streets: crates, skips and lamps stand in the way (about a second more)
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

export const REPO = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const lib = (f) => new URL(f, import.meta.url).href;
const STUBS = {
  '/src/core/engine.js': lib('./stub-engine.mjs'),
  '/src/ui/index.js': lib('./stub-ui.mjs'),
  '/src/core/input.js': lib('./stub-input.mjs'),
  '/src/audio/index.js': lib('./stub-audio.mjs'),
};
registerHooks({
  resolve(spec, ctx, next) {
    const r = next(spec, ctx);
    for (const k in STUBS) if (r.url.endsWith(k)) return { ...r, url: STUBS[k], shortCircuit: true };
    return r;
  },
});

export const SAVE_KEY = 'wrench-bay-save-v1';
const store = new Map();
function shim() {
  if (globalThis.localStorage?.__wb) return;
  const c2d = new Proxy({}, {
    get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => c2d),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  const el = () => ({
    width: 1, height: 1, style: {}, dataset: {}, children: [], getContext: () => c2d, addEventListener() {}, removeEventListener() {}, append() {}, prepend() {},
    appendChild() {}, remove() {}, setAttribute() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 430, height: 932 }),
  });
  const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  def('localStorage', { __wb: true, getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
  def('location', { search: '?autoplay', href: 'http://localhost/', pathname: '/', reload() {} });
  def('document', { hidden: false, createElement: el, createElementNS: el, getElementById: () => null, documentElement: el(), body: el(), addEventListener() {}, fonts: null });
  def('window', globalThis);
  def('addEventListener', () => {});
  def('removeEventListener', () => {});
  def('Image', class { addEventListener() {} decode() { return Promise.resolve(); } });
  def('innerWidth', 430); def('innerHeight', 932); def('devicePixelRatio', 1);
  def('requestAnimationFrame', () => 0);
  // the game's autosave interval must not keep this process alive
  const every = globalThis.setInterval;
  def('setInterval', (...a) => { const t = every(...a); t.unref?.(); return t; });
}

export const src = (p) => import(pathToFileURL(join(REPO, 'src', p)).href);

/** The save a preset of the dev tool makes ('town', 'late', 'max' ...). */
export async function presetSave(id) {
  shim();
  const { PRESETS } = await src('dev/actions.js');
  const { state } = await src('core/state.js');
  const s = JSON.parse(JSON.stringify(state));
  PRESETS.find((p) => p.id === id).build(s);
  return s;
}

/** state.js, missions.js, config and events only (no world): for checks of saves, prices and goals. */
export async function bootCore(save = null) {
  shim();
  if (typeof save === 'string') save = await presetSave(save);
  if (save) store.set(SAVE_KEY, JSON.stringify(save));
  const [S, C, E] = await Promise.all([src('core/state.js'), src('config.js'), src('core/events.js')]);
  S.load();
  return { S, C, events: E.events, state: S.state, store };
}

let clock = 0, begun = null;                          // one world per process: a second one would run beside the first and both would write into the same state
export async function bootGame(save = null, { env = false } = {}) {
  if (begun) {
    const { S, state } = begun;
    if (typeof save === 'string') save = await presetSave(save);
    for (const k in state) delete state[k];
    if (save) store.set(SAVE_KEY, JSON.stringify(save)); else store.delete(SAVE_KEY);
    S.load(); window.__game.rebuild();
    return begun.view();
  }
  const core = await bootCore(save);
  if (env) { const { Scene } = await import('three'), { buildEnvironment } = await src('models/environment.js'); buildEnvironment(new Scene()); }
  const engine = await import(lib('./stub-engine.mjs'));
  const { stick } = await import(lib('./stub-input.mjs'));
  const { log } = await import(lib('./stub-ui.mjs'));
  const registry = await src('game/registry.js');
  const { initGame } = await src('game/index.js');
  initGame();
  const { findWay } = await src('game/way.js');
  const view = () => { const t0 = clock, G = {
    ...core, engine, stick, log, registry, findWay,
    get ctx() { return window.__game.world; },
    get game() { return window.__game; },
    get time() { return clock - t0; },
    /** Runs the simulation; every(dt) is called after each step (steer the player, collect numbers), true stops it. */
    step(seconds, dt = 1 / 30, every = null) {
      const n = Math.round(seconds / dt);
      for (let i = 0; i < n; i++) {
        clock += dt;
        for (const fn of engine.updaters) fn(dt, clock);
        globalThis.__watch?.look(G, dt);      // (the watchdog, watch.mjs: only with WATCH=1)
        if (every && every(dt) === true) break;
      }
    },
  }; return G; };
  begun = { ...core, view };
  return view();
}
