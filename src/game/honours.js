// By your own hand: cars in a row that finished in time and on which the player did at least one job themselves (state.byHand). The
// normal streak goes on with the crew alone, so honours hang on this count. The crew's own cars neither add nor break it; a late car
// with the player's hand on it starts it again; a special job won counts BY_HAND.special, one that was not won never breaks it.
// Shown in the world as long as the count holds: 15 a golden wrench in the hand, 25 sparkling boots, 40 a gold frame round the
// garage's sign, 60 (and every 20 after) the crew stops and applauds. Also here: the board with the learnt symptoms.
import { BY_HAND, SPECIALS } from '../config.js';
import { state, save, setByHand, mechanicCount, propLevel } from '../core/state.js';
import { events } from '../core/events.js';
import { ui } from '../ui/index.js';
import { createGoldInHand } from '../models/special/people.js';
import { createFaultBoard, createGoldFrame } from '../models/special/wall.js';
import { STARS, createPhotoWall, createSignStar } from '../models/special/star.js';
import { registerSystem } from './registry.js';
import { popIn } from './tween.js';

registerSystem('honours', (ctx) => {
  const pl = ctx.player, gold = createGoldInHand(pl.ch), offs = [];
  let frame = null, board = null, photos = null, signStar = null, boots = 0, clapT = 0;
  const n = () => state.byHand.count;

  function setFrame(on, animate) {
    if (on && !frame) { frame = createGoldFrame(); ctx.root.add(frame.group); if (animate) popIn(frame.group, 1, 0.6); }
    else if (!on && frame) { frame.dispose(); frame = null; }
  }
  function applaud() {
    clapT = 2.6;
    const g = ctx.facilities.garage.staff;
    for (const w of [...g.mechanics, g.valet]) w?.applaud?.(2.4, pl.pos);
    ctx.sfxAt('applause', pl.pos);
  }
  const reached = (k, from, to) => from < k && to >= k;

  offs.push(events.on('byhand:changed', ({ count, from }) => {
    setFrame(count >= BY_HAND.frame, true);
    if (count < from) return;
    const at = pl.pos, party = (text) => { ui.toast(text); ctx.sfxAt('honour', at, true); ctx.fx.confetti({ x: at.x, y: 0.4, z: at.z }); };
    if (reached(BY_HAND.wrench, from, count)) party(`${BY_HAND.wrench} cars by your own hand: a golden wrench!`);
    if (reached(BY_HAND.boots, from, count)) party(`${BY_HAND.boots} by your own hand: sparkling boots!`);
    if (reached(BY_HAND.frame, from, count)) party(`${BY_HAND.frame} by your own hand: a gold frame for the sign!`);
    const k = (v) => (v < BY_HAND.applause ? -1 : Math.floor((v - BY_HAND.applause) / BY_HAND.applauseEvery));
    if (k(count) > k(from)) { party(`${BY_HAND.applause + k(count) * BY_HAND.applauseEvery} by your own hand: the crew applauds!`); applaud(); }
  }));

  offs.push(events.on('car:repaired', ({ facility, car, speedy }) => {
    if (facility !== 'garage' || !car) return;
    if (car.won) setByHand(n() + BY_HAND.special);
    else if (!car.handJobs) return;
    else if (speedy || car.special) setByHand(n() + 1);
    else setByHand(0);
    // now and then the count itself, so the player knows it is there
    if (n() >= 5 && n() % 5 === 0) ui.floatText({ x: car.pos.x, y: car.pos.y + 3.9, z: car.pos.z }, `${n()} by hand`, 'good');
  }));

  const allStars = () => STARS.every((s) => state.specials.photos.includes(s.id));
  function showStar(animate) { if (signStar) return; signStar = createSignStar(); ctx.root.add(signStar.group); if (animate) popIn(signStar.group, 1, 0.6); }
  setFrame(n() >= BY_HAND.frame, false);
  if (allStars()) showStar(false);
  if (typeof window !== 'undefined' && window.__game) window.__game.setByHand = setByHand;
  else if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.setByHand = setByHand; });

  return {
    /** A new symptom was learnt: draw it on the board. */
    learnt() { board?.set(state.specials.learnt); board?.jump(); },
    /** A new signed photo: up on the lounge's wall (as soon as there is a lounge); the twelfth puts the golden star on the sign. */
    photo() { photos?.set(state.specials.photos); photos?.jump(); if (allStars()) showStar(true); },
    applaud,
    update(dt) {
      if (!photos && propLevel('lounge') > 0 && state.specials.photos.length) { photos = createPhotoWall(); photos.set(state.specials.photos); ctx.root.add(photos.group); }
      photos?.update(dt);
      if (!board && mechanicCount() >= SPECIALS.crew) { board = createFaultBoard(); board.set(state.specials.learnt); ctx.root.add(board.group); }
      board?.update(dt);
      gold.set(n() >= BY_HAND.wrench, !pl.onFoot || pl.stack.count > 0 || pl.working);
      if (n() >= BY_HAND.boots && pl.onFoot && pl.speed > 1.2) {
        boots -= dt;
        if (boots <= 0) { boots = 0.24; ctx.fx.sparkle({ x: pl.pos.x, y: 0.06, z: pl.pos.z }); }
      }
      if (clapT > 0) clapT -= dt;
    },
    dispose() { for (const f of offs) f(); gold.dispose(); board?.dispose(); frame?.dispose(); photos?.dispose(); signStar?.dispose(); },
  };
});
