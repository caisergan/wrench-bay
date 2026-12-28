// Interface and rewards. Moulded keys, cardboard, and the small instruments, all in D major pentatonic.
import { buf, mix, press, room, eq, white, decay, lerp, toPeak } from '../lib/dsp.mjs';
import { layers, glock, marimba, kalimba, coin, plastic, wood, steel, flick, puff, rubber } from '../lib/things.mjs';

export default {
  // a moulded key: the snap of the dome first, then the key bottoms out; the way up is lighter and higher
  click: { cls: 'key', n: 5, make: (i, r) => press(layers(0.09, [
    [toPeak(plastic(r, 1500 * r.pm(0.05), { ring: 0.012, contact: 0.00025 })), 0, 0.3],
    [toPeak(plastic(r, 430 * r.pm(0.05), { ring: 0.034, contact: 0.0007 })), r.in(0.006, 0.009), 1],
    [toPeak(wood(r, 760 * r.pm(0.05), { ring: 0.02 })), 0.008, 0.32]]), 2.6) },
  click_up: { cls: 'key', n: 5, trim: -7, make: (i, r) => layers(0.07, [
    [toPeak(plastic(r, 880 * r.pm(0.05), { ring: 0.02, contact: 0.0004 })), 0, 1], [toPeak(plastic(r, 2100 * r.pm(0.05), { ring: 0.01, contact: 0.0002 })), 0.003, 0.35]]) },

  // the notes that climb (played at any step of the scale by the game, see src/audio/sounds.js)
  kalimba: { keep: 50, cls: 'often', notes: ['D5', 'F#5', 'B5', 'E6', 'A6'], make: (n, r) => kalimba(n, r, { dur: 0.55 }) },
  glock: { keep: 50, cls: 'reward', notes: ['A5', 'D6', 'F#6', 'B6', 'E7', 'A7'], make: (n, r) => room(glock(n, r, { dur: 1.0 }), { wet: 0.1, rt: 0.3 }), fout: 0.12 },
  marimba: { keep: 50, cls: 'action', notes: ['D5', 'F#5', 'B5', 'E6'], make: (n, r) => marimba(n, r, { dur: 0.6 }), fout: 0.08 },
  coin: { keep: 50, cls: 'often', notes: ['A5', 'D6', 'F#6', 'B6', 'E7', 'A7'], make: (n, r) => coin(n, r) },

  // money: a wad of paper lands; a wad riffled by a thumb; one bill counted off
  paper: { cls: 'often', n: 6, trim: -2, make: (i, r) => layers(0.13, [
    [flick(r, 1500 * r.pm(0.15), 0.06), 0, 0.8], [flick(r, 3400 * r.pm(0.1), 0.025), 0.004, 0.5], [toPeak(wood(r, 330 * r.pm(0.08), { ring: 0.024, contact: 0.002 })), 0.002, 0.24]]) },
  riffle: { keep: 34, cls: 'often', n: 5, make: (i, r) => {
    const b = buf(0.34), n = 11 + Math.floor(r() * 3); let t = 0.002;
    for (let k = 0; k < n; k++) { const u = k / n; mix(b, flick(r, lerp(1900, 3800, u) * r.pm(0.12), 0.026), t, (k ? (0.6 + 0.4 * Math.sin(Math.PI * u)) * r.pm(0.25) : 0.9)); t += lerp(0.026, 0.012, u) * r.pm(0.15); }
    return mix(b, toPeak(wood(r, 340, { ring: 0.04, contact: 0.0016 })), t + 0.012, 0.4);
  } },
  pay: { cls: 'often', n: 8, trim: -5, make: (i, r) => layers(0.05, [
    [flick(r, 3000 * r.pm(0.14), 0.022), 0, 0.75], [toPeak(wood(r, 1080 * r.pm(0.07), { ring: 0.018, contact: 0.0005 })), 0.004, 0.5]]) },
  // a clockwork spring wound up one notch
  wind: { cls: 'often', n: 5, make: (i, r) => press(layers(0.13, [
    [toPeak(steel(r, 1700 * r.pm(0.04), { ring: 0.03, contact: 0.0003 })), 0, 0.55], [toPeak(steel(r, 2300 * r.pm(0.04), { ring: 0.035 })), r.in(0.026, 0.032), 0.8], [toPeak(plastic(r, 620 * r.pm(0.05))), 0.029, 0.6]]), 2) },

  // bought an upgrade: the spring lets go, three wooden notes up and a bell on top
  upgrade: { keep: 48, tuned: true, cls: 'reward', n: 2, fout: 0.15, make: (i, r) => {
    const b = buf(1.15); let t = 0;
    for (let k = 0; k < 7; k++) { mix(b, toPeak(steel(r, 1500 + k * 190, { ring: 0.022, contact: 0.0003, dur: 0.06 })), t, 0.13 + 0.03 * k); t += 0.034 - k * 0.0025; }
    const tune = i ? ['D5', 'A5', 'B5'] : ['D5', 'F#5', 'A5'];
    tune.forEach((n, k) => mix(b, toPeak(marimba(n, r)), 0.17 + k * 0.078 + r.in(0, 0.004), 0.5 + k * 0.05));
    mix(b, toPeak(glock('D6', r, { dur: 0.75 })), 0.17 + 3 * 0.078, 0.5); mix(b, toPeak(glock(i ? 'F#6' : 'A6', r, { dur: 0.75, hard: 0.6 })), 0.17 + 3 * 0.078 + 0.012, 0.24);
    return room(b, { wet: 0.13, rt: 0.32 });
  } },
  // something new: a box lid pops, then the little orchestra runs up the chord and lands on it
  unlock: { keep: 48, tuned: true, cls: 'big', n: 2, fout: 0.25, make: (i, r) => {
    const b = buf(1.9);
    mix(b, toPeak(wood(r, 330, { ring: 0.07, contact: 0.0012 })), 0, 0.5); mix(b, puff(r, 0.09, 1700, 0.6, 0.003), 0.004, 0.35);
    const tune = i ? ['D5', 'E5', 'A5', 'B5'] : ['D5', 'F#5', 'A5', 'B5'], step = 0.092;
    tune.forEach((n, k) => { mix(b, toPeak(marimba(n, r, { dur: 0.9 })), 0.07 + k * step + r.in(0, 0.005), 0.55); mix(b, toPeak(kalimba(n, r)), 0.07 + k * step + 0.006, 0.16); });
    const land = 0.07 + 4 * step + 0.02;
    for (const [n, g, d] of [['D5', 0.42, 0], ['A5', 0.36, 0.008], ['D6', 0.5, 0.014]]) mix(b, toPeak(marimba(n, r, { dur: 1.1 })), land + d, g);
    for (const [n, g, d] of [['D6', 0.34, 0.004], ['F#6', 0.26, 0.05], ['A6', 0.22, 0.1], ['D7', 0.16, 0.16]]) mix(b, toPeak(glock(n, r, { dur: 1.3, hard: 0.7 })), land + d, g);
    return room(b, { wet: 0.16, rt: 0.4 });
  } },
  // no: two dull knocks on wood, the second lower. Never a buzzer.
  error: { tuned: true, cls: 'alert', n: 2, trim: -2, make: (i, r) => {
    const b = buf(0.42);
    [['F#4', 0], [i ? 'B3' : 'D4', 0.115]].forEach(([n, t], k) => { mix(b, decay(toPeak(marimba(n, r, { dur: 0.22, soft: 1.5 })), 0.0005, 0.2), t, 0.8); mix(b, toPeak(wood(r, k ? 410 : 520, { ring: 0.035 })), t, 0.5); mix(b, toPeak(rubber(r, 170)), t, 0.22); });
    return eq(b, 'lp', 3600);
  } },

  // the car is finished: a roll up the chord; the last note is played by the game and climbs with the streak
  done: { keep: 48, tuned: true, cls: 'reward', n: 3, fout: 0.12, make: (i, r) => {
    const b = buf(0.95), tune = [['D5', 'F#5', 'A5'], ['D5', 'A5', 'B5'], ['F#5', 'A5', 'B5']][i];
    tune.forEach((n, k) => { mix(b, toPeak(marimba(n, r)), k * 0.082 + r.in(0, 0.005), 0.6 + k * 0.06); mix(b, toPeak(glock(n, r, { dur: 0.6, hard: 0.5 })), k * 0.082 + 0.004, 0.12); });
    for (const [n, g] of [['D5', 0.4], ['A5', 0.34]]) mix(b, toPeak(marimba(n, r)), 0.262, g);
    mix(b, decay(eq(white(0.12, r), 'hp', 6200), 0.004, 0.1), 0.258, 0.05);
    return room(b, { wet: 0.14, rt: 0.32 });
  }, info: { land: 0.262 } },
};
