// The listening page (listen.html). Uses the game's own player and files; ignores the game's sound setting on purpose.
import { createPlayer } from '/src/audio/player.js';
import { playOld } from '/src/audio/old.js';

const TEST = new URLSearchParams(location.search).has('soundtest'), log = [], OLD_UP = 8;      // dB: the old sounds were made much quieter
const $ = (s, el = document) => el.querySelector(s), say = (t) => { $('#state').textContent = t; };

// what one tap plays: [seconds, game name, what is known about the cause], ...; both sides get the same list, the old side ignores the rest
const row = (n, step, name, x = () => ({})) => Array.from({ length: n }, (_, i) => [i * step, name, x(i)]);
let streak = 0;
const GROUPS = [
  ['Düğmeler', [
    ['Düğme', 'Basınca ve bırakınca', () => [[0, 'click'], [0.13, 'clickUp'], [0.7, 'click'], [0.83, 'clickUp']]],
    ['Basılı tutup satın alma', 'Yay kurulur gibi yükselir', () => [...row(4, 0.17, 'charge', (i) => ({ run: i })), [0.72, 'upgrade']]],
    ['Geliştirme alındı', '', () => [[0, 'upgrade']]],
    ['Yeni şey açıldı', 'Oyunun en büyük sesi', () => [[0, 'unlock']]],
    ['Olmaz', '', () => [[0, 'error']]],
  ]],
  ['Parça ve para', [
    ['Lastikleri kucaklama', 'Kucağın doldukça nota çıkar', () => row(5, 0.16, 'pickup', (i) => ({ part: 'tire', count: i + 1 }))],
    ['Karışık parça alma', 'Yağ, akü, motor, boya', () => ['oil', 'battery', 'engine', 'paint'].map((part, i) => [i * 0.4, 'pickup', { part, count: i + 1 }])],
    ['Parçayı arabaya koyma', 'Lastik, akü, motor', () => ['tire', 'battery', 'engine'].map((part, i) => [i * 0.5, 'drop', { part }])],
    ['Yere para dökülmesi', '', () => row(8, 0.09, 'coin', (i) => ({ run: i }))],
    ['Para toplama', 'Arka arkaya üç deste', () => row(3, 0.55, 'cash', (i) => ({ run: i }))],
    ['Ödeme alanı', 'Halka doldukça yükselir', () => [...row(19, 0.072, 'pay', (i) => ({ run: i, progress: i / 18 })), [1.45, 'unlock']]],
  ]],
  ['Tamirler', [
    ['Lastik', 'Havalı somun sökücü', () => work('tire')], ['Yağ', 'Şişeden dökülüş', () => work('oil')], ['Akü', 'Maşa, kıvılcım, küçük anahtar', () => work('battery')],
    ['Motor', 'Cırcır ve oturan cıvata', () => work('engine')], ['Boya', 'Sprey kutusu', () => work('paint')],
    ['Araba bitti', 'Her basışta seri bir artar', () => [[0, 'done', { streak: streak++ % 11 }]]],
    ['Lift', 'Yukarı, sonra aşağı', () => [[0, 'lift', {}], [1.5, 'lift', { down: true }]]],
    ['Arabayı lifte sokma', '', () => [[0, 'drop', { capture: true }]]],
  ]],
  ['Arabalar', [
    ...[['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba']].map(([kind, n]) => [`${n}: korna`, '', () => [[0, 'honk', { kind }], [1, 'honk', { kind }]]]),
    ...[['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba']].map(([kind, n]) => [`${n}: marş`, '', () => [[0, 'engine', { kind }]]]),
  ]],
  ['Adımlar ve garaj', [
    ['Garajda yürümek', 'Beton', () => row(14, 0.174, 'step', () => ({ ground: 'concrete' })), true],
    ['Yolda yürümek', 'Asfalt', () => row(14, 0.174, 'step', () => ({ ground: 'asphalt' })), true],
    ['Garajın havası', 'Çok hafif, kulaklıkla daha belli', () => [[0, '~hall', { sec: 8 }]], true],
  ]],
];
/** A repair as the game plays it: the loop while it runs (old: six ticks a second), then "finished". */
function work(type) { const d = { tire: 2.2, oil: 2.4, battery: 2.6, engine: 2.7, paint: 3 }[type]; return [[0, '~work_' + type, { sec: d }], ...row(Math.floor(d * 6), 1 / 6, 'wrench'), [d, 'fix', { job: 1 }]]; }

// ---------------------------------------------------------------- sound
let ctx = null, player = null, oldOut = null, fileOut = null, loading = null, now = null;
const files = {};
async function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ignore */ }        // for listening: also with the silent switch on
    const dest = TEST ? ctx.createMediaStreamDestination() : ctx.destination;
    player = createPlayer(ctx, { dest, log: TEST ? (e) => log.push(e) : null });
    oldOut = ctx.createGain(); oldOut.gain.value = 10 ** (OLD_UP / 20); oldOut.connect(dest); fileOut = ctx.createGain(); fileOut.connect(dest);
    loading = player.bank.load(ctx);
  }
  if (ctx.state !== 'running') await ctx.resume();
  if (!player.bank.done) { say('Sesler yükleniyor…'); await loading; }
  if (player.bank.failed) say(`${player.bank.failed} ses yüklenemedi. Sayfayı yenile.`);
}
/** Stop whatever plays and give its button back. */
function stop() {
  if (!now) return; const n = now; now = null; clearTimeout(n.timer); cancelAnimationFrame(n.raf); n.timers.forEach(clearTimeout); n.stops.forEach((f) => f());
  n.btn.classList.remove('on'); n.btn.textContent = n.was; if (n.bar) n.bar.style.width = '0';
}
function begin(btn, sec, extra = {}) {
  stop(); now = { btn, was: btn.dataset.was || btn.textContent, timers: [], stops: [], ...extra }; btn.classList.add('on'); btn.textContent = 'Dur';
  if (sec) now.timer = setTimeout(stop, sec * 1000); return now;
}
async function playList(btn, side, list) {
  if (now?.btn === btn) return stop();
  await wake(); say(''); const real = list.filter(([, n]) => (side === 'old' ? n[0] !== '~' && n !== 'clickUp' : n !== 'wrench')), len = Math.max(...real.map(([t, , x]) => t + (x?.sec || 0))), run = begin(btn, len + 1.3);
  if (side === 'old') { const bus = ctx.createGain(); bus.connect(oldOut); run.stops.push(() => bus.disconnect()); for (const [t, n] of real) run.timers.push(setTimeout(() => { playOld(ctx, bus, n); if (TEST) log.push({ t: ctx.currentTime, k: 'old', name: n }); }, t * 1000)); return; }
  for (const [t, n, x] of real) run.timers.push(setTimeout(() => {
    if (n[0] !== '~') return player.play(n, { x: { run: 0, ...x } });
    const h = n === '~hall' ? [player.loop('hall', { bus: 'ambience', pan: -0.7, fade: 0.6 }), player.loop('hall', { bus: 'ambience', pan: 0.7, rate: 0.93, from: 0.45, fade: 0.6 })] : [player.loop(n.slice(1), { bus: 'player' })];
    const end = () => h.forEach((l) => l?.stop(0.05)); run.stops.push(end); run.timers.push(setTimeout(end, x.sec * 1000));
  }, t * 1000));
}
async function playFile(btn) {
  const id = btn.dataset.file, was = now?.btn === btn; if (was) return stop();
  await wake(); say(files[id] ? '' : 'Kayıt yükleniyor…');
  try { files[id] ||= await ctx.decodeAudioData(await (await fetch(`./audio/${id}.m4a`)).arrayBuffer()); } catch { return say('Bu kayıt açılamadı. Sayfayı yenile.'); }
  say(''); const buf = files[id], bar = document.querySelector(`[data-bar="${id.startsWith('garage') ? 'garage' : id}"]`), run = begin(btn, buf.duration, { bar }), s = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime;
  s.buffer = buf; g.gain.value = 10 ** (({ 'garage-old': 4.5, 'radio-a': -5, 'radio-b': -5 }[id] || 0) / 20); s.connect(g); g.connect(fileOut); s.start(); run.stops.push(() => { try { s.stop(); } catch { /* ended */ } }); if (TEST) log.push({ t: t0, k: 'file', name: id, sec: buf.duration });
  const draw = () => { if (now !== run) return; bar.style.width = Math.min(100, (ctx.currentTime - t0) / buf.duration * 100) + '%'; run.raf = requestAnimationFrame(draw); }; draw();
}

// ---------------------------------------------------------------- the page
const KEY = 'wrench-bay-listen', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })(); saved.flags ||= {};
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private tab */ } };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function flag(name) {
  const f = make('button', 'flag', '⚑'); f.setAttribute('aria-label', `${name}: beğenmedim`); f.setAttribute('aria-pressed', !!saved.flags[name]);
  f.onclick = () => { if (saved.flags[name]) delete saved.flags[name]; else saved.flags[name] = 1; f.setAttribute('aria-pressed', !!saved.flags[name]); keep(); }; return f;
}
for (const [title, rows] of GROUPS) {
  const box = make('div', 'card'); $('#list').append(make('h2', '', title), box);
  for (const [name, hint, list, fresh] of rows) {
    const r = make('div', 'row'), t = make('div'), o = make('button', fresh ? 'no' : 'old', fresh ? 'yoktu' : 'Eski'), n = make('button', '', 'Yeni');
    t.append(make('b', '', name)); if (hint) t.append(make('small', '', hint));
    if (fresh) o.disabled = true; else { o.dataset.was = 'Eski'; o.setAttribute('aria-label', `${name}, eski`); o.onclick = () => playList(o, 'old', list()); }
    n.dataset.was = 'Yeni'; n.setAttribute('aria-label', `${name}, yeni`); n.onclick = () => playList(n, 'new', list()); r.append(t, o, n, flag(name)); box.append(r);
  }
}
for (const [kind, name] of [['compact', 'Küçük araba'], ['sedan', 'Sedan'], ['van', 'Minibüs'], ['sports', 'Spor araba']]) {
  const m = make('div', 'motor'), b = make('button', '', 'Çalıştır'), s = make('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = 0; s.setAttribute('aria-label', name + ', gaz'); b.dataset.was = 'Çalıştır'; b.setAttribute('aria-label', name + ', motoru çalıştır');
  m.append(make('b', '', name), b, s); $('#motors').append(m);
  b.onclick = async () => {
    if (now?.btn === b) return stop();
    await wake(); say(''); s.value = 0; const run = begin(b, 0); player.play('engine', { x: { kind } });
    const e = player.engine(kind, { bus: 'player', delay: 0.45 }); let rpm = 0, load = 0.1, last = performance.now(); run.stops.push(() => { e?.stop(0.25); s.value = 0; });
    const step = (t) => { if (now !== run || !e) return; const dt = Math.min(0.1, (t - last) / 1000), want = s.value / 100; last = t; load += ((want > rpm + 0.02 ? 0.95 : 0.15 + 0.4 * want) - load) * Math.min(1, dt * 9); rpm += (want - rpm) * Math.min(1, dt * (want > rpm ? 5 : 3)); e.set({ rpm, load }); run.raf = requestAnimationFrame(step); }; run.raf = requestAnimationFrame(step);
  };
}
document.querySelectorAll('[data-file]').forEach((b) => { b.onclick = () => playFile(b); });
$('#note').value = saved.note || ''; $('#note').oninput = (e) => { saved.note = e.target.value; keep(); };
$('#copy').onclick = async () => {
  const f = Object.keys(saved.flags), text = [f.length ? 'Beğenmediklerim: ' + f.join(', ') : 'Beğenmediğim ses yok.', saved.note || ''].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Kopyalandı'; } catch { $('#note').value = text; $('#note').select(); $('#copy').textContent = 'Metni elle kopyala'; } setTimeout(() => { $('#copy').textContent = 'Notları kopyala'; }, 1800);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
if (TEST) window.__listen = { log, get now() { return now; }, get player() { return player; }, get ctx() { return ctx; } };
