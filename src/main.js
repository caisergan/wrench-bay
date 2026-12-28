// Fredoka (latin subset) is bundled rather than loaded from Google Fonts, so the iOS app looks right offline.
import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import { scene, start, onUpdate } from './core/engine.js';
import { load, save, refreshOffline } from './core/state.js';
import { events } from './core/events.js';
import { initPlatform, onLifecycle, hideSplash } from './core/platform.js';
import { suspendAudio, resumeAudio } from './ui/audio.js';
import { buildEnvironment } from './models/index.js';
import { initUI } from './ui/index.js';
import { devFlag, armDevGesture } from './dev/flag.js';

const params = new URLSearchParams(location.search);
/** How often in a row this tab had to load the page again because the game's code did not arrive. */
function tries(n) {
  const KEY = 'wrench-bay-reloads';
  try { if (n === undefined) return +sessionStorage.getItem(KEY) || 0; if (n) sessionStorage.setItem(KEY, n); else sessionStorage.removeItem(KEY); } catch { return 9; }
}
await initPlatform();   // iOS app: restores saves from native storage. No-op in the browser.
load();
// Dev tool (?dev, see src/dev/flag.js): loaded before the game so its balance overrides are in place first.
let dev = devFlag() ? await import('./dev/index.js') : null;
dev?.boot();
// Static world (owned by the environment agent). Built here so it shows even if gameplay fails to boot.
const env = buildEnvironment(scene);
onUpdate((dt, t) => env.update(dt, t));
initUI();       // HUD, labels, panels, title screen, audio
// ?nogame boots only the environment + UI (useful while working on those in isolation).
if (!params.has('nogame')) {
  try {
    const { initGame } = await import('./game/index.js');
    initGame();   // dynamic world + gameplay systems
    tries(0);
  } catch (err) {
    console.error('[wrench-bay] initGame failed', err);
    // The file did not arrive (a hiccup while loading): town and menus would show, but nothing would ever move. Load the page again;
    // asking for the same file once more does not help, Safari remembers that it failed. Twice at most, then stay as we are.
    if (err instanceof TypeError && /module/i.test(err.message) && tries() < 2) { tries(tries() + 1); location.reload(); }
  }
}
start();
requestAnimationFrame(() => requestAnimationFrame(hideSplash));
if (dev) dev.start();
else armDevGesture(async () => { dev = await import('./dev/index.js'); dev.boot(); dev.start({ announce: true }); });

// Leaving the game (iOS app to the background, browser tab hidden or closed): save now and pause the sound.
// Coming back: resume the sound and offer offline earnings if the crew was running the shop meanwhile.
onLifecycle({
  hidden() { save(); suspendAudio(); },
  visible() { resumeAudio(); if (refreshOffline()) events.emit('app:resume'); },
});
