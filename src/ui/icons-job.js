// Signs for the two special jobs (docs/gameplay-overhaul/ONLY-YOU.md): the "?" and the beacon, and what can be seen or heard
// on a car with a mystery fault. Same family and rules as icons-toy.js, but the signs stand at 22 px, so one big shape each.
import { S, C, tok, box, disc, flat, line, hi } from './icons-toy.js';

const INK = C.navy[1];
const puff = (c, eye) => tok('M7.2 17.5a4 4 0 0 1-.6-7.9A5.3 5.3 0 0 1 16.6 8.2 4.7 4.7 0 0 1 17 17.5z', c, 1.6) + hi('M7.8 11.2a4 4 0 0 1 3.3-4', c[2], 1.5) + eye;

export const JOB_ICONS = {
  mystery: S(`<path d="M7.7 8.3a4.3 4.3 0 1 1 6.7 3.6c-1.6 1-2.4 1.9-2.4 3.5" transform="translate(0 1.4)" fill="none" stroke="${C.violet[1]}" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="12" cy="21" r="2.2" fill="${C.violet[1]}"/><path d="M7.7 8.3a4.3 4.3 0 1 1 6.7 3.6c-1.6 1-2.4 1.9-2.4 3.5" fill="none" stroke="#7c6dc4" stroke-width="4" stroke-linecap="round"/><circle cx="12" cy="19.9" r="2.2" fill="#7c6dc4"/>`),
  // light bar on a roof: two lamps on one foot
  beacon: S(box(2.5, 14.5, 19, 4, 1.6, C.navy) + tok('M4.5 14V10.5a3 3 0 0 1 3-3H11V14z', C.red, 1) + tok('M13 14V7.5h3.5a3 3 0 0 1 3 3V14z', C.blue, 1) +
    hi('M6.3 11a1.7 1.7 0 0 1 1.7-1.7', '#ffc9c0', 1.5) + hi('M15 9.3h1.3', '#dff2ff', 1.5) + line('M7.5 4.3l-1-1.8M16.5 4.3l1-1.8M12 3.9V1.8', C.mustard[0], 1.9)),
};

// ---- what was seen at a check spot; the names are the ones setMystery() takes
export const SIGNS = {
  fine: S(line('M5.5 13.2l4.3 4.3 9-9.6', C.teal[1], 3.8) + line('M5.5 12l4.3 4.3 9-9.6', C.teal[0], 3.8)),
  tick: S(disc(6.5, 11.5, 3.2, C.mustard) + line('M12.3 7.7a6 6 0 0 1 0 7.6M16.3 4.8a10.3 10.3 0 0 1 0 13.4', INK, 2.3)),
  knock: S(tok('M12 2.2l2.3 4.5 4.5-2-1.3 4.7 4.5 2.1-4.5 2.2 1.3 4.6-4.5-1.9L12 21l-2.3-4.6-4.5 1.9 1.3-4.6L2 11.5l4.5-2.1-1.3-4.7 4.5 2z', C.coral, 1.2, 1.2) + disc(12, 11.5, 3.3, C.mustard, 0.8)),
  // the battery: a dead bulb
  click: S(box(8.7, 15.5, 6.6, 3.8, 1.3, C.steel) + tok('M12 2.5a6.5 6.5 0 0 0-3.6 11.9h7.2A6.5 6.5 0 0 0 12 2.5z', ['#d7cfb8', '#a3997c', '#f6f0df'], 1) +
    line('M9.7 10.2l1.5-2 1.6 2 1.5-2', '#8a7f61', 1.5) + line('M3.7 3.8l16.6 14.4', C.red[0], 2.5)),
  wobble: S(disc(12, 11.2, 6.7, C.rubber) + `<circle cx="12" cy="11.2" r="3" fill="${C.steel[0]}"/>` + line('M3 6.7c-1.4 3-1.4 6 0 9M21 6.7c1.4 3 1.4 6 0 9', C.red[0], 2.2)),
  // the tail from behind, one corner down
  sag: S(`<path d="M2.5 20.8h19" stroke="${C.navy[2]}" stroke-width="1.6" stroke-linecap="round"/><rect x="4" y="13.5" width="4" height="6.4" rx="1.4" fill="${INK}"/><rect x="15.4" y="16.6" width="5.4" height="3.4" rx="1.6" fill="${INK}"/>` +
    `<g transform="rotate(13 12 11)">${tok('M7.6 4.2h8.8l1.8 4.6H5.8z', C.blue, 1.2, 0)}${box(3.2, 8.4, 17.6, 6.2, 2, C.coral, 1.4)}${line('M6.1 11.4h.8M17.1 11.4h.8', '#ffe9a8', 2.4)}</g>`),
  blueSmoke: S(puff(['#8fc3ea', '#4d86b5', '#d9eefc'], '')),
  blackSmoke: S(puff(['#525b68', '#262c36', '#8e98a5'], '')),
  // a tail lamp that cuts out
  flicker: S(box(2.5, 5.5, 19, 11, 3, C.red) + flat('M13.8 5.5h4.7a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-7.7l2.4-4.7h-2.7z', '#7a4a45') + line('M14 4l-3 7h3.2l-3 7', '#ffe9a8', 2)),
  drips: S(tok('M12 2.5c3 3.7 4.7 5.8 4.7 8.3a4.7 4.7 0 0 1-9.4 0c0-2.5 1.7-4.6 4.7-8.3z', ['#4a3b34', '#241b17', '#9c8579'], 0.8, 1) + hi('M9.9 10.8a2.2 2.2 0 0 0 1.3 2', '#b09a8d', 1.5) +
    `<ellipse cx="12" cy="20" rx="8" ry="2.1" fill="#3a2d27"/>`),
};
