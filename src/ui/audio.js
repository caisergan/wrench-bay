// The interface's side of the sound (src/audio/): the setting, the haptics, and the two halves of a key press.
import { haptic, persist } from '../core/platform.js';
import { audio } from '../audio/index.js';
import { MIN_GAP } from '../audio/sounds.js';

const KEY = 'wrench-bay-sound';
// Read lazily: in the iOS app saved settings are restored into localStorage after this module loads.
let muted = null;
function readMuted() {
  if (muted === null) {
    try { muted = localStorage.getItem(KEY) === 'off'; } catch { muted = false; }
    audio.setMuted(muted);
  }
  return muted;
}

/** Call from a user gesture. */
export function unlockAudio() { readMuted(); audio.unlock(); }
/** Pause the audio clock while the game is in the background. */
export function suspendAudio() { audio.suspend(); }
/** Resume after suspendAudio(). If iOS still blocks it, the next tap resumes it (unlockAudio). */
export function resumeAudio() { audio.resume(); }

export const isMuted = () => readMuted();
export function setMuted(m) {
  muted = !!m;
  audio.setMuted(muted);
  const v = muted ? 'off' : 'on';
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  persist(KEY, v);
}

// ---- a key goes down and comes up again
let held = false, upAt = -1e9;
function keyClick() {
  if (window.event?.type === 'pointerdown') { held = true; return true; }
  // a panel that clicks again when the same tap arrives as a "click" event: the key has already made its two sounds
  return performance.now() - upAt > 120;
}
const release = () => { if (!held) return; held = false; upAt = performance.now(); audio.play('clickUp'); };
window.addEventListener('pointerup', release, { passive: true, capture: true });
window.addEventListener('pointercancel', () => { held = false; }, { passive: true, capture: true });

const lastHaptic = {};
/**
 * Play a sound effect and its haptic. In the world use ctx.sfxAt(name, pos, mine), which fills `o` in:
 * o.vol 0..1 (fades past the screen edge), o.pan -1..1 (left / right), o.haptic false = sound only.
 * Only what the player does may buzz the phone: staff, customers, traffic and piles filling pass haptic: false.
 */
export function sfx(name, o) {
  const now = performance.now();
  readMuted();
  // iOS app only; independent of the sound setting. Its own throttle, so a far-off mechanic's sound can't eat it.
  if (o?.haptic !== false && now - (lastHaptic[name] || 0) >= (MIN_GAP[name] || 30)) { lastHaptic[name] = now; haptic(name); }
  if (name === 'click' && !keyClick()) return;
  audio.play(name, o);
}
