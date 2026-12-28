// The control panel: writes the state, never touches models. Controls appear only for what the asset can do.
import { SETS, POSES, PROBLEMS, TYRE_STORIES, createAsset, kindOf, activities, oneShots, seeded, withRandom } from './registry.js';
import { list } from './state.js';

export function createPanel(M, el, get, set, act) {
  const sample = new Map();
  const api = (s) => { const id = s.id && s.id !== 'all' ? s.id : SETS[s.set].ids(M)[0], k = s.set + id; if (!sample.has(k)) sample.set(k, withRandom(seeded(1), () => createAsset(M, s.set, id).api)); return sample.get(k); };
  const row = (...c) => { const d = document.createElement('div'); d.className = 'row'; d.append(...c.filter(Boolean)); return d; };
  const head = (t) => Object.assign(document.createElement('h3'), { textContent: t });
  const btn = (text, on, fn, title = '') => { const b = Object.assign(document.createElement('button'), { textContent: text, onclick: fn, title }); if (on) b.className = 'on'; return b; };
  const flip = (key, text) => btn(text, get()[key], () => set({ [key]: get()[key] ? '' : '1' }));
  const pick = (key, opts) => opts.map(([v, text]) => btn(text ?? v, get()[key] === v, () => set({ [key]: get()[key] === v ? '' : v })));
  const always = (key, opts) => opts.map(([v, text]) => btn(text ?? v, get()[key] === v, () => set({ [key]: v })));
  function slider(key, text, min, max, step) {
    const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: get()[key] || 0 }), o = document.createElement('output');
    o.textContent = get()[key] || 0; i.oninput = () => { o.textContent = i.value; set({ [key]: i.value }, false); };
    l.append(text, i, o); return row(l);
  }
  const colour = (key, title, fallback) => { const i = Object.assign(document.createElement('input'), { type: 'color', title, value: '#' + (get()[key] || fallback) }); i.onchange = () => set({ [key]: i.value.slice(1) }); return i; };
  const select = (opts, value, fn, label) => { const x = document.createElement('select'); x.setAttribute('aria-label', label); for (const o of opts) x.append(new Option(o, o, false, o === value)); x.onchange = () => fn(x.value); return x; };

  function draw() {
    const s = get(), kind = kindOf(s.set), a = api(s), top = el.scrollTop, ids = SETS[s.set].ids(M), cur = s.id || ids[0], out = [];
    const next = (d) => set({ id: ids[(Math.max(0, ids.indexOf(cur)) + d + ids.length) % ids.length] });
    out.push(row(select(Object.keys(SETS), s.set, (v) => set({ set: v, id: '' }), 'Set'), btn('<', 0, () => next(-1), 'Previous'), select(['all', ...ids], cur, (v) => set({ id: v }), 'Asset'), btn('>', 0, () => next(1), 'Next')));
    if (kind !== 'vehicle' && kind !== 'model') out.push(row('Colour', colour('color', 'Colour', 'f26b5b'), s.color && btn('own', 0, () => set({ color: '' }))));
    out.push(head('View'), row(...always('cam', [['close'], ['game', 'game camera'], ['side'], ['front'], ['top']])),
      row(s.cam === 'close' && flip('spin', 'turntable'), flip('ab', 'before | after'), s.cam === 'game' && [['1', '1x'], ['3', '3x']].map(([v, t]) => btn(t, s.mag === v, () => set({ mag: v }))).at(s.mag === '1' ? 1 : 0)),
      row('Heading', ...always('yaw', [['0', 'front'], ['90', 'left'], ['180', 'rear'], ['-90', 'right']])));
    out.push(head('Time'), row(flip('pause', 'pause'), btn('step', 0, () => act('step'), 'One frame, 1/60 s'), ...always('rate', [['1', '1x'], ['0.25', '0.25x']]), btn('restart', 0, () => act('restart'))));
    if (kind === 'car') {
      const jobs = list(s.p), tyres = jobs.filter((j) => j === 'tire').length;
      out.push(head('Problems'), row(btn(`tyres ${tyres}`, tyres, () => set({ p: [...Array((tyres + 1) % 5).fill('tire'), ...jobs.filter((j) => j !== 'tire')].join('+') }), 'Click for one more, 0 to 4'),
        ...PROBLEMS.slice(1).map((j) => btn(j, jobs.includes(j), () => set({ p: (jobs.includes(j) ? jobs.filter((x) => x !== j) : [...jobs, j]).join('+') })))),
      row('Tyres', ...always('tyre', TYRE_STORIES.map((t) => [t]))));
      out.push(head('States'), slider('dirt', 'Dirt', 0, 1, 0.05), slider('foam', 'Foam', 0, 1, 0.05), slider('towed', 'Towed', 0, 1, 0.05), slider('y', 'Lifted', 0, 0.9, 0.05),
        row(flip('tri', 'tri foam'), flip('wet', 'wet'), flip('mask', 'masked'), flip('hazard', 'hazard'), flip('shine', 'shine')),
        row('Gloss', ...pick('gloss', [['0', 'dull'], ['0.3', 'faded'], ['0.8', 'shiny'], ['1', 'mirror']])), row('Restore', ...pick('restore', [['0'], ['1'], ['2'], ['3']])),
        row('Stripe', ...pick('stripe', [['ffffff', 'white'], ['2b2f36', 'black']]), 'Sweep', ...pick('sweep', [['0.3'], ['0.7']])));
      if (a.setDoor) out.push(row('Doors', ...pick('door', [['L', 'left'], ['R', 'right'], ['LR', 'both']])));
      if (a.setDriver) out.push(row('Driver', ...pick('driver', [['f26b5b', 'in the seat']])));
    }
    if (kind === 'car' || (kind === 'vehicle' && cur !== 'ferry')) out.push(head('Drive'), row(...pick('drive', [['straight', 'go and brake'], ['eight', 'figure of eight'], ['reverse']])), slider('v', 'm/s', 0.5, 9, 0.5));
    if (kind === 'vehicle') out.push(head('States'), a.setBoom && slider('boom', 'Boom', 0, 1, 0.05), a.setRamp && slider('ramp', 'Ramp', 0, 1, 0.05), row((a.setBeacon || a.setSiren) && flip('beacon', 'beacon'), cur === 'bus' && flip('doors', 'doors')));
    if (kind === 'person') {
      const on = list(s.pose);
      out.push(head('Poses'), row(...Object.keys(POSES).map((p) => btn(p, on.includes(p), () => set({ pose: (on.includes(p) ? on.filter((x) => x !== p) : [...on, p]).join('+') })))), slider('carry', 'Stack', 0, 8, 1));
      out.push(head('Walk'), slider('walk', 'm/s', 0, 5, 0.1), row(...always('path', [['line'], ['circle'], ['stop', 'stop and go']])));
      const acts = a.setActivity ? activities(M) : [], shots = a.play ? oneShots(M) : [];
      if (acts.length) out.push(head('Activities'), row(...pick('act', acts.map((n) => [n]))));
      out.push(head('Once'), row(...pick('play', ['cheer', ...shots.filter((n) => n !== 'cheer')].map((n) => [n]))));
      if (a.setMood) out.push(row('Mood', ...pick('mood', [['happy'], ['angry']])));
      if (a.lookAt) out.push(row('Look', ...pick('look', [['60', 'left'], ['-60', 'right'], ['170', 'behind']])));
    }
    el.replaceChildren(...out.filter(Boolean)); el.scrollTop = top;
  }
  return { draw };
}
