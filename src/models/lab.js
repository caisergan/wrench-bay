// Asset lab: one page to look at every car, person and vehicle in every state. All state is in the URL (lab/state.js lists
// the keys, tools/asset-check/README.md explains them). ?ab=1 shows the old game's models on the left, this tree's on the
// right: two copies of this page in frames, fed with the same state and the same clock.
import * as THREE from 'three';
import { allModules, BASE_MODULES, SETS } from './lab/registry.js';
import { readState, toQuery } from './lab/state.js';
import { createStage } from './lab/stage.js';
import { createPanel } from './lab/panel.js';

const q = new URLSearchParams(location.search), pane = q.get('pane');   // 'old' | 'new' inside a frame
const OLD = q.get('old') || 'http://127.0.0.1:5209';                    // server of the untouched checkout
const stageEl = document.getElementById('stage'), errEl = document.getElementById('err');
const fail = (e) => { const t = `${e?.message ?? e}`; if (!errEl.textContent.includes(t)) errEl.textContent += (errEl.textContent ? '\n' : '') + t; };
addEventListener('error', (e) => fail(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => fail(e.reason));

async function load() {
  const M = { THREE };
  await Promise.all(Object.entries(allModules()).map(async ([name, path]) => {
    try { M[name] = await import(/* @vite-ignore */ `/${path}`); } catch (e) {
      if (name in BASE_MODULES) throw e;   // a set the other checkout does not have yet is simply left out
      for (const [k, set] of Object.entries(SETS)) if (set.modules?.[name]) delete SETS[k];
    }
  }));
  return M;
}

const M = await load();
let s = readState();
if (!SETS[s.set]) s.set = 'cars';
let last = performance.now();

if (pane) {
  document.body.classList.add('bare');
  stageEl.append(Object.assign(document.createElement('div'), { className: 'tag', textContent: pane === 'old' ? 'before' : 'after' }));
  const stage = createStage(M, stageEl, { onView: (v, done) => parent.postMessage({ lab: 'view', v, done, pane }, '*') });
  stage.set(s);
  addEventListener('message', ({ data, source }) => {
    if (source !== parent || !data?.lab) return;
    if (data.lab === 'state') stage.set(data.s);
    if (data.lab === 'view') stage.setView(data.v);
    if (data.lab === 'restart') stage.restart();
    if (data.lab === 'tick') { if (data.dt) stage.step(data.dt); else stage.spinOnly(data.real); stage.render(); }
  });
  window.__lab = { M, stage };
  parent.postMessage({ lab: 'ready', pane }, '*');
} else {
  if (s.ui === '0') document.body.classList.add('bare');
  let stage = null, frames = [], ready = 0;
  const save = () => history.replaceState(null, '', toQuery(s, { old: q.get('old') ?? '' }));
  const send = (m, except = null) => { for (const f of frames) if (f.dataset.pane !== except) f.contentWindow?.postMessage(m, '*'); };
  function mount() {
    stageEl.replaceChildren(); stage?.renderer.dispose(); stage?.renderer.forceContextLoss(); stage = null; frames = []; ready = 0;
    if (s.ab) {
      frames = [['old', OLD], ['new', location.origin]].map(([p, origin]) => {
        const f = document.createElement('iframe');
        f.dataset.pane = p; f.title = p === 'old' ? 'before' : 'after';
        f.src = `${origin}/src/models/lab.html${toQuery(s, { ab: '', pane: p })}`;
        stageEl.append(f); return f;
      });
    } else { stage = createStage(M, stageEl, { onView: view }); stage.set(s); }
    window.__lab = { M, stage, frames, get state() { return s; } };
  }
  function view(v, done) { if (done) { Object.assign(s, { az: String(v.az), el: String(v.el), dist: String(v.dist) }); save(); } }
  function set(patch, redraw = true) {
    const was = s; s = { ...s, ...patch };
    if (patch.id !== undefined || patch.set !== undefined) Object.assign(s, { az: '', el: '', dist: '' });
    save();
    if (was.ab !== s.ab) mount(); else { stage?.set(s); send({ lab: 'state', s }); }
    if (redraw) panel.draw();
  }
  const act = (what) => {
    if (what === 'restart') { stage?.restart(); send({ lab: 'restart' }); }
    if (what === 'step') { if (!s.pause) set({ pause: '1' }); stage?.step(1 / 60); send({ lab: 'tick', dt: 1 / 60 }); }
  };
  addEventListener('message', ({ data, source }) => {
    if (!data?.lab || !frames.some((f) => f.contentWindow === source)) return;
    if (data.lab === 'view') { send({ lab: 'view', v: data.v }, data.pane); view(data.v, data.done); }
    if (data.lab === 'ready' && ++ready === frames.length) { send({ lab: 'state', s }); send({ lab: 'restart' }); }   // both halves start at the same moment
  });
  const panel = createPanel(M, document.getElementById('panel'), () => s, set, act);
  panel.draw(); mount();
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const real = Math.min(0.05, Math.max(0, (now - last) / 1000)), dt = s.pause ? 0 : real * +s.rate; last = now;
    if (stage) { if (dt) stage.step(dt); else stage.spinOnly(real); stage.render(); }
    if (ready === frames.length) send({ lab: 'tick', dt, real });
  });
}
