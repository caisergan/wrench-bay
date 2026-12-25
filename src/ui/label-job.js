// The job bubble over a car: a repair-shop work tag. The navy head strip carries the owner's face and the patience bar, the
// cream card below it one tile per part, the tip with the eyelet points at the car. Look: job.css.
//
// need = empty slot; ready = part delivered (gold ring); the FIRST ready tile is the one being worked on: it fills up from
// the bottom (setProgress) and its icon wiggles; done = teal tile + tick. Face and bar go green -> amber -> coral, angry
// red face and an empty bar once patience runs out.
// Two special jobs (docs/gameplay-overhaul/ONLY-YOU.md) lay over that and are taken off again with null:
//   setExpress(timeLeft 0..1, '#beacon colour')   the head turns into a beacon, the bar is the time left for the job
//   setMystery(['tick', 'fine', ...])             parts still needed show "?", next to them up to four signs of what was
//                                                 seen, in the order given; names: SIGNS in icons-job.js; [] = only the "?"
//   setStars([a, b, c])                           a car of the Platinum Club: the head shows its three stars instead of the owner's face: true = earned,
//                                                 false = cracked, 0..1 = on its way (the second runs out like sand, the third has a ring of four quarters), null = still to come; without jobs only the stars show
// Every setter returns early when nothing changed: they are called each frame. None of them reads the layout.
import { html } from './format.js';
import { ICON } from './icons.js';
import { SIGNS } from './icons-job.js';

const MAX_JOBS = 4, MAX_SIGNS = 4;
const JOB_STATES = ['need', 'ready', 'done'];
export const MOODS = { hi: ICON.moodHi, mid: ICON.moodMid, low: ICON.moodLow, zero: ICON.moodZero };

// tile = work-fill (rises while the job is worked on) + part icon + done tick
export const jobHtml = () => `<div class="wl wl-job"><div class="bubble"><s class="ribbon" hidden></s>` +
  `<div class="mood"><span class="face"></span><div class="pat"><i></i></div></div><div class="jstars" hidden><i><u></u></i><i><u></u></i><i><u></u></i></div><s class="vstar">${ICON.star}</s><div class="jobs">` +
  `<span class="jb" data-s="need"><span class="jb-w"><i></i></span><span class="jb-i"></span><u>${ICON.check}</u></span>`.repeat(MAX_JOBS) + '</div></div></div>';

// a tile is a part type, a paint canister in a given colour ({ type: 'spray', color }) or a gold premium kit ({ gold: true })
const tileIcon = (j) => (j.type === 'spray' ? ICON.spray : j.gold && !j.type ? ICON.premium : ICON[j.type] || '');
const bandOf = (p) => (p < 0 ? '' : p <= 0 ? 'zero' : p < 0.25 ? 'low' : p < 0.55 ? 'mid' : 'hi');
const clamp = (p) => Math.max(0, Math.min(1, p || 0));

export function addJobApi(L, el) {
  const bubble = el.querySelector('.bubble');
  const chips = [...el.querySelectorAll('.jb')];
  const icons = chips.map((c) => c.querySelector('.jb-i'));
  const fills = chips.map((c) => c.querySelector('.jb-w i'));
  const mood = el.querySelector('.mood'), face = mood.querySelector('.face'), patI = mood.querySelector('.pat i');
  const ribbon = bubble.querySelector('.ribbon');
  const starBox = bubble.querySelector('.jstars'), stars = [...starBox.children].map((el) => ({ el, sand: el.firstChild, v: undefined }));
  let signs = null;                                    // built with the first mystery: most bubbles never need them
  const cur = chips.map(() => ({ key: null, state: null }));
  let list = [], count = 0, vip = false, act = -1, work = 0, bonus = null;
  let patience = -1, express = null, signKey = null;   // signKey null = no mystery
  let shownP = -2, shownFace = '', band = '';

  const setFill = (i, p) => {
    fills[i].style.transform = `scaleY(${p})`;
    chips[i].classList.toggle('working', p > 0);
  };
  function drawTiles() {
    const n = Math.min(list.length, MAX_JOBS);
    if (n !== count) { count = n; el.dataset.n = n; }
    let first = -1;
    for (let i = 0; i < MAX_JOBS; i++) {
      const c = cur[i], j = i < n ? list[i] : null;
      const has = !!(j && (j.type || j.gold));
      let st = has ? (j.state || 'need') : null;
      if (st && !JOB_STATES.includes(st)) st = 'need';
      const hide = signKey !== null && st === 'need';     // a mystery: the right part shows only once it was brought
      const key = !has ? null : hide ? '?' : `${j.type || ''}|${j.color || ''}|${j.gold ? 1 : 0}`;
      if (key !== c.key) {
        c.key = key;
        icons[i].innerHTML = hide ? ICON.mystery : has ? tileIcon(j) : '';
        chips[i].hidden = !has;
        chips[i].classList.toggle('gold', !!(has && j.gold && !hide));
        chips[i].dataset.k = hide ? 'mystery' : has ? (j.type || 'kit') : '';
        if (has && j.color) chips[i].style.setProperty('--c', j.color); else chips[i].style.removeProperty('--c');
      }
      if (st !== c.state) { c.state = st; if (st) chips[i].dataset.s = st; }
      if (st === 'ready' && first < 0) first = i;
    }
    if (first !== act) {   // the worked-on tile moved: the new one starts empty, the next setProgress fills it
      if (act >= 0) setFill(act, 0);
      act = first; work = 0;
    }
  }
  // the head strip: the owner's patience, or the time left while an express job runs
  function drawHead() {
    if (!starBox.hidden) { if (!mood.hidden) mood.hidden = true; return; }
    const p = express !== null ? express : patience;
    if (Math.abs(p - shownP) >= 0.004 || (p > 0) !== (shownP > 0)) {
      if (mood.hidden !== (p < 0)) mood.hidden = p < 0;
      shownP = p;
      if (p >= 0) patI.style.transform = `scaleX(${p})`;
      const b = bandOf(p);
      if (b !== band) {
        band = b;
        if (b) mood.dataset.b = b; else delete mood.dataset.b;
        bubble.classList.toggle('urgent', b === 'low');
      }
    }
    const f = express !== null ? 'beacon' : band;
    if (f !== shownFace) { shownFace = f; face.innerHTML = f === 'beacon' ? ICON.beacon : MOODS[f] || ''; }
  }

  L.setJobs = (jobs) => { list = jobs || []; drawTiles(); return L; };
  // small ribbon on top of the bubble ("Rescue x2.5"); null hides it
  L.setBonus = (text) => {
    text = text ? String(text) : null;
    if (text === bonus) return L;
    bonus = text;
    ribbon.hidden = !text;          // showing it starts its entrance again
    ribbon.textContent = text || '';
    return L;
  };
  L.setWork = (p) => {
    p = clamp(p);
    if (Math.abs(p - work) < 0.002 && !(p === 0 && work !== 0)) return L;
    work = p;
    if (act >= 0) setFill(act, p);
    return L;
  };
  /** 0..1, or -1 / null for a tag without the head strip. */
  L.setPatience = (p) => { patience = p == null || p < 0 ? -1 : clamp(p); drawHead(); return L; };
  L.setVip = (b) => {
    b = !!b;
    if (b !== vip) { vip = b; bubble.classList.toggle('vip', b); }
    return L;
  };
  L.setExpress = (left, color) => {
    const on = left != null;
    if (on !== (express !== null)) bubble.classList.toggle('express', on);
    express = on ? clamp(left) : null;
    if (on && color && color !== L.beacon) bubble.style.setProperty('--beacon', L.beacon = color);
    if (!on && L.beacon) { L.beacon = null; bubble.style.removeProperty('--beacon'); }
    drawHead();
    return L;
  };
  L.setMystery = (seen) => {
    const key = seen ? seen.join() : null;
    if (key === signKey) return L;
    signKey = key;
    if (!signs) {
      const box = html(`<span class="jsigns">${'<i hidden></i>'.repeat(MAX_SIGNS)}</span>`);
      el.querySelector('.jobs').append(box); signs = [...box.children];
    }
    signs.forEach((s, i) => {
      const name = (seen && SIGNS[seen[i]]) ? seen[i] : '';
      if ((s.dataset.k || '') === name) return;
      s.dataset.k = name; s.hidden = !name; s.innerHTML = name ? SIGNS[name] : '';
    });
    signs[0].parentElement.hidden = signs.every((s) => s.hidden);
    drawTiles();
    return L;
  };
  L.setStars = (arr) => {
    if (starBox.hidden !== !arr) { el.dataset.n = count; starBox.hidden = !arr; bubble.classList.toggle('club', !!arr); if (arr) mood.hidden = true; else { shownP = -2; shownFace = ''; drawHead(); } }
    stars.forEach((s, i) => {
      let v = arr ? arr[i] ?? null : undefined;
      if (typeof v === 'number') v = Math.round(clamp(v) * 50) / 50;
      if (v === s.v) return;
      const was = s.v, kind = v === true ? 'yes' : v === false ? 'no' : 'wait';
      s.v = v;
      if (s.el.dataset.s !== kind) {
        s.el.dataset.s = kind;
        s.el.classList.remove('pop', 'lose');
        if (was !== undefined && kind !== 'wait') { void s.el.offsetWidth; s.el.classList.add(kind === 'yes' ? 'pop' : 'lose'); }
      }
      const part = typeof v === 'number';                  // still open: smaller than an earned one, so it never looks like it
      s.el.classList.toggle('part', part);
      if (s.arcs) { for (let q = 0; q < 4; q++) s.arcs[q].style.strokeDashoffset = part ? 1 - clamp(v * 4 - q) : 1; if (part) v = 0; }
      s.sand.style.clipPath = part && !s.arcs ? `inset(${Math.round(88 - v * 76)}% 0 0 0)` : kind === 'yes' ? 'none' : 'inset(100% 0 0 0)';
    });
    return L;
  };
  L.resetJob = () => {
    L.setStars(null);
    L.setMystery(null); L.setExpress(null); L.setJobs([]); L.setVip(false); L.setBonus(null);
    for (let i = 0; i < MAX_JOBS; i++) setFill(i, 0);
    act = -1; work = 0;
    L.setPatience(-1);
  };
  chips.forEach((c) => { c.hidden = true; });
  for (const s of stars) { s.sand.innerHTML = ICON.starGold; s.el.insertAdjacentHTML('afterbegin', ICON.starOut + ICON.starCrack); }
  // the third star: a thin ring of four quarters round it, one for each side of the car; the star itself fills when all four shine
  const arc = (q, c) => { const a = (q * 90 - 90 + 9) * Math.PI / 180, b = a + 72 * Math.PI / 180, r = 10.6, p = (t) => `${(12 + r * Math.cos(t)).toFixed(2)} ${(12 + r * Math.sin(t)).toFixed(2)}`; return `<path class="${c}" pathLength="1" d="M${p(a)}A${r} ${r} 0 0 1 ${p(b)}"/>`; };
  stars[2].el.insertAdjacentHTML('beforeend', `<svg class="quart" viewBox="0 0 24 24" aria-hidden="true">${[0, 1, 2, 3].map((q) => arc(q, 'qb') + arc(q, 'qf')).join('')}</svg>`);
  stars[2].arcs = [...stars[2].el.querySelectorAll('.qf')];
  mood.hidden = true;
}
