// Runs in the page before the game (views.mjs puts it there). Makes a run repeatable: a seeded Math.random, a clock that only moves when
// the script pumps frames, and a ledger of what the game puts on the graphics card. window.__perf = the handle probe.js works with.
(() => {
  const real = { now: performance.now.bind(performance), raf: window.requestAnimationFrame.bind(window), date: Date.now.bind(Date) };
  const P = (window.__perf = { real, t: 1000, queue: [], errors: [], gl: { tex: new Map(), buf: new Map(), rb: new Map(), programs: 0 } });
  let a = 12345;
  P.seed = (s) => { a = s; };
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let u = 1; P.uuid = () => { u = (u * 48271) % 2147483647; return u / 2147483647; };
  const DAY = Date.UTC(2026, 11, 20, 10);
  performance.now = () => P.t;
  Date.now = () => DAY + Math.round(P.t);
  let id = 0;
  window.requestAnimationFrame = (fn) => { P.queue.push([++id, fn]); return id; };
  window.cancelAnimationFrame = (n) => { P.queue = P.queue.filter((q) => q[0] !== n); };
  // timers: the browser's own while the game loads, then on the pumped clock as well (P.timers = [] switches them over)
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ct = window.clearTimeout.bind(window), every = [];
  P.wait = (ms) => new Promise((ok) => st(ok, ms));
  let tid = 1e9; const later = (fn, ms, rep, a) => { P.timers.push({ id: ++tid, at: P.t + Math.max(1, ms || 0), rep, fn, a }); return tid; };
  window.setTimeout = (fn, ms, ...a) => (P.timers ? later(fn, ms, 0, a) : st(fn, ms, ...a));
  window.setInterval = (fn, ms, ...a) => { if (P.timers) return later(fn, ms, ms, a); const n = si(fn, ms, ...a); every.push({ n, fn, ms, a }); return n; };
  window.clearTimeout = window.clearInterval = (n) => { if (n > 1e9) P.timers = P.timers.filter((q) => q.id !== n); else { ct(n); const i = every.findIndex((q) => q.n === n); if (i >= 0) every.splice(i, 1); } };
  P.takeTimers = () => { P.timers = []; for (const q of every.splice(0)) { ct(q.n); later(q.fn, q.ms, q.ms, q.a); } };
  const due = () => { if (!P.timers) return; for (const q of P.timers.filter((x) => x.at <= P.t).sort((x, y) => x.at - y.at)) { if (q.rep) q.at += q.rep; else P.timers = P.timers.filter((x) => x !== q); if (typeof q.fn === 'function') q.fn(...q.a); } };
  /** One frame of 1/60 s: runs what waits for it. Returns the real time it took (ms). */
  P.step = 1000 / 60;
  P.pump = () => { P.t += P.step; const q = P.queue; P.queue = []; const t0 = real.now(); due(); for (const [, fn] of q) { try { fn(P.t); } catch (e) { if (P.errors.length < 5) P.errors.push(String(e?.stack || e).slice(0, 300)); } } return real.now() - t0; };

  // ---- who made a mesh (views.mjs --census): three sets isMesh in the constructor, that is the moment to note the way there
  if (window.__perfTrace) for (const k of ['isMesh', 'isPoints', 'isSprite']) Object.defineProperty(Object.prototype, k, { configurable: true, get() { return undefined; }, set(v) { Object.defineProperty(this, k, { value: v, writable: true, configurable: true, enumerable: true }); const lim = Error.stackTraceLimit; Error.stackTraceLimit = 14; this.__by = new Error(); Error.stackTraceLimit = lim; } });
  // ... and who made what lies on the card (long.mjs --who): every texture and geometry, kept; three listens for the dispose of whatever it has sent there
  if (window.__perfTrace) { P.made = []; for (const k of ['isTexture', 'isBufferGeometry']) Object.defineProperty(Object.prototype, k, { configurable: true, get() { return undefined; }, set(v) { Object.defineProperty(this, k, { value: v, writable: true, configurable: true, enumerable: true }); const lim = Error.stackTraceLimit; Error.stackTraceLimit = 16; this.__by = new Error(); Error.stackTraceLimit = lim; P.made.push(this); } }); }
  P.onCard = () => P.made.filter((o) => o._listeners?.dispose?.length);
  P.by = (o) => { const out = []; for (const l of String(o.__by?.stack ?? '').split('\n')) { const m = /at (?:new )?(?:Object\.)?([\w$.<>]*) ?\(?.*\/src\/([\w/.-]+\.js)/.exec(l); if (m) { const f = m[2].replace(/^models\//, ''); if (out.at(-1)?.f !== f) out.push({ f, n: m[1] }); } } return out.slice(0, 4).map((q) => q.f + ':' + (q.n || '?')).join(' < '); };

  // ---- what lies on the graphics card
  const G = WebGL2RenderingContext.prototype, C = WebGL2RenderingContext, wrap = (n, f) => { const o = G[n]; G[n] = function (...r) { f(this, r); return o.apply(this, r); }; };
  const bytes = (f) => ({ [C.RGBA8]: 4, [C.SRGB8_ALPHA8]: 4, [C.RGBA16F]: 8, [C.RGBA32F]: 16, [C.RG16F]: 4, [C.R16F]: 2, [C.R32F]: 4, [C.RG32F]: 8, [C.R8]: 1, [C.RG8]: 2, [C.DEPTH_COMPONENT24]: 4, [C.DEPTH_COMPONENT32F]: 4, [C.DEPTH24_STENCIL8]: 4, [C.DEPTH_COMPONENT16]: 2, [C.RED]: 1, [C.R11F_G11F_B10F]: 4 }[f] ?? 4);
  const at = {}, buf = {};
  let unit = 0, rb = null;
  wrap('activeTexture', (_, [u]) => { unit = u; });
  wrap('bindTexture', (_, [t, x]) => { at[unit + ':' + t] = x; });
  const tkey = (t) => unit + ':' + (t >= C.TEXTURE_CUBE_MAP_POSITIVE_X && t <= C.TEXTURE_CUBE_MAP_NEGATIVE_Z ? C.TEXTURE_CUBE_MAP : t);
  const put = (t, w, h, d, levels, f) => { const x = at[tkey(t)]; if (x) P.gl.tex.set(x, { w, h, d, n: Math.round(w * h * d * bytes(f) * (levels > 1 ? 4 / 3 : 1)) }); };
  wrap('texStorage2D', (_, [t, l, f, w, h]) => put(t, w, h, t === C.TEXTURE_CUBE_MAP ? 6 : 1, l, f));
  wrap('texStorage3D', (_, [t, l, f, w, h, d]) => put(t, w, h, d, l, f));
  wrap('texImage2D', (_, r) => { if (r[1] !== 0) return; const s = r.length > 6 ? null : r[5]; put(r[0], s ? s.width : r[3], s ? s.height : r[4], 1, 1, r[2]); });
  wrap('generateMipmap', (_, [t]) => { const x = P.gl.tex.get(at[tkey(t)]); if (x && !x.mip) { x.mip = 1; } });
  wrap('deleteTexture', (_, [x]) => P.gl.tex.delete(x));
  wrap('bindBuffer', (_, [t, b]) => { buf[t] = b; });
  wrap('bufferData', (_, [t, d]) => { if (buf[t]) P.gl.buf.set(buf[t], typeof d === 'number' ? d : d?.byteLength ?? 0); });
  wrap('deleteBuffer', (_, [b]) => P.gl.buf.delete(b));
  wrap('bindRenderbuffer', (_, [, b]) => { rb = b; });
  wrap('renderbufferStorageMultisample', (_, [, s, f, w, h]) => { if (rb) P.gl.rb.set(rb, w * h * bytes(f) * Math.max(1, s)); });
  wrap('renderbufferStorage', (_, [, f, w, h]) => { if (rb) P.gl.rb.set(rb, w * h * bytes(f)); });
  wrap('deleteRenderbuffer', (_, [b]) => P.gl.rb.delete(b));
})();
