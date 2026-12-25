// Plays the baked sounds: buses with a limiter at the end, layered one-shots without back-to-back repeats, a limit of sounds at
// once with priorities, ducking, running loops and engines. Knows nothing about the game (src/audio/index.js is the game's side).
// Every call takes an optional time `t`, so the same code renders a mix offline (docs/sound-overhaul/mixdown.html).
import { createBank, noteFor } from './bank.js';
import { MADE } from './sounds.js';

const MASTER = -4.5;                                       // dB on everything
const MAX = 16;                                             // sounds at once, loops included
const BUSES = { ui: 1, player: 1, world: 0.8, ambience: 1, music: 1 };
const DUCKED = ['world', 'ambience', 'music'];
const PRIO = { big: 9, reward: 8, key: 7, alert: 6, action: 6, work: 5, often: 4, start: 4, voice: 5, engine: 3, step: 1, room: 0 };
const dB = (x) => 10 ** (x / 20);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** opts: { bank (default: loads its own), dest, log(entry), random } */
export function createPlayer(ctx, opts = {}) {
  const bank = opts.bank || createBank(), log = opts.log || null, random = opts.random || Math.random;
  // ---- buses -> duck -> scene (the world can be hushed) -> volume -> limiter -> soft edge -> out
  const node = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const edge = ctx.createWaveShaper(), n = 1025, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.75 ? a : 0.75 + 0.22 * Math.tanh((a - 0.75) / 0.22)); }
  edge.curve = curve; edge.connect(opts.dest || ctx.destination);
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
  const after = node(dB(-3.4 + MASTER), edge); lim.connect(after);          // a browser's compressor turns itself up by itself: turned back down here
  const volume = node(1, lim), scene = node(1, volume), duck = {}, bus = {};
  for (const k in BUSES) { const to = k === 'ui' ? volume : scene; if (DUCKED.includes(k)) duck[k] = node(1, to); bus[k] = node(BUSES[k], duck[k] || to); }

  const groups = [], loops = new Set(), lastV = {}; let serial = 0;
  const clock = (t) => t ?? ctx.currentTime;
  const alive = (t) => { for (let i = groups.length - 1; i >= 0; i--) if (groups[i].end <= t) groups.splice(i, 1); return groups.length + loops.size; };

  /** Room for one more? Takes the least important sound away if it matters no more than this one. */
  function room(prio, t, by) {
    if (alive(t) < MAX) return true;
    // what is missed least: a sound that has nearly rung out counts five steps less; among equals the one with the least still to come
    let w = null, wp = 0, wl = 0; for (const g of groups) { const left = (g.end - t) / (g.end - g.t), p = g.prio - (left < 0.3 ? 5 : 0), l = left * g.vol; if (!w || p < wp || (p === wp && l < wl)) { w = g; wp = p; wl = l; } }
    if (!w || wp > prio) return false;
    for (const s of w.nodes) { s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, 0.006); try { s.src.stop(t + 0.04); } catch { /* ended */ } }
    groups.splice(groups.indexOf(w), 1); player.stats.stolen++; log?.({ t, k: 'cut', name: w.name, by, left: +(w.end - t).toFixed(2), of: +(w.end - w.t).toFixed(2) });
    return true;
  }
  /** Away from the middle of the screen: quieter, duller (the highs die first with distance) and from its side. */
  function place(to, vol, pan) {
    const g = node(vol); let tail = g, f = null, p = null;
    if (vol < 0.999) { f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 15000 * vol * vol; f.Q.value = 0.5; tail.connect(f); tail = f; }
    if (pan && ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = pan; tail.connect(p); tail = p; }
    tail.connect(to); return g;
  }
  /** only: this one, or [first, how many]: not the one of last time again. */
  function variation(id, e, note, rnd, only) {
    if (note !== undefined && e.notes) return noteFor(e, note);
    if (typeof only === 'number') return { v: Math.min(only, e.v.length - 1), rate: 1 };
    if (only) { const [a, n] = only, key = id + a, k = (lastV[key] === undefined ? Math.floor(rnd() * n) : (lastV[key] + 1 + Math.floor(rnd() * (n - 1))) % n); lastV[key] = k; return { v: Math.min(a + k, e.v.length - 1), rate: 1 }; }
    let v = 0; if (e.v.length > 1) { v = Math.floor(rnd() * (e.v.length - 1)); if (v >= (lastV[id] ?? 99)) v++; if (v >= e.v.length) v = 0; lastV[id] = v; }
    return { v, rate: 1 };
  }
  function duckNow(by, dur, t) { for (const k of DUCKED) { const g = duck[k].gain; g.cancelScheduledValues(t); g.setTargetAtTime(dB(by), t, 0.03); g.setTargetAtTime(1, t + dur, 0.28); } }

  const player = {
    ctx, bank, volume, scene, bus, stats: { played: 0, dropped: 0, stolen: 0, most: 0, waiting: 0 },
    /** Is there a new sound for this name? */
    has: (name) => !!MADE[name],
    count: (t) => alive(clock(t)),
    /**
     * Play a sound by its game name. o: { vol 0..1 (distance), pan, bus, gain (dB), t, x (what is known about the cause) }.
     * Returns 'played', 'nothing' (meant to be silent), 'waiting' (not loaded yet) or 'dropped' (too much going on).
     */
    play(name, o = {}) {
      const def = MADE[name](o.x || {}), t = clock(o.t), vol = o.vol ?? 1; if (!def) return 'nothing';
      const parts = def.parts.filter((p) => bank.get(p.id)); if (!parts.length) { player.stats.waiting++; return 'waiting'; }
      const prio = (def.prio ?? Math.max(...parts.map((p) => PRIO[bank.data[p.id].cls]))) + ((def.bus || o.bus) === 'world' ? -2 : 0);
      if (!room(prio, t, name)) { player.stats.dropped++; log?.({ t, k: 'drop', name }); return 'dropped'; }
      const where = bus[def.bus || o.bus || 'player'], to = vol < 0.999 || o.pan ? place(where, vol, o.pan || 0) : where, nodes = [], used = [];
      let end = t, left = parts.length;
      for (const p of parts) {
        const e = bank.data[p.id], pick = variation(p.id, e, p.note, random, p.v), src = ctx.createBufferSource(), rate = pick.rate * (p.rate || 1) * (p.note === undefined && e.cls !== 'alert' && e.cls !== 'reward' && e.cls !== 'big' && e.cls !== 'key' ? 1 + (random() - 0.5) * 0.05 : 1);
        const [s, len] = e.v[pick.v], at = t + (p.at || 0), g = node(e.gain * dB((p.db || 0) + (o.gain || 0)), to);
        src.buffer = bank.get(p.id); src.playbackRate.value = rate; src.connect(g);
        src.start(at, s / e.rate, len / e.rate); end = Math.max(end, at + len / e.rate / rate);
        src.onended = () => { g.disconnect(); if (--left === 0 && to !== where) to.disconnect(); };
        nodes.push({ src, g }); used.push(`${p.id}${e.v.length > 1 ? '#' + pick.v : ''}`);
      }
      groups.push({ name, prio, vol, t, end, nodes }); player.stats.played++; player.stats.most = Math.max(player.stats.most, groups.length + loops.size);
      if (def.duck && (def.bus || o.bus) !== 'world') duckNow(def.duck[0], def.duck[1], t);
      log?.({ t, k: 'play', name, vol, pan: o.pan || 0, bus: def.bus || o.bus || 'player', gain: o.gain || 0, x: o.x, used });
      return 'played';
    },

    /** One baked loop that runs until stop(). o: { bus, vol, pan, rate, gain (dB), from (0..1 of the loop), fade, t }. null = no room or not loaded. */
    loop(id, o = {}) {
      const e = bank.data[id], b = bank.get(id), t = clock(o.t); if (!b) { player.stats.waiting++; return null; }
      if (!room(PRIO[e.cls] + (o.bus === 'player' ? 2 : 0), t, id)) { player.stats.dropped++; return null; }
      const [s, len] = e.v[0], g = node(0), f = ctx.createBiquadFilter(), src = ctx.createBufferSource(), base = e.gain * dB(o.gain || 0), now = { vol: -1, pan: -9, rate: -1, tone: -1 };
      f.type = 'lowpass'; f.Q.value = 0.5; src.buffer = b; src.loop = true; src.loopStart = s / e.rate; src.loopEnd = (s + len) / e.rate;
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; src.connect(g); g.connect(f); if (p) { f.connect(p); p.connect(bus[o.bus || 'world']); } else f.connect(bus[o.bus || 'world']);
      const h = {
        n: ++serial, id, on: true, vol: o.vol ?? 1,
        set({ vol = now.vol, pan = now.pan, rate = now.rate, tone = now.tone } = {}, at, tau = 0.05) {
          const q = clock(at); h.vol = vol; log?.({ t: q, k: 'set', n: h.n, vol, pan, rate, tone });
          if (Math.abs(vol - now.vol) > 0.01) { now.vol = vol; g.gain.setTargetAtTime(base * vol, q, tau); }
          const cut = Math.min(tone > 0 ? tone : 20000, 900 + 15000 * Math.min(1, vol) ** 2); if (Math.abs(cut - (now.cut || 0)) > 150) { now.cut = cut; f.frequency.setTargetAtTime(cut, q, tau); } now.tone = tone;
          if (p && Math.abs(pan - now.pan) > 0.02) { now.pan = pan; p.pan.setTargetAtTime(pan, q, tau); }
          if (Math.abs(rate - now.rate) > 0.003) { now.rate = rate; src.playbackRate.setTargetAtTime(rate, q, tau); }
        },
        stop(fade = 0.05, at) { if (!h.on) return; h.on = false; const q = clock(at); loops.delete(h); g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, fade / 3); src.stop(q + fade * 1.6 + 0.02); log?.({ t: q, k: 'stop', n: h.n, id, key: h.key }); },
      };
      now.rate = o.rate ?? 1; src.playbackRate.setValueAtTime(now.rate, t); now.pan = o.pan || 0; if (p) p.pan.setValueAtTime(now.pan, t); f.frequency.setValueAtTime(16000, t);
      g.gain.setValueAtTime(0, t); h.set({ vol: h.vol, tone: 0 }, t, (o.fade ?? 0.012) / 3);
      src.start(t, s / e.rate + (o.from || 0) * len / e.rate); src.onended = () => { g.disconnect(); f.disconnect(); p?.disconnect(); };
      loops.add(h); player.stats.most = Math.max(player.stats.most, groups.length + loops.size); h.key = o.key; log?.({ t, k: 'loop', n: h.n, id, o: { bus: o.bus, vol: h.vol, pan: o.pan, rate: o.rate, gain: o.gain, from: o.from, fade: o.fade, key: h.key } });
      return h;
    },

    /**
     * A running engine: three loops of one kind (idle, low, high), locked to the same turning crank and mixed by revs.
     * o: { bus, vol, pan, tune, tone (darker < 1 < brighter), valves (dB of the tappets on top, null = none), delay (s until it is heard: the starter runs first), t, key }.
     * set({ rpm 0..1 (idle .. top), load 0..1, vol, pan }); stop(). null = no room or not loaded.
     */
    engine(kind, o = {}) {
      const ids = ['idle', 'low', 'high'].map((s) => `engine_${kind}_${s}`), t = clock(o.t); if (!ids.every((id) => bank.get(id))) { player.stats.waiting++; return null; }
      if (!room(PRIO.engine + (o.bus === 'player' ? 4 : 0), t, kind)) { player.stats.dropped++; return null; }
      const E = ids.map((id) => bank.data[id]), rp = E.map((e) => e.rpm), tune = o.tune || 1, top = rp[2] * 1.18, lay = [], g = node(0), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, tone = o.tone || 1;
      f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.setValueAtTime(3000 * tone, t); g.connect(f); if (p) { f.connect(p); p.connect(bus[o.bus || 'world']); } else f.connect(bus[o.bus || 'world']);
      E.forEach((e, i) => { const s = ctx.createBufferSource(), k = node(i ? 0 : 1, g); s.buffer = bank.get(ids[i]); s.loop = true; s.loopStart = e.v[0][0] / e.rate; s.loopEnd = (e.v[0][0] + e.v[0][1]) / e.rate; s.playbackRate.setValueAtTime(rp[0] / rp[i] * tune, t); s.connect(k); s.start(t, e.v[0][0] / e.rate); lay.push({ s, k, g: e.gain }); });
      const tick = o.valves != null && bank.get('engine_valves') ? bank.data.engine_valves : null; let vs = null, vk = null;
      if (tick) { vs = ctx.createBufferSource(); vk = node(0, g); vs.buffer = bank.get('engine_valves'); vs.loop = true; vs.loopStart = tick.v[0][0] / tick.rate; vs.loopEnd = (tick.v[0][0] + tick.v[0][1]) / tick.rate; vs.connect(vk); vs.start(t, vs.loopStart); }
      lay[0].s.onended = () => { g.disconnect(); f.disconnect(); p?.disconnect(); };
      const now = { rpm: -1, load: -1, vol: -1, pan: -9 }, wake = t + (o.delay || 0);
      const h = {
        n: ++serial, kind, on: true, vol: o.vol ?? 1, key: o.key,
        set({ rpm = 0, load = 0.2, vol = h.vol, pan = 0 } = {}, at, tau = 0.045) {
          const q = clock(at); h.vol = vol; log?.({ t: q, k: 'set', n: h.n, rpm, load, vol, pan });
          if (Math.abs(rpm - now.rpm) > 0.004 || Math.abs(load - now.load) > 0.04) {
            now.rpm = rpm; now.load = load; const R = rp[0] * (top / rp[0]) ** clamp(rpm, 0, 1.05), x = Math.log(R / rp[0]) / Math.log(rp[1] / rp[0]), y = Math.log(R / rp[1]) / Math.log(rp[2] / rp[1]);
            const w = R < rp[1] ? [Math.cos(clamp(x, 0, 1) * Math.PI / 2), Math.sin(clamp(x, 0, 1) * Math.PI / 2), 0] : [0, Math.cos(clamp(y, 0, 1) * Math.PI / 2), Math.sin(clamp(y, 0, 1) * Math.PI / 2)];
            lay.forEach((l, i) => { l.s.playbackRate.setTargetAtTime(R / rp[i] * tune, q, tau); l.k.gain.setTargetAtTime(l.g * w[i], q, tau); });
            if (vs) { vs.playbackRate.setTargetAtTime(clamp(R / tick.rpm, 0.35, 2.4), q, tau); vk.gain.setTargetAtTime(tick.gain * dB(o.valves) * (1 - 0.45 * clamp(rpm, 0, 1)), q, tau); }
            f.frequency.setTargetAtTime(tone * (1300 + 5200 * load + 2500 * rpm) * (0.35 + 0.65 * Math.min(1, now.vol < 0 ? 1 : now.vol)), q, tau * 1.5);
          }
          const v = vol * (0.62 + 0.38 * load); if (Math.abs(v - now.vol) > 0.012) { now.vol = v; g.gain.setTargetAtTime(v * dB(o.gain || 0), Math.max(q, wake), q < wake ? 0.12 : tau); }
          if (p && Math.abs(pan - now.pan) > 0.02) { now.pan = pan; p.pan.setTargetAtTime(pan, q, tau); }
        },
        stop(fade = 0.18, at) { if (!h.on) return; h.on = false; const q = clock(at); loops.delete(h); g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, fade / 3); for (const l of lay) l.s.stop(q + fade * 1.6 + 0.02); vs?.stop(q + fade * 1.6 + 0.02); log?.({ t: q, k: 'stop', n: h.n, id: 'engine_' + kind, key: h.key }); },
      };
      lay.forEach((l) => l.k.gain.setValueAtTime(l === lay[0] ? l.g : 0, t)); if (p) p.pan.setValueAtTime(o.pan || 0, t);
      loops.add(h); player.stats.most = Math.max(player.stats.most, groups.length + loops.size); log?.({ t, k: 'engine', n: h.n, id: 'engine_' + kind, kind, o: { bus: o.bus, vol: h.vol, pan: o.pan, tune, tone, valves: o.valves ?? null, delay: o.delay, gain: o.gain, key: h.key } }); h.set({ vol: h.vol, pan: o.pan || 0 }, t);
      return h;
    },
    loops,
    /** Fade everything that belongs to the world out or in (the game stands still, a panel is open). */
    hush(on, t) { const q = clock(t); scene.gain.cancelScheduledValues(q); scene.gain.setTargetAtTime(on ? 0 : 1, q, on ? 0.06 : 0.12); },
    mute(on, t) { const q = clock(t); volume.gain.cancelScheduledValues(q); volume.gain.setTargetAtTime(on ? 0 : 1, q, 0.015); },
    stopLoops(fade) { for (const h of [...loops]) h.stop(fade); },
  };
  return player;
}
