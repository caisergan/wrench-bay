// Mystery fault: the bubble only shows "?". Four check spots round the lift (nose, a wheel, the tail, below); standing still at one shows
// what such a fault really does there; one of its signs may keep quiet that day, so no single spot always tells. The player brings the part they believe in to the work mat: right the first time pays
// the sum on the bubble, a wrong part hops back into their hands and the next try pays normally. Every symptom of a solved car goes up on
// the board on the garage wall (state.specials.learnt).
import * as THREE from 'three';
import { SPECIALS, PLAYER, CAR_TYPES } from '../config.js';
import { state, save, unlockedPartTypes } from '../core/state.js';
import { ui } from '../ui/index.js';
import { randomCarLook } from '../models/index.js';
import { createSymptoms } from '../models/special/fx.js';
import { createCheckSpot } from '../models/special/marks.js';
import { registerSpecial, rewardFor } from './specials.js';
import { hop } from './tween.js';
import { damp } from './util.js';

const M = SPECIALS.mystery, SPOTS = Object.keys(M.spots);
const TRY_STILL = 0.25;                  // stand still on the mat to try a part: walking across it tries nothing
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
export const FAULTS = Object.keys(M.signs);
export const possible = () => FAULTS.filter((f) => unlockedPartTypes().includes(f));

registerSpecial('mystery', {
  icon: 'mystery',
  hintAt: 'lift', hint: 'What is wrong with it? Look at the four spots',
  look() {
    const look = randomCarLook({ vip: false }), types = Object.keys(CAR_TYPES);
    look.type = types[Math.floor(Math.random() * types.length)];
    return look;
  },
  types(ctx, look, { fault } = {}) {
    const p = possible(), fresh = p.filter((f) => f !== state.specials.fault), pool = fresh.length ? fresh : p;      // not the same fault twice in a row
    const f = p.includes(fault) ? fault : pool[Math.floor(Math.random() * pool.length)];
    state.specials.fault = f;
    return [f];
  },
  begin(car, ctx, sys, { hide } = {}) {
    const fault = car.types[0], signs = { ...M.signs[fault] }, job = car.jobs[0];
    const real = SPOTS.filter((k) => signs[k] !== 'fine');
    if (hide ?? (Math.random() < M.hide)) signs[typeof hide === 'string' ? hide : real[Math.floor(Math.random() * real.length)]] = 'fine';
    const seen = {}, list = [], tried = new Set();
    let bay = null, marks = null, sy = null, here = null, prog = 0, flying = false, known = false, first = true, showT = 0, t = 0, steps = 0;
    car.model.setProblems([]);                          // nothing to see from outside
    car.promise(rewardFor(M.mult));
    const view = () => car.tag.call('setMystery', known ? null : list.slice());
    view();

    function stopShow() {
      sy?.show(null); showT = 0;
      if (bay) bay.dipTo = 0;
      if (!known) car.model.setProblems([]);
    }
    function show(id) {
      const s = signs[id];
      sy.show(s); showT = 0.5;
      if (s === 'sag') { bay.dipTo = 1; car.model.setTyreStory?.('flat'); car.model.setProblems(['tire']); }   // let down onto its wheels it sinks on the soft one
    }
    function closeMarks() { if (marks) for (const id of SPOTS) marks[id].dispose(); marks = null; here = null; }

    function look(dt) {
      const pl = ctx.player;
      let at = null;
      if (pl.onFoot) for (const id of SPOTS) if (Math.hypot(pl.pos.x - marks[id].x, pl.pos.z - marks[id].z) < M.radius + (id === here ? 0.2 : 0)) { at = id; break; }
      if (at !== here) { here = at; prog = 0; }
      const still = pl.speed < PLAYER.stillSpeed && bay.phase === 'up';
      if (at && still) {
        if (!seen[at]) {
          prog += dt / M.look;
          if (prog >= 1) {
            const s = signs[at];
            seen[at] = s; list.push(s); steps++; view();
            ctx.sfxAt(s === 'fine' ? 'check-fine' : 'check-found', car.pos, true);
            show(at);
          }
        } else if (sy.name !== signs[at]) { prog += dt; if (prog > 0.2) show(at); } else showT = 0.5;
      } else if (sy.name) { showT -= dt; if (showT <= 0) stopShow(); }
      for (const id of SPOTS) {
        const m = marks[id];
        m.set(id === here && !seen[id] ? Math.min(1, prog) : 0, seen[id] || null);
        m.pulse(seen[id] ? 0 : 0.5 + 0.5 * Math.sin(t * 4 + m.i * 1.3));
      }
      // while the player looks at the nose, the bubble makes room
      const up = here === 'nose' && sy.name && sy.name !== 'fine' ? 1.5 : 0;
      car.tagUp += (up - car.tagUp) * damp(9, dt);
    }

    function wrong(part) {
      flying = false; first = false; steps++;
      if (car.bossOnly) car.promise(0);
      car.shake = 1;
      ctx.sfxAt('mystery-wrong', car.pos, true);
      const pl = ctx.player;
      pl.stack.add(part, part.position, { height: 1.1 });
      pl.dropTimer = 0.9;
    }
    function solve() {
      known = true; steps++;
      stopShow(); closeMarks(); car.tagUp = 0;
      car.model.setProblems([fault]);
      view(); car.markJobsDirty();
      if (!car.bossOnly) return;
      ctx.sfxAt('mystery-right', car.pos, true);
      if (first) ui.floatText(car.nose(_w, 2.4), 'Good eye!', 'good');
      const learnt = state.specials.learnt, fresh = list.filter((s) => s !== 'fine' && !learnt.includes(s));
      if (fresh.length) { learnt.push(...fresh); save(); ctx.honours?.learnt(); }
    }

    return {
      wants: () => (known || !car.bossOnly || job.state !== 'need' || job.incoming ? null : possible().filter((f) => !tried.has(f))),
      onLift(b) {
        bay = b;
        sy = createSymptoms(car.model);
        sy.beat = (name) => ctx.sfxAt('fault-' + name, car.pos);
        marks = {};
        SPOTS.forEach((id, i) => {
          const m = marks[id] = createCheckSpot(0.5);
          m.i = i; m.x = b.x + M.spots[id].x; m.z = b.z + M.spots[id].z;
          m.group.position.set(m.x, 0, m.z); m.set(0, null);
          ctx.root.add(m.group);
        });
      },
      /** One try per kind of part, the one picked up last first. */
      deliver(b) {
        const pl = ctx.player, items = pl.stack.items;
        if (known || flying) { if (known && job.state === 'need' && !job.incoming) return false; return true; }
        if (pl.stillT < TRY_STILL || b.phase !== 'up') return true;
        for (let i = items.length - 1; i >= 0; i--) {
          const type = items[i].userData.partType;
          if (!FAULTS.includes(type) || tried.has(type)) continue;
          tried.add(type);
          const part = pl.stack.takeAt(i);
          if (type === fault) { b.deliverPart(part, job, null, true); solve(); return true; }
          flying = true;
          hop(part, part.position, (out) => car.nose(out, 0.9), { duration: 0.34, height: 0.9, onComplete: () => wrong(part) });
          break;
        }
        return true;
      },
      update(dt) {
        t += dt;
        if (car.mode === 'lift' && marks && !known) look(dt);
        sy?.update(dt);
      },
      progress: () => steps,
      release() { stopShow(); closeMarks(); known = true; car.tagUp = 0; car.model.setProblems([fault]); view(); },
      finished() { stopShow(); closeMarks(); car.tagUp = 0; },
      state: () => ({ fault, seen: { ...seen }, here, tried: [...tried], known, showing: sy?.name || null }),
      dispose() { closeMarks(); sy?.dispose(); sy = null; },
    };
  },
});
