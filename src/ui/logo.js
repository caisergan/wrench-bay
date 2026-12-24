// The logo, drawn from scratch: a die-cut sticker with moulded letters, the same material as the rest of the interface.
// The idea in it: the Y is an open-end wrench standing on its handle; the A is round like the gate of a bay.
//
// Every letter is one centre line. The layers are that line again and again: thick and cream (the rim), less thick and navy
// (the plate), then the letter itself: side wall, light edge, face. So a change of a letter is a change in one place.
import { html } from './format.js';

// centre lines, cap height 50 / 62 between them; [path, x]
const WRENCH = [
  ['M0 0L12 50L28.500 17L45 50L57 0', 0],                                                    // W
  ['M0 50V0H15A14 14 0 0 1 15 28H0M14 28L29 50', 78],                                      // R
  ['M23 0H0V50H23M0 25H19', 129],                                                          // E
  ['M0 50V0L31 50V0', 173],                                                                // N
  ['M30 11C27 4 22 0 16 0C5 0 0 11 0 25S5 50 16 50C22 50 27 46 30 39', 225],               // C
  ['M0 0V50M30 0V50M0 25H30', 276],                                                        // H
];
const BAY = [
  ['M0 0V62H21A15.500 15.500 0 0 0 21 31H0M0 0H18A15.500 15.500 0 0 1 18 31', 0],                  // B
  ['M0 62V21A21 21 0 0 1 21 0H25A21 21 0 0 1 46 21V62M0 38H46', 63],                       // A
];
// the wrench: jaw up, straight handle, ring end; the middle of the handle is x = 0, the letter's top is y = -10
const WRENCH_Y = 'M-16-14C-29-8-36 4-36 17C-36 32-26 42-11 47V86C-18 90-21.500 95-21.500 101A21.500 21.500 0 0 0 21.500 101C21.500 95 18 90 11 86V47C26 42 36 32 36 17' +
  'C36 4 29-8 16-14V12L8 22H-8L-16 12ZM0 90.500A10.500 10.500 0 1 1 0 111.500A10.500 10.500 0 1 1 0 90.500Z';
// what the plate has more than the letters: it closes the notches between them, so the sticker has one calm outline
const PLATE = ['M2 0H305V50H14Z', 'M0 0H150V62H0Z'];

const lines = (set) => set.map(([d, x]) => `<path d="${d}" transform="translate(${x} 0)"/>`).join('');
const use = (id, attr) => `<use href="#${id}" ${attr}/>`;
const T1 = 'translate(14 14)', T2 = 'translate(76 94)', TY = 'translate(235 98)';
/** One layer of the whole logo in one colour: grow = how far it stands out around the letters, dy = lower by. */
const layer = (col, grow, dy, op = 1) =>
  `<g opacity="${op}" transform="translate(0 ${dy})" fill="none" stroke="${col}" stroke-linejoin="round" stroke-linecap="round">` +
  use('lg-w', `transform="${T1}" stroke-width="${17 + grow * 2}"`) + use('lg-b', `transform="${T2}" stroke-width="${21 + grow * 2}"`) +
  `<path d="${PLATE[0]}" transform="${T1}" fill="${col}" stroke-width="${17 + grow * 2}"/><path d="${PLATE[1]}" transform="${T2}" fill="${col}" stroke-width="${21 + grow * 2}"/>` +
  `<g>${use('lg-y', `transform="${TY}" fill="${col}" stroke-width="${grow * 2}"`)}<circle cy="101" r="14" transform="${TY}" fill="${col}" stroke="none"/></g></g>`;
/** A moulded letter: wall 6 deep, light on its upper edge, face. */
const letters = (id, at, w, face, wall, hi) =>
  `<g fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="${w}">` +
  use(id, `transform="${at} translate(0 7)" stroke="${wall}"`) + use(id, `transform="${at}" stroke="${hi}"`) + use(id, `transform="${at} translate(0 2.500)" stroke="${face}"`) + '</g>';

export const LOGO = `<svg class="logo" viewBox="-14 -14 362 272" role="img" aria-label="Wrench Bay">
  <defs><g id="lg-w">${lines(WRENCH)}</g><g id="lg-b">${lines(BAY)}</g><path id="lg-y" fill-rule="evenodd" d="${WRENCH_Y}"/></defs>
  ${layer('#14232c', 17, 13, 0.28)}${layer('#dcc59b', 17, 6)}${layer('#fff6e6', 17, 0)}${layer('#1f3340', 11, 3)}
  ${letters('lg-w', T1, 17, '#fff6e6', '#cdb68c', '#ffffff')}
  ${letters('lg-b', T2, 21, '#f6c453', '#b97e1b', '#ffe9a8')}
  <g>${use('lg-y', `transform="${TY} translate(0 7)" fill="#8597a1"`)}${use('lg-y', `transform="${TY}" fill="#f7fafb"`)}${use('lg-y', `transform="${TY} translate(0 2.500)" fill="#c9d3d8"`)}</g>
</svg>`;
export const makeLogo = () => html(LOGO);
