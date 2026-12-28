// The icon family of the remade interface: little die-cast tokens. icons.js mixes them in under their old names.
//
// One recipe for all, so they read as one set next to the pictures of the 3D models:
//   grid    24 x 24, the drawing fills about 20 x 20 and stands on y = 21.5
//   form    big plain shapes with round corners, no outline: neighbours differ in lightness, not by a line
//   depth   every shape has a side wall 1.6 units deep in its own darker colour, straight down (tok)
//   light   from the upper left: a pale edge there (hi), never a gradient
//   detail  nothing thinner than 1.4 units; at 24 px on a phone that is still a clear mark
// Single-colour signs (pause, close, check, arrow, play) take their colour from --ico, so they fit any key.
export const S = (body) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

// colour families: [face, side wall, light]
export const C = {
  coral: ['#f26b5b', '#b9402f', '#ffab9c'], mustard: ['#f6c453', '#c07f1c', '#ffe9a8'], teal: ['#35b3a3', '#1c7468', '#8fe3d6'],
  green: ['#5fbf6a', '#38843f', '#b5eeb9'], cream: ['#fff6e6', '#d3bb93', '#ffffff'], navy: ['#3d5b6d', '#1f3340', '#7c9aab'],
  blue: ['#5aa9e6', '#3076b0', '#b3defb'], violet: ['#9b8fd4', '#6257a3', '#d6d0f3'], steel: ['#c9d3d8', '#8597a1', '#f7fafb'],
  rubber: ['#46505f', '#232932', '#7a8696'], red: ['#d94f3f', '#8f2d20', '#ff9d8c'], wood: ['#d9a066', '#9a6636', '#f3cd9f'],
};
const D = 1.6;
/** A token from a path: side wall below, face on top. r = corner softness (a stroke in the same colour). */
export const tok = (d, [f, s], r = 1.2, depth = D) =>
  `<path d="${d}" transform="translate(0 ${depth})" fill="${s}" stroke="${s}" stroke-width="${r}" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="${f}" stroke="${f}" stroke-width="${r}" stroke-linejoin="round"/>`;
export const box = (x, y, w, h, rx, [f, s], depth = D) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h + depth}" rx="${rx}" fill="${s}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
export const disc = (x, y, r, [f, s], depth = D) =>
  `<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0v${depth}a${r} ${r} 0 0 1 ${-2 * r} 0z" fill="${s}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
export const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
export const line = (d, col, w = 1.6) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Light on the upper left edge. */
export const hi = (d, col, w = 1.3) => line(d, col, w);
export const txt = (t, x, y, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-weight="700" font-size="${size}" fill="${fill}">${t}</text>`;
/** One-colour sign with its own darker foot. */
export const sign = (d, w = 3.4) => `<path d="${d}" transform="translate(0 1.3)" fill="none" stroke="rgba(20,35,44,.28)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="var(--ico,#fff6e6)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const STAR = 'M12 2.9l2.55 5.25 5.75.8-4.2 4 1.05 5.7L12 15.95l-5.15 2.7 1.05-5.7-4.2-4 5.75-.8z';
const star = (c) => tok(STAR, c, 2.2);
export const FACE_INK = '#1f3340';
export const face = (c, body) => disc(12, 11.2, 9.4, c) + body;
export const eyes = (y) => `<circle cx="8.7" cy="${y}" r="1.7" fill="${FACE_INK}"/><circle cx="15.3" cy="${y}" r="1.7" fill="${FACE_INK}"/>`;
const FLAME = 'M12.3 2.2c.4 3 5.9 5.7 5.9 11a6.2 6.2 0 0 1-12.4 0c0-2.4 1.2-4 2.4-5.3.2 1.5.9 2.4 1.9 2.6-.4-3.3.6-6.4 2.2-8.3z';
const BOLT = 'M13.6 2.4 5.6 12.3h4.7l-1.3 7.8 8.8-10.7h-5z';

export const TOY = {
  // ---- money, rewards
  cash: S(
    `<rect x="2" y="13" width="20" height="8" rx="2.4" fill="${C.green[1]}"/><path d="M2.8 17h18.4" stroke="#cfeccf" stroke-width="1.3"/>` +
    `<rect x="2" y="4.4" width="20" height="13" rx="2.4" fill="${C.green[1]}"/><rect x="2" y="4" width="20" height="11.6" rx="2.4" fill="${C.green[0]}"/>` +
    `<circle cx="12" cy="9.8" r="3.5" fill="#e4f8e2"/>${txt('$', 12, 12.3, 7, C.green[1])}<circle cx="5.5" cy="9.8" r="1.2" fill="#d3f2d2"/><circle cx="18.5" cy="9.8" r="1.2" fill="#d3f2d2"/>${hi('M4.4 5.6h7', C.green[2])}`),
  coins: S(disc(9, 14.8, 6.2, C.mustard, 2.6) + `<circle cx="9" cy="14.8" r="3.5" fill="#e2a838"/>` + disc(15.6, 7.6, 5.4, C.mustard, 2.2) + `<circle cx="15.6" cy="7.6" r="3" fill="#e2a838"/>` + hi('M11.9 5.7a4.2 4.2 0 0 1 2.5-2', C.mustard[2]) + hi('M4.5 13.2a5 5 0 0 1 2.7-2.9', C.mustard[2])),
  gem: S(
    flat('M6.8 4.2h10.4l4.6 5.7L12 21.8 2.2 9.9z', '#2f9d90') + flat('M6.8 2.8h10.4l4.6 5.7L12 20.4 2.2 8.5z', '#4fd0c0') +
    flat('M6.8 2.8 2.2 8.5h5.3z', '#8ff0e2') + flat('M6.8 2.8h10.4l-2.3 5.7H7.5z', '#c9fbf3') + flat('M17.2 2.8l4.6 5.7h-6.9z', '#6fe0d1') +
    flat('M7.5 8.5h7.4L12 20.4z', '#5fdccc') + flat('M14.9 8.5h6.9L12 20.4z', '#38b3a4')),
  star: S(star(C.mustard) + hi('M8.3 8.9l2-.3.9-1.9', C.mustard[2], 1.5)),
  starGold: S(star(['#ffcf3f', '#c07f1c']) + hi('M8.3 8.9l2-.3.9-1.9', '#fff3c2', 1.5)),
  crown: S(tok('M3.3 6.8l4.5 3.7L12 4l4.2 6.5 4.5-3.7-1.6 11H4.9z', C.mustard, 1.6) + `<circle cx="12" cy="13.8" r="2" fill="${C.coral[0]}"/><circle cx="7.3" cy="14.3" r="1.2" fill="${C.mustard[2]}"/><circle cx="16.7" cy="14.3" r="1.2" fill="${C.mustard[2]}"/>` + hi('M4.6 8.9l.8 5.4', C.mustard[2])),
  // ---- keys of the HUD
  clipboard: S(box(3.6, 3.6, 16.8, 16.2, 3, C.mustard, 1.8) + `<rect x="6" y="6.2" width="12" height="11.8" rx="1.4" fill="#fff6e6"/>` + box(8.2, 2, 7.6, 4, 1.6, C.navy, 1) +
    line('M8 10.8l1.2 1.2 2-2.3', C.teal[1], 1.7) + line('M13 11h3', '#c9b48d', 1.7) + line('M8 15l1.2 1.2 2-2.3', C.teal[1], 1.7) + line('M13 15.2h3', '#c9b48d', 1.7)),
  bag: S(line('M8.3 9V6.7a3.7 3.7 0 0 1 7.4 0V9', C.mustard[0], 2.1) + tok('M4.9 8h14.2l1.1 11.4H3.8z', C.teal, 1.8) + flat('M8.3 13.1l1.8-2h3.8l1.8 2-3.7 4.4z', '#fff6e6') + hi('M5.6 9.2l-.5 5', C.teal[2])),
  x2: S(box(2, 3.2, 20, 16, 5, C.coral, 2) + txt('x2', 12, 15.7, 12.5, '#fff6e6') + hi('M4 9V8a3 3 0 0 1 3-3h2', C.coral[2])),
  bolt: S(tok(BOLT, C.mustard, 1.8) + hi('M11.7 6.4l-3.2 4', C.mustard[2], 1.5)),
  map: S(
    flat('M2.5 6.8 8.8 4.6v14.6l-6.3 2.4z', '#2f8d80') + flat('M8.8 4.6l6.4 2.2v14.8l-6.4-2.4z', '#8fbfa9') + flat('M15.2 6.8l6.3-2.2v14.6l-6.3 2.4z', '#2f8d80') +
    flat('M2.5 5.3 8.8 3.1v14.6l-6.3 2.4z', '#6cc9b4') + flat('M8.8 3.1l6.4 2.2v14.8l-6.4-2.4z', '#e2f3dd') + flat('M15.2 5.3l6.3-2.2v14.6l-6.3 2.4z', '#6cc9b4') +
    line('M5 15.5c2-1.3 3.6.6 5.3-.5 1.2-.8.9-2.3 2.2-3', '#d98a2b', 1.5) + flat('M15.6 14.3c-2.5-3-3.9-4.5-3.9-6.5a3.9 3.9 0 0 1 7.8 0c0 2-1.4 3.5-3.9 6.5z', C.coral[0]) + '<circle cx="15.6" cy="7.8" r="1.5" fill="#fff6e6"/>'),
  pause: S(`<rect x="5" y="5.3" width="5" height="14.6" rx="2.2" fill="rgba(20,35,44,.28)"/><rect x="14" y="5.3" width="5" height="14.6" rx="2.2" fill="rgba(20,35,44,.28)"/><rect x="5" y="4" width="5" height="14.6" rx="2.2" fill="var(--ico,#2f4858)"/><rect x="14" y="4" width="5" height="14.6" rx="2.2" fill="var(--ico,#2f4858)"/>`),
  play: S(flat('M7 5.7v13.2c0 1.2 1.3 1.9 2.3 1.3l10.3-6.6c.9-.6.9-2 0-2.6L9.3 4.4C8.3 3.8 7 4.5 7 5.7z', 'currentColor')),
  x: S(sign('M6.5 5.8l11 11M17.5 5.8l-11 11', 3.8).replace('#fff6e6', '#2f4858')),
  check: S(sign('M5.2 12l4.3 4.3L18.8 7', 3.8)),
  arrowUp: S(sign('M12 19V5.5M6 11l6-6 6 6', 3.6)),
  // ---- status
  flame: S(tok(FLAME, C.coral, 1.4) + flat('M12 19.2a3.7 3.7 0 0 1-3.7-3.7c0-2 1.9-2.8 3.3-5.2 1.9 1.5 4.1 3 4.1 5.2a3.7 3.7 0 0 1-3.7 3.7z', C.mustard[0]) + flat('M12 19.2a1.9 1.9 0 0 1-1.9-1.9c0-1 .9-1.5 1.7-2.7 1 .8 2.1 1.6 2.1 2.7a1.9 1.9 0 0 1-1.9 1.9z', '#fff6e6')),
  clock: S(disc(12, 11.2, 9.4, C.cream) + `<circle cx="12" cy="11.2" r="7" fill="#fff"/>` + line('M12 6.8v4.6l3 1.9', C.navy[1], 2.1)),
  wait: S(disc(12, 11.2, 9.4, C.blue) + `<circle cx="12" cy="11.2" r="7" fill="#eaf6fd"/>` + line('M12 6.8v4.6l3 1.9', C.navy[1], 2.1)),
  phone: S(box(6.4, 1.8, 11.2, 18.6, 3, C.coral) + '<rect x="8.4" y="4.4" width="7.2" height="10.4" rx="1.3" fill="#eaf6fd"/><circle cx="12" cy="17.5" r="1.3" fill="#fff6e6"/>' + line('M3.6 7.4c-1.2 2.3-1.2 5 0 7.3M20.4 7.4c1.2 2.3 1.2 5 0 7.3', C.mustard[0], 1.8)),
  bell: S(tok('M5.8 16.2v-5.7a6.2 6.2 0 0 1 12.4 0v5.7l1.3 1.6h-15z', C.mustard, 1.4) + `<circle cx="12" cy="20.8" r="1.9" fill="${C.mustard[1]}"/>` + hi('M7.5 10.8a4.6 4.6 0 0 1 2.3-4', C.mustard[2])),
  // ---- things
  car: S(
    `<path d="M2 16.2v-3.3c0-1.2.8-2.1 1.9-2.4l2.3-.6 2-3.4c.5-.8 1.3-1.3 2.2-1.3h5.2c.8 0 1.6.4 2.1 1.1l2.3 3.5 1.2.4c.8.3 1.3 1 1.3 1.9v4.1z" fill="${C.coral[0]}" stroke="${C.coral[0]}" stroke-width="1" stroke-linejoin="round"/>` +
    flat('M1.5 13.9h21.5v2.4a1.4 1.4 0 0 1-1.4 1.4H2.9a1.4 1.4 0 0 1-1.4-1.4z', C.coral[1]) + flat('M8.3 9.7l1.4-2.3c.2-.3.5-.5.9-.5h1.2v2.8zM13.2 6.9h2.2c.4 0 .7.2.9.5l1.5 2.3h-4.6z', '#cdeefa') +
    disc(6.9, 17.2, 3, C.rubber, .8) + disc(17.3, 17.2, 3, C.rubber, .8) + '<circle cx="6.9" cy="17.2" r="1.3" fill="#e6edf0"/><circle cx="17.3" cy="17.2" r="1.3" fill="#e6edf0"/>'),
  tow: S(
    flat('M11.5 8.9 3.3 4.7', 'none') + line('M12 10.7 4.3 5.5v4', C.steel[1], 1.9) + line('M4.3 9.5c0 1.6 1.6 1.6 1.6.4', C.steel[1], 1.4) + box(1.8, 11.4, 12.4, 4.2, 1.4, C.mustard, 2) +
    `<path d="M13.2 15.6V7.9c0-.9.7-1.6 1.6-1.6h2.4c.7 0 1.3.4 1.6 1l1.7 3.3 1 .5c.6.3 1 .9 1 1.6v2.9z" fill="${C.coral[0]}"/>` + flat('M13.2 14.7h9.3v1.9c0 .6-.4 1-1 1h-8.3z', C.coral[1]) + flat('M15 8h2.1c.2 0 .4.1.5.3l1.2 2.5H15z', '#cdeefa') +
    disc(6.4, 17.4, 2.8, C.rubber, .8) + disc(17.8, 17.4, 2.8, C.rubber, .8) + '<circle cx="6.4" cy="17.4" r="1.2" fill="#e6edf0"/><circle cx="17.8" cy="17.4" r="1.2" fill="#e6edf0"/>'),
  paintShop: S(line('M19 6.2h2.2v5.6H12V14', C.steel[1], 1.8) + box(2.6, 2.6, 16.2, 6, 2.4, C.violet) + box(10, 13.6, 4, 6.4, 1.6, C.coral) + hi('M4.9 5.9V5.4a1 1 0 0 1 1-1h5', C.violet[2])),
  junk: S(tok('M4.2 10.6h15.6l-1.2 8.4H5.4z', C.wood, 1.6) + flat('M3 9.4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2H3z', C.wood[1]) + `<circle cx="9" cy="6.8" r="3.9" fill="${C.rubber[0]}"/><circle cx="9" cy="6.8" r="1.7" fill="${C.steel[0]}"/>` + line('M13.5 8l3.8-4.2', C.steel[0], 2.6) + `<path d="M3 8.6h18v1.9H3z" fill="#eebb85"/>` + line('M9.2 13.5v3.6M14.8 13.5v3.6', C.wood[1], 1.5)),
  viewPhone: S(box(6, 1.6, 12, 19, 3, C.navy) + '<rect x="7.9" y="4.3" width="8.2" height="12.3" rx="1.2" fill="#8fe3d6"/><circle cx="12" cy="18.6" r="1" fill="#fff6e6"/>'),
  viewBrowser: S(line('M12 17v2.6M8 20.6h8', C.navy[1], 2.2) + box(1.8, 3, 20.4, 12.8, 2.6, C.navy) + '<rect x="4" y="5" width="16" height="8.8" rx="1.2" fill="#8fe3d6"/>'),
  // ---- one per PROBLEMS type
  tire: S(disc(12, 11.2, 9.8, C.rubber, 1.6) + `<path d="M12 1.4v2.6M12 18.4V21M2.2 11.2h2.6M19.2 11.2h2.6M5.1 4.3l1.8 1.8M17.1 16.3l1.8 1.8M5.1 18.1l1.8-1.8M17.1 6.1l1.8-1.8" stroke="${C.rubber[1]}" stroke-width="1.5"/>` +
    `<circle cx="12" cy="11.2" r="5.8" fill="${C.steel[0]}"/><path d="M12 6.8v8.8M7.6 11.2h8.8" stroke="${C.steel[1]}" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="11.2" r="1.8" fill="${C.rubber[1]}"/>` + hi('M4.9 8.2a8 8 0 0 1 2.3-3', C.rubber[2])),
  oil: S(line('M9.3 5h4.8', C.navy[1], 3.4) + tok('M8.3 7h5.5l5.4 3.6V18a1.8 1.8 0 0 1-1.8 1.8H6.6A1.8 1.8 0 0 1 4.8 18v-7.5A3.5 3.5 0 0 1 8.3 7z', C.mustard, 1) + line('M15.1 8.7l3.2 2.1', '#fff6e6', 1.7) + flat('M12 10.4c1.9 2.3 2.9 3.5 2.9 4.9a2.9 2.9 0 0 1-5.8 0c0-1.4 1-2.6 2.9-4.9z', C.navy[1]) + hi('M6.5 14v-3.2a2 2 0 0 1 1.4-1.9', C.mustard[2])),
  battery: S(`<rect x="4.6" y="3" width="5" height="5" rx="1.3" fill="${C.coral[0]}"/><rect x="14.4" y="3" width="5" height="5" rx="1.3" fill="${C.navy[1]}"/>` + box(2, 6.2, 20, 13.2, 2.8, C.blue) + `<path d="M2 9a2.8 2.8 0 0 1 2.8-2.8h14.4A2.8 2.8 0 0 1 22 9v1.2H2z" fill="${C.blue[2]}"/>` + line('M7.1 12.7v4M5.1 14.7h4M14.9 14.7h4', '#fff6e6', 1.9)),
  engine: S(
    line('M8.5 4h7M12 4v3', C.steel[1], 2.2) + tok('M7.6 7h7.6l2 2.3h1.7v-1.5h2.3v8.7h-2.3v-1.6h-1.5l-2.3 3.9H9l-2.5-2.5H5.3v-3H3.5V9.7h2.3z', C.coral, 1.4) + `<circle cx="11.8" cy="12.4" r="3.1" fill="#fff6e6"/><circle cx="11.8" cy="12.4" r="1.3" fill="${C.coral[1]}"/>` + hi('M7.3 9.4l1-.9h3', C.coral[2])),
  paint: S(line('M5 9.5a7 7 0 0 1 14 0', C.steel[1], 1.5) + `<path d="M4.6 8.4h14.8v10a2.6 2.6 0 0 1-2.6 2.6H7.2a2.6 2.6 0 0 1-2.6-2.6z" fill="${C.steel[0]}"/><path d="M4.6 12h14.8v5.6H4.6z" fill="${C.violet[0]}"/><path d="M4.6 17.6h14.8v.8a2.6 2.6 0 0 1-2.6 2.6H7.2a2.6 2.6 0 0 1-2.6-2.6z" fill="${C.steel[1]}"/><ellipse cx="12" cy="8.4" rx="7.4" ry="2.5" fill="${C.steel[2]}"/><ellipse cx="12" cy="8.5" rx="5.7" ry="1.6" fill="${C.violet[1]}"/><path d="M13.4 9.5v4.8a1.5 1.5 0 0 0 3 0V9z" fill="${C.violet[1]}"/>`),
  spray: S(`<rect x="8.8" y="2.4" width="4.6" height="3.6" rx="1.1" fill="#fff6e6"/><path d="M15.2 3.2h1.6M15.2 5.2h2.8" stroke="#b7c3c9" stroke-width="1.3" stroke-linecap="round"/><path d="M6.4 9.5a4 4 0 0 1 4-4h3.2a4 4 0 0 1 4 4z" fill="${C.steel[1]}"/><path d="M5.8 9h12.4v10.2a2.4 2.4 0 0 1-2.4 2.4H8.2a2.4 2.4 0 0 1-2.4-2.4z" style="fill:var(--c,#f26b5b)"/><path d="M5.8 18.4h12.4v.8a2.4 2.4 0 0 1-2.4 2.4H8.2a2.4 2.4 0 0 1-2.4-2.4z" fill="rgba(20,35,44,.28)"/><path d="M5.8 11.8h12.4v3.6H5.8z" fill="rgba(255,255,255,.62)"/>`),
  premium: S(line('M8.6 7.4V5.8a2 2 0 0 1 2-2h2.8a2 2 0 0 1 2 2v1.6', C.mustard[1], 2) + box(2.4, 7, 19.2, 12.6, 2.8, C.mustard, 1.8) + `<path d="M2.4 11.8h19.2v1.7H2.4z" fill="${C.mustard[1]}"/>` + flat('M12 9.3l1.2 2.3 2.6.4-1.9 1.8.5 2.5-2.4-1.2-2.4 1.2.5-2.5L8.2 12l2.6-.4z', '#fff6e6') + hi('M4.3 10V9.8a1 1 0 0 1 1-1h2.4', C.mustard[2])),
  // ---- the owner's mood (drawn at 15 to 20 px: nothing but eyes and mouth)
  moodHi: S(face(['#5fd07a', '#2f9148'], eyes(9.6) + line('M7.9 13.2c1.5 3 6.7 3 8.2 0', FACE_INK, 2.2))),
  moodMid: S(face(C.mustard, eyes(9.6) + line('M8.4 14.5h7.2', FACE_INK, 2.2))),
  moodLow: S(face(['#ff8a6b', '#b9402f'], eyes(9.8) + line('M8.2 15.8c1.7-2.3 5.9-2.3 7.6 0', FACE_INK, 2.2))),
  moodZero: S(face(C.red, line('M6.4 6.9l3.7 1.9M17.6 6.9l-3.7 1.9', FACE_INK, 2.2) + eyes(10.9) + line('M8.2 16.2c1.7-2.3 5.9-2.3 7.6 0', FACE_INK, 2.2))),
};
