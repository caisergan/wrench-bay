// The rest of the icon family (recipe and helpers: icons-toy.js): settings, boosts, places on the map, staff and fittings, signs.
// Many of the things here also have a photograph (pics/); the icon stands in for it where the space is too small, in the plan of
// the Upgrades board (15 px), on tags in the world and on the map.
import { C, FACE_INK, S, STAR, box, disc, eyes, face, flat, hi, line, tok, txt } from './icons-toy.js';

const IRON = ['#8fa6b2', '#536b78', '#dbe7ec'], BUN = ['#eba45c', '#b06a2a', '#fbd3a0'], GREY = ['#a7b5bc', '#6b7e88', '#d5dde1'];
const dot = (x, y, r, col) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`;
const speaker = tok('M3.4 8.6h3.8l4.6-3.9v13.4l-4.6-3.9H3.4z', C.navy) + hi('M7.9 8.8l2.9-2.4', C.navy[2]);
const mobile = box(7.4, 2, 9.2, 18, 2.6, C.navy) + '<rect x="9.2" y="4.6" width="5.6" height="11" rx="1" fill="#8fe3d6"/>' + dot(12, 17.8, 1, '#fff6e6');
const dial = tok('M2.9 16.8a9.1 9.1 0 0 1 18.2 0z', C.navy, 1.6) + flat('M5.7 16.8a6.3 6.3 0 0 1 12.6 0z', '#fff6e6') + line('M12 16.2l3.5-4.7', C.coral[0], 2.4) + dot(12, 16.4, 1.9, C.navy[1]);
/** A flat round part: they lie on a pile. */
const puck = (y, [f, w, l]) => `<path d="M3.4 ${y}a8.6 3.3 0 0 1 17.2 0v2.7a8.6 3.3 0 0 1-17.2 0z" fill="${w}"/><ellipse cx="12" cy="${y}" rx="8.6" ry="3.3" fill="${f}"/>${hi(`M5.6 ${y - 0.3}c.8-1.1 2.4-1.7 4-1.9`, l)}`;
/** A shop front: awning in two colours over a wall. */
const awning = (c) => [0, 1, 2, 3].map((i) => `<path d="M${2 + i * 5} 4.2h5v5.4a2.5 2.5 0 0 1-5 0z" fill="${i % 2 ? '#fff6e6' : c[0]}"/>`).join('') + flat('M2 4.2a1.6 1.6 0 0 1 1.6-1.6h16.8A1.6 1.6 0 0 1 22 4.2v1.2H2z', c[1]);
const wall = (c = C.cream) => box(3.2, 7, 17.6, 12.6, 1.4, c);
/** Head and shoulders in shirt and cap, as the crew in the garage wears them. */
const worker = (shirt, cap, band) => S(
  tok('M4.2 19.4c0-4 3.3-6.4 7.8-6.4s7.8 2.4 7.8 6.4z', shirt, 1.4) + disc(12, 8.6, 4.9, ['#eeb98c', '#c08455'], 0.9) +
  `<path d="M6.9 7.9a5.1 5.1 0 0 1 10.2 0z" fill="${cap[0]}"/>` + line('M6.7 8h9.4', cap[1], 1.9) + (band ? line('M8 6.3h8', band, 1.3) : '') + flat('M9.9 13.3h4.2L12 16.3z', '#fff6e6'));

const rim = (y, col) => `<circle cx="12" cy="${y}" r="7.75" fill="none" stroke="${col}" stroke-width="2.9"/><path d="M4.4 ${y - 0.4}h15.2M12 ${y}v7.6" stroke="${col}" stroke-width="2.5"/>`;
const hand = (x, turn) => `<g transform="rotate(${turn} ${x} 8.4)">${box(x - 2.4, 5, 4.8, 6.4, 2.3, C.mustard)}</g>`;

export const THINGS = {
  // ---- settings
  sound: S(speaker + line('M15 8.7a4 4 0 0 1 0 5.4M18 5.9a8 8 0 0 1 0 11', C.teal[0], 2.1)),
  mute: S(speaker + line('M15.6 8.9l5.2 5.2M20.8 8.9l-5.2 5.2', C.coral[0], 2.5)),
  vibrate: S(mobile + line('M4.5 7.5c-1 2.2-1 5 0 7.2M19.5 7.5c1 2.2 1 5 0 7.2M1.7 5.9c-.9 3.3-.9 7 0 10.4M22.3 5.9c.9 3.3.9 7 0 10.4', C.teal[0], 1.8)),
  vibrateOff: S(mobile + line('M3.6 4.2l16.8 14.6', '#fff6e6', 4.6) + line('M3.6 4.2l16.8 14.6', C.coral[0], 2.5)),
  gear: S(['#6b7e88', '#a7b5bc'].map((c, i) => `<circle cx="12" cy="${12.8 - i * 1.6}" r="7.2" fill="none" stroke="${c}" stroke-width="4.4" stroke-dasharray="3.35 2.305"/><circle cx="12" cy="${12.8 - i * 1.6}" r="6.4" fill="${c}"/>`).join('') + dot(12, 11.2, 2.7, C.navy[1])),
  // ---- boosts
  capacity: S(puck(15.7, C.coral) + puck(10.7, C.mustard) + puck(5.7, C.teal)),
  price: S(disc(12, 11.2, 9.4, C.mustard) + dot(12, 11.2, 6.9, '#e9b03f') + txt('$', 12, 16, 13.5, '#fff6e6') + hi('M4.9 8.6a7.7 7.7 0 0 1 3.6-4', C.mustard[2])),
  speed: S(dial), gauge: S(dial),
  wrench: S(tok('M15.2 3.2a5 5 0 0 0-4.7 6.7l-6.3 6.3a2.3 2.3 0 0 0 3.3 3.3l6.3-6.3a5 5 0 0 0 6.7-4.7c0-.5-.1-1-.2-1.5l-3.1 3-2.7-.6-.6-2.7 3-3.1c-.5-.2-1.1-.4-1.7-.4z', IRON, 1.2) + hi('M12 7.5a3.4 3.4 0 0 1 1.9-2.6', IRON[2])),
  crate: S(box(2.8, 7.4, 18.4, 11.8, 2, C.wood) + line('M3.6 13.2h16.8', C.wood[1], 1.5) + line('M7.4 8v10.6M16.6 8v10.6', C.wood[1], 1.5) + line('M12 2.2v7.2M8.6 6.5 12 9.8l3.4-3.3', '#fff6e6', 4.6) + line('M12 2.2v7.2M8.6 6.5 12 9.8l3.4-3.3', C.teal[1], 2.6)),
  // ---- faces over people's heads
  happy: S(face(C.mustard, eyes(8.9) + flat('M6.7 12.2h10.6a5.3 5.3 0 0 1-10.6 0z', FACE_INK) + flat('M9.2 16.3a4 4 0 0 1 5.6 0 5.3 5.3 0 0 1-5.6 0z', C.coral[0]))),
  angry: S(face(C.red, line('M6.4 6.9l3.7 1.9M17.6 6.9l-3.7 1.9', FACE_INK, 2.2) + eyes(10.9) + line('M8.2 16.2c1.7-2.3 5.9-2.3 7.6 0', FACE_INK, 2.2))),
  // ---- signs
  tag: S(tok('M3.6 5.4a1.8 1.8 0 0 1 1.8-1.8h6.1c.5 0 .9.2 1.2.5l7.6 7.3a1.7 1.7 0 0 1 0 2.5l-5.3 5.3a1.7 1.7 0 0 1-2.4 0l-8.5-8.2a1.7 1.7 0 0 1-.5-1.2z', C.mustard, 1) + dot(7.9, 7.9, 1.9, C.mustard[1]) + line('M11.4 13.4l3-3M13.9 15.8l2-2', C.mustard[1], 1.5)),
  lock: S(line('M7.7 11V7.5a4.3 4.3 0 0 1 8.6 0V11', GREY[1], 2.7) + box(4.2, 9.4, 15.6, 10.4, 3, GREY) + dot(12, 13.5, 1.9, C.navy[1]) + line('M12 14v2.5', C.navy[1], 1.8) + hi('M6.3 13.4v-1.1a1 1 0 0 1 1-1', GREY[2])),
  // two hands on a steering wheel: "drive this" (the guide, game/guide.js). Large windows and no other colour in the middle: read at 28 px
  steer: S(rim(12.3, C.rubber[1]) + rim(11.2, C.rubber[0]) + disc(12, 11.2, 3, C.rubber, 0.7) + hand(3.4, 24) + hand(20.6, -24)),
  flag: S(line('M5.8 3.4v17.4', GREY[1], 2.5) + tok('M7.7 4.1c3-1.6 5 1.4 8 .4 1.5-.5 2.8-.6 3.9-.2v7.8c-1.1-.4-2.4-.3-3.9.2-3 1-5-2-8-.4z', C.coral, 1) + hi('M9 5.7c1.3-.4 2.3-.2 3.4.2', C.coral[2])),
  mapPin: S(tok('M12 19.9c-3.7-4.5-6.7-7.3-6.7-10.9a6.7 6.7 0 0 1 13.4 0c0 3.6-3 6.4-6.7 10.9z', C.coral, 1) + dot(12, 9, 2.7, '#fff6e6') + hi('M7.1 8.4a5 5 0 0 1 2.3-3.5', C.coral[2])),
  // a hole in the card where the star will be; a star you lost
  starEmpty: S(`<path d="${STAR}" transform="translate(0 .8)" fill="#e6d5b1" stroke="#e6d5b1" stroke-width="2.2" stroke-linejoin="round"/>` + line('M4.3 9.5l5.4-.8L12 3.7l2.3 5 5.4.8', '#cdb88c', 1.5)),
  // the three stars of a club car (label-job.js): its place, thin; one with a crack
  starOut: S(`<path d="${STAR}" transform="translate(0 .8)" fill="rgba(255,250,240,.1)" stroke="#8fa9b8" stroke-width="1.3" stroke-linejoin="round"/>`),
  starCrack: S(`<path d="${STAR}" transform="translate(0 .8)" fill="#8fa3af" stroke="#8fa3af" stroke-width="2" stroke-linejoin="round"/>` + line('M12.6 2.6l-2 5 3 2.6-3.2 3.6 1.9 3.4', '#2f4858', 1.9)),
  starLost: S(tok(STAR, GREY, 2.2) + line('M9.3 8.5l5.4 5.4M14.7 8.5l-5.4 5.4', '#fff6e6', 2.2)),
  trophy: S(line('M7 5.6H4c0 3.6 1.5 5.3 4 5.5M17 5.6h3c0 3.6-1.5 5.3-4 5.5', C.mustard[1], 2) + `<path d="M10.6 12h2.8v5h-2.8z" fill="${C.mustard[1]}"/>` + tok('M7 3.3h10V9a5 5 0 0 1-10 0z', C.mustard, 1.2) + box(7, 16.4, 10, 3.4, 1.4, C.navy) + hi('M8.5 5v3.4', C.mustard[2])),
  sparkle: S(tok('M10.6 3.8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', ['#ffe27a', '#c79021'], 1.2) + tok('M18.9 2.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z', ['#ffe27a', '#c79021'], .8, .8)),
  rescueTruck: S(tok('M12 3.8l8.8 14.8H3.2z', C.mustard, 2.6) + line('M12 8.7v4.6', FACE_INK, 2.6) + dot(12, 16.7, 1.5, FACE_INK)),
  // ---- places on the map
  wash: S(tok('M11.4 3.2c3 4.3 6.3 6.9 6.3 10.7a6.3 6.3 0 0 1-12.6 0c0-3.8 3.3-6.4 6.3-10.7z', C.blue, 1) + hi('M7.5 14.2a4.2 4.2 0 0 0 2.5 3.5', C.blue[2], 1.7) + dot(19.3, 5.6, 2.1, C.blue[0]) + dot(18.7, 5, .8, '#eaf6fd') + dot(4.5, 6.4, 1.4, C.blue[0])),
  lounge: S(line('M5.6 19v1.6M18.4 19v1.6', C.wood[1], 2) + box(4.6, 4.6, 14.8, 10, 3.2, C.teal, 0) + box(6, 11.2, 12, 4.6, 1.6, ['#63cfc1', '#2a9d8f']) + box(1.8, 9.6, 4.6, 8, 2.2, ['#2a9d8f', '#175a51']) + box(17.6, 9.6, 4.6, 8, 2.2, ['#2a9d8f', '#175a51']) + hi('M7 7.3a1.5 1.5 0 0 1 1.5-1.3h3', C.teal[2])),
  pump: S(line('M15 9.4h1.5a1.5 1.5 0 0 1 1.5 1.5v5a1.8 1.8 0 0 0 3.6 0V8.2l-2.5-2.6', C.navy[1], 1.9) + box(3.4, 2.8, 11.8, 17, 2.6, C.coral) + '<rect x="5.6" y="5.2" width="7.4" height="5" rx="1.2" fill="#eaf6fd"/>' + flat('M9.3 12.2c1.5 1.8 2.2 2.7 2.2 3.7a2.2 2.2 0 0 1-4.4 0c0-1 .7-1.9 2.2-3.7z', '#fff6e6')),
  diner: S(box(3.2, 16.2, 17.6, 3.2, 1.6, BUN) + box(2.6, 13.2, 18.8, 3, 1.5, ['#8a5a3c', '#5f3a24'], 0) + line('M3.2 11.8c1.5 1.6 2.9 1.6 4.4 0 1.5 1.6 2.9 1.6 4.4 0 1.5 1.6 2.9 1.6 4.4 0 1.5 1.6 2.9 1.6 4.4 0', C.green[0], 2.2) + flat('M2.8 10.8c0-4.5 4-7.6 9.2-7.6s9.2 3.1 9.2 7.6z', BUN[0]) + line('M8 7.2h.6M12 5.7h.6M15.6 7.4h.6', '#fff6e6', 1.6)),
  showroom: S(wall() + '<rect x="5.2" y="10.4" width="13.6" height="7.2" rx="1" fill="#bfe6ee"/>' + flat('M6.7 16.2v-1.7c0-.6.4-1 1-1.2l1.3-.3 1-1.5c.2-.4.6-.6 1.1-.6h2.3c.4 0 .8.2 1 .5l1.2 1.6 1.1.3c.4.1.7.5.7 1v1.9z', C.coral[0]) + dot(9, 16.3, 1.3, C.rubber[1]) + dot(15.1, 16.3, 1.3, C.rubber[1]) + awning(C.coral)),
  quickfit: S(box(3.6, 9, 16.8, 10.6, 1.2, C.cream) + `<path d="M6.4 11.8h11.2v7.8H6.4z" fill="${C.teal[0]}"/>` + line('M7.2 14.4h9.6M7.2 17h9.6', C.teal[1], 1.5) + tok('M12 3.4l9 5.4v1.2H3V8.8z', C.mustard, 1.6)),
  ferry: S(line('M1.9 21c1.7-1.3 3.3-1.3 5 0 1.7 1.3 3.4 1.3 5.1 0 1.7-1.3 3.4-1.3 5.1 0 1.7 1.3 3.3 1.3 5 0', C.blue[0], 1.9) + box(13, 2.6, 3.4, 5, 1, C.navy, 0) + box(5.6, 6.4, 12.8, 6.6, 1.8, C.cream, 0) + '<path d="M7.6 8.6h2.2v2.2H7.6zM10.9 8.6h2.2v2.2h-2.2zM14.2 8.6h2.2v2.2h-2.2z" fill="#7cc4dc"/>' + tok('M2.9 13h18.2l-2.3 5H5.2z', C.coral, 1.4, 1.3)),
  depot: S(wall(C.wood) + box(6, 12, 5.2, 5, .8, ['#f3cd9f', '#c98f55'], 1) + line('M8.6 12v5', C.wood[1], 1.2) + `<path d="M13.2 11.8h5v7.8h-5z" fill="${C.navy[0]}"/>` + dot(16.9, 15.9, .8, C.mustard[0]) + awning(C.teal)),
  academy: S(flat('M5.9 11v5.3c0 1.7 2.7 3 6.1 3s6.1-1.3 6.1-3V11z', C.navy[1]) + tok('M12 4.2l9.4 4.5L12 13.2 2.6 8.7z', C.navy, 1.4, 1.3) + line('M12 8.7l7.2 1.6v5', C.mustard[0], 1.7) + `<path d="M17.8 14.8h2.8l.4 4h-3.6z" fill="${C.mustard[0]}"/>` + hi('M6.3 8.4l5-2.4', C.navy[2])),
  // ---- the crew
  painter: worker(['#fffaf0', '#cbb58c'], C.violet), mechanic: worker(['#4a7fb5', '#2b5580'], C.teal), valet: worker(C.teal, C.navy, C.mustard[0]), tech: worker(C.rubber, C.rubber, C.mustard[0]),
  // ---- fittings. lift: the car is var(--c)
  lift: S('<path d="M5.6 12.4V9.8c0-.9.6-1.6 1.4-1.8l1.5-.4 1.4-2.3c.4-.6 1-1 1.7-1h2.9c.6 0 1.2.3 1.6.8l1.7 2.4 1 .3c.8.2 1.3.9 1.3 1.7v2.9z" style="fill:var(--c,#5aa9e6)"/>' + flat('M10.3 7.7l.9-1.5c.1-.2.3-.3.6-.3h.7v1.8zM13.6 5.9h.8c.2 0 .4.1.5.3l1.1 1.5h-2.4z', '#eaf6fd') +
    dot(9, 12.5, 1.7, C.rubber[1]) + dot(16, 12.5, 1.7, C.rubber[1]) + `<rect x="4" y="14" width="16" height="3" rx="1.2" fill="${C.navy[1]}"/>` + box(1.8, 3, 3.6, 16.4, 1.3, C.coral) + box(18.6, 3, 3.6, 16.4, 1.3, C.coral)),
  booth: S(flat('M4.6 8.6h14.8v11H4.6z', C.navy[1]) + flat('M6.6 17.6v-2.3c0-.7.5-1.2 1.1-1.4l1.7-.5 1.3-2c.300-.5.8-.7 1.3-.7h1.9c.5 0 1 .2 1.3.7l1.2 2 .9.4c.500.2.9.7.9 1.3v2.5z', C.violet[0]) + dot(9, 17.8, 1.5, C.rubber[1]) + dot(15.2, 17.8, 1.5, C.rubber[1]) + tok('M2.8 7.2 12 3.2l9.2 4v12.2h-2.6V8.9H5.4v10.5H2.8z', C.steel, 1)),
  irlamp: S(box(2.4, 3, 19.2, 6.6, 2.2, C.navy) + '<rect x="4.7" y="4.7" width="4" height="3" rx="1" fill="#ff9a4c"/><rect x="10" y="4.7" width="4" height="3" rx="1" fill="#ff9a4c"/><rect x="15.3" y="4.7" width="4" height="3" rx="1" fill="#ff9a4c"/>' + line('M6.7 13.6c1.7 1.2-1.7 2.5 0 3.7s-1.7 2.4 0 3.5M12 13.6c1.7 1.2-1.7 2.5 0 3.7s-1.7 2.4 0 3.5M17.3 13.6c1.7 1.2-1.7 2.5 0 3.7s-1.7 2.4 0 3.5', C.coral[0], 2)),
  stripes: S(`<path d="M5.3 5.2h1.7v3.6H5.3zM17 5.2h1.7v3.6H17zM5.3 14.4h1.7V18H5.3zM17 14.4h1.7V18H17z" fill="${C.rubber[1]}"/>` + box(6.2, 1.8, 11.6, 18.4, 4.4, C.blue) + '<path d="M9 2.2h2v18H9zM13 2.2h2v18h-2z" fill="#fff6e6"/>' + flat('M7.9 8.6c0-.8.5-1.3 1.2-1.5 1.9-.4 3.9-.4 5.8 0 .7.2 1.2.7 1.2 1.5l-.7 1.9H8.6zM8.6 14.6h6.8l.5 1.7c-2.6.6-5.2.6-7.8 0z', C.navy[1])),
  // what the diner serves: the outlines of models/play/dishes.js
  lunch: S(line('M8.6 7.4V5.6a1.6 1.6 0 0 1 1.6-1.6h3.6a1.6 1.6 0 0 1 1.6 1.6v1.8', C.steel[1], 2) + box(2.8, 7.4, 18.4, 11.6, 2.6, C.coral) + '<rect x="2.8" y="11.6" width="18.4" height="2.6" fill="#fff6e6"/>' + ['7', '14.6'].map((x) => `<rect x="${x}" y="10.6" width="2.4" height="4.6" rx=".8" fill="#c9d3d8"/>`).join('')),
  burger: S(tok('M3.4 15.6h17.2l-1.5 3.4a1.6 1.6 0 0 1-1.5 1H6.4a1.6 1.6 0 0 1-1.5-1z', C.coral, 1) + box(3.2, 12.4, 17.6, 3.4, 1.6, ['#7a4528', '#54301c'], 0.6) + flat('M3 11.6c2 0 2 1.6 4 1.6s2-1.6 4-1.6 2 1.6 4 1.6 2-1.6 4-1.6h2v1.9H3z', '#6cbb4d') +
    tok('M3.6 9.8C3.6 5.6 7.4 3 12 3s8.4 2.6 8.4 6.8z', ['#eaa648', '#b9742a'], 1.2) + ['8 6.6', '12 5.2', '16 6.8', '11.4 8.2'].map((p) => `<ellipse cx="${p.split(' ')[0]}" cy="${p.split(' ')[1]}" rx="1" ry=".7" fill="#fff0cc"/>`).join('')),
  pie: S(disc(12, 14.4, 9.4, C.cream, 1.4) + tok('M12 20.2 3.9 8.4C6.2 6.4 9 5.4 12 5.4s5.8 1 8.1 3z', ['#6b58bd', '#43358a'], 1.2) + line('M4 8.6C6.2 6.7 9 5.7 12 5.7s5.8 1 8 2.9', '#eab15f', 3) + line('M9 9.6l5.2 6M15 9.6l-5.2 6', '#f3cd8b', 1.7)),
  shake: S(line('M13.4 7.6 16.2 1.6h2.6', C.coral[0], 1.9) + tok('M5.8 8.8h12.4l-1.9 10.4a2 2 0 0 1-2 1.6H9.7a2 2 0 0 1-2-1.6z', ['#f58fae', '#c45c80'], 1.2, 1.2) + tok('M5 8.4C5 5.8 7 5.6 8 5.2 8.8 3.6 10.2 3 11.8 3s3.2.8 3.9 2.2c1.4.4 3.3.7 3.3 3.2z', ['#fffaf2', '#dccdb4'], 1, 1) + '<circle cx="10.6" cy="3" r="1.7" fill="#e0313f"/>'),
  coffee: S(line('M8 2.2c1.1 1-1.1 2 0 3.2M12.2 2.2c1.1 1-1.1 2 0 3.2', C.wood[0], 1.7) + line('M16.6 10h1.2a2.7 2.7 0 0 1 0 5.4h-1.2', C.cream[1], 2.2) + tok('M4.2 8.2h12.2v6.9a4.2 4.2 0 0 1-4.2 4.2H8.4a4.2 4.2 0 0 1-4.2-4.2z', ['#fffaf0', '#cbb58c'], 1.2) + '<rect x="4.2" y="8" width="12.2" height="2.7" rx="1.3" fill="#7a4d30"/>'),
  billboard: S(line('M8 15v6M16 15v6', GREY[1], 2.3) + box(1.8, 3, 20.4, 11.4, 2, C.coral) + '<rect x="4" y="5" width="16" height="7.4" rx="1" fill="#fff6e6"/>' + line('M6.4 7.5h5M6.4 9.9h3.2', C.navy[0], 1.5) + flat('M15.9 5.9l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2L13 8l2-.3z', C.mustard[0])),
  glass: S(line('M12 12.6v6.6M7.9 20.2h8.2', C.steel[1], 2.2) + tok('M4.2 4h15.6L12 12.2z', ['#9bd8f2', '#4f93bb'], 1.4, 1.2) + line('M14.8 2.2l-3.3 6.6', C.wood[1], 1.4) + dot(12.2, 7.6, 2, C.coral[0]) + dot(18.9, 9.9, 1, C.mustard[0]) + dot(4.9, 9.6, .8, C.mustard[0])),
  camera: S(box(7.6, 3.2, 8.8, 5, 1.8, C.navy, 0) + box(2, 6, 20, 13, 3.2, C.navy) + disc(12, 12.3, 5, C.steel, .8) + dot(12, 12.3, 3.2, C.blue[1]) + dot(10.9, 11.2, 1, '#eaf6fd') + dot(18.7, 9, 1.3, C.mustard[0])),
  // spray gun, its cup in the paint colour var(--c)
  sprayGun: S('<rect x="6.6" y="2" width="6.8" height="6.8" rx="1.8" style="fill:var(--c,#f26b5b)"/>' + `<rect x="8.9" y="8" width="2.2" height="2.2" fill="${IRON[1]}"/>` + tok('M4.4 10h12v3.4H11L9.7 19.6H5.9z', IRON, 1.2) + box(16.6, 9.8, 2.4, 4, .9, C.mustard, .6) + '<g style="fill:var(--c,#f26b5b)"><circle cx="21.2" cy="8" r="1.1"/><circle cx="21.8" cy="11.8" r="1.1"/><circle cx="21.2" cy="15.6" r="1.1"/></g>'),
};
