// The sound of the game: one audio context, the player, the old sounds for what has not been made again, mute, background.
// The interface and the game talk to it through src/ui/audio.js; the soundscape (src/game/soundscape.js) runs the loops.
import { createPlayer } from './player.js';
import { playOld } from './old.js';
import { MIN_GAP, RUN } from './sounds.js';

// ?soundtest (dev server only): everything plays into a dead end instead of the speakers, so it makes no noise whatever the sound setting
// says, and every sound lands in window.__sound.log with its cause.
const TEST = import.meta.env.DEV && new URLSearchParams(location.search).has('soundtest');
const log = TEST ? [] : null, push = (e) => { e.t = +e.t.toFixed(3); log.push(e); };

let ctx = null, player = null, dead = false, muted = false, resolver = null, beatT = 0, hushed = false;
const last = {}, run = {};

function ensure() {
  if (ctx || dead) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { dead = true; return null; }
  // iOS: play as "ambient" audio: obeys the silent switch and mixes with the player's own music.
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* ignore */ }
  if (TEST) {
    // nothing is ever connected to ctx.destination: the mix ends in a stream nobody listens to (Safari has no sinkId)
    try { ctx = new AC({ sinkId: { type: 'none' } }); } catch { ctx = new AC(); }
  } else ctx = new AC({ latencyHint: 'interactive' });
  player = createPlayer(ctx, TEST ? { log: push, dest: ctx.createMediaStreamDestination() } : {});
  player.mute(muted);
  setInterval(watch, 150);
  if (TEST) Object.assign(window.__sound = {}, { log, ctx, player, state });
  return ctx;
}
/** The world stands still when nobody calls beat() (pause, a full-screen panel, a crash): its loops must not go on. */
function watch() {
  const still = performance.now() - beatT > 400;
  if (still === hushed) return;
  hushed = still; player.hush(still);
  if (TEST) push({ t: ctx.currentTime, k: still ? 'hush' : 'wake' });
}
const state = () => ({ ctx: ctx?.state || 'none', loaded: player?.bank.loaded || 0, failed: player?.bank.failed || 0, done: !!player?.bank.done, ms: player?.bank.ms, bytes: player?.bank.bytes, decoded: player?.bank.decodedBytes, now: player?.count() || 0, stats: player?.stats, hushed, muted });
const silent = () => muted && !TEST;

export const audio = {
  TEST,
  get player() { return player; },
  /** From a tap: start the clock and, once, load the sounds in the background. */
  unlock() {
    const c = ensure(); if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    if (!silent()) player.bank.load(c);
  },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
  resume() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },
  setMuted(m) { muted = m; if (!player || TEST) return; player.mute(m); if (!m) player.bank.load(ctx); },
  /** Ready to make a sound now? */
  get live() { return !!ctx && ctx.state === 'running' && !silent(); },
  /** The soundscape calls this every frame the world moves. While it does not, whatever plays comes from the interface. */
  beat() { beatT = performance.now(); if (hushed) watch(); },
  /** fn(name, o) -> what is known about the cause ({ part, kind, streak ... }), or false: this sound has no place here. */
  setResolver(fn) { resolver = fn; },
  play(name, o) {
    const now = performance.now(), gap = MIN_GAP[name] || 30, vol = o?.vol ?? 1;
    if (vol < 0.02 || now - (last[name] || 0) < gap) return;
    const r = run[name] ||= { n: -1, at: 0 }; r.n = now - r.at < (RUN[name] || 0) ? r.n + 1 : 0; r.at = now; last[name] = now;
    if (silent() || !ensure()) return;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); if (ctx.state !== 'running') return; }
    if (TEST) push({ t: ctx.currentTime, k: 'call', name, vol, pan: o?.pan || 0 });
    try {
      const x = resolver ? resolver(name, o) : null; if (x === false) return;
      if (player.has(name)) player.play(name, { vol, pan: o?.pan || 0, bus: hushed ? 'ui' : o?.haptic === false ? 'world' : 'player', gain: x?.gain || 0, x: { ...x, run: r.n } });
      else { playOld(ctx, o ? player.scene : player.volume, name, { vol, pan: o?.pan || 0 }); if (TEST) push({ t: ctx.currentTime, k: 'old', name, vol, pan: o?.pan || 0 }); }
    } catch { /* a sound must never stop the game */ }
  },
};
