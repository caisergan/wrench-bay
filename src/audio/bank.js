// The baked files (tools/sound/bake.mjs) and what the bank knows about them. Loads and decodes one after the other in the
// background; until a sound is there, get() is null and nothing plays.
import DATA from './bank.json';

const urls = import.meta.glob('./files/*.flac', { eager: true, query: '?url&no-inline', import: 'default' });
export const urlOf = (id) => urls[`./files/${id}.flac`];
export const entries = DATA;

// ---- notes: steps on the D major pentatonic scale, 0 = D5
const SEMI = { D: 2, E: 4, 'F#': 6, A: 9, B: 11 }, SCALE = [0, 2, 4, 7, 9];
const midi = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 12 * (+m[2] + 1) + SEMI[m[1]]; };
const stepMidi = (s) => 74 + 12 * Math.floor(s / 5) + SCALE[((s % 5) + 5) % 5];
/** The baked note nearest to a step, and how much faster to play it. */
export function noteFor(entry, step) {
  const want = stepMidi(step); let best = 0, d = 99;
  entry.notes.forEach((n, i) => { const k = Math.abs(midi(n) - want); if (k < d) { d = k; best = i; } });
  return { v: best, rate: 2 ** ((want - midi(entry.notes[best])) / 12) };
}

// first what a finger or a foot causes, then the garage, the engines and the air last
const FIRST = ['click', 'click_up', 'step', 'tap', 'kalimba', 'seat', 'paper', 'coin', 'riffle', 'pay', 'tok', 'marimba', 'glock', 'done', 'unlock', 'upgrade', 'error', 'lift', 'onlift', 'work', 'start', 'honk', 'engine', 'tyres', 'bell', 'fault', 'clock', 'nope', 'trash', 'winch', 'voice', 'wash', 'booth', 'slide', 'suit', 'hall'];
const rank = (id) => { const i = FIRST.findIndex((f) => id.startsWith(f)); return i < 0 ? 99 : i; };

export function createBank() {
  const bufs = {}, bank = {
    data: DATA, loaded: 0, failed: 0, bytes: 0, decodedBytes: 0, done: false, ms: 0, started: null,
    get: (id) => bufs[id] || null,
    /** Load everything (once). Resolves when finished; never rejects. */
    load(ctx) { return (bank.started ??= run(ctx)); },
  };
  async function decode(ctx, data, rate) {
    // decoded at the rate of the file: a third less memory, and a loop keeps its exact length. Browsers that refuse get the usual way.
    try { const off = new OfflineAudioContext(1, 1, rate); return await off.decodeAudioData(data.slice(0)); } catch { return ctx.decodeAudioData(data); }
  }
  async function run(ctx) {
    const t0 = performance.now(), ids = Object.keys(DATA).sort((a, b) => rank(a) - rank(b));
    let next = 0;
    const worker = async () => {
      while (next < ids.length) {
        const id = ids[next++];
        try {
          const r = await fetch(urlOf(id)); if (!r.ok) throw new Error(r.status);
          const data = await r.arrayBuffer(); bank.bytes += data.byteLength;
          const b = await decode(ctx, data, DATA[id].rate); bufs[id] = b; bank.loaded++; bank.decodedBytes += b.length * b.numberOfChannels * 4;
        } catch { bank.failed++; }     // that sound stays silent
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    bank.done = true; bank.ms = Math.round(performance.now() - t0);
    return bank;
  }
  return bank;
}
