// Who wears what: every look the game asks for. Fields: see DEFAULT_LOOK in geometry.js.
import { PALETTE as P } from '../../config.js';
import { mulberry32 } from '../voxel.js';
import { BOOT, CORAL, CREAM, MUSTARD, SHOE, WHITE, shade } from './util.js';

const SHIRTS = [0xf26b5b, 0xf6c453, 0x2a9d8f, 0x5aa9e6, 0x9b8fd4, 0xf4a582, 0x8fd1b0, 0xf2e8d5, 0xe07a9a, 0xee8c3a];
const PANTS = [0x2f4858, 0x4a6fa5, 0xc2a878, 0x4a4f5a, 0x7a8450, 0x7a4f32];
const SKINS = [0xf6d3b3, 0xedb98a, 0xd99a6c, 0xb97a4f, 0x8d5a3b, 0x6b4228];
const HAIRS = [0x2b2118, 0x4a3222, 0x7a4f32, 0xc9a35a, 0xb5482f, 0x8a8f99, 0x3b4a6b];
const STYLES = ['short', 'part', 'part', 'long', 'bob', 'bun', 'spiky', 'curly', 'curly', 'bald', 'pony', 'fringe'];
const HATS = ['none', 'none', 'none', 'none', 'none', 'beanie', 'cap'];

let pool = null;
function buildPool() {
  const rnd = mulberry32(20240607);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = [];
  for (let i = 0; i < 56; i++) {
    const shirt = pick(SHIRTS), hat = pick(HATS), hairStyle = pick(STYLES), kind = rnd(), soft = ['long', 'bob', 'bun', 'pony'].includes(hairStyle);
    const l = {
      shirt, pants: pick(PANTS), skin: pick(SKINS), hair: pick(HAIRS), hairStyle,
      hat, hatColor: pick(SHIRTS), hatBadge: CREAM, role: 'customer', longSleeves: rnd() < 0.3,
      stripe: rnd() < 0.3 ? pick(SHIRTS) : null, shoe: pick([SHOE, 0x7a4f32, 0x2b2f36, 0xf2e8d5, 0xe5484d]),
      build: { h: 0.95 + rnd() * 0.13, w: rnd() < 0.22 ? 1.08 + rnd() * 0.08 : 0.94 + rnd() * 0.1 },
    };
    if (l.stripe === shirt) l.stripe = null;
    if (kind < 0.13) { l.outfit = 'hoodie'; l.outfitColor = pick(SHIRTS); l.stripe = null; }
    else if (kind < 0.27) { l.outfit = 'jacket'; l.outfitColor = pick([0x34557a, 0x7a4f32, 0x3f4a5a, 0x2a9d8f, 0x8a4a3a]); l.stripe = null; if (l.outfitColor === shirt) l.shirt = WHITE; }
    else if (kind < 0.4 && soft) { l.outfit = 'dress'; l.outfitColor = pick(SHIRTS); l.shirt = rnd() < 0.5 ? WHITE : CREAM; l.pants = rnd() < 0.5 ? l.skin : 0x2f4858; l.stripe = null; l.longSleeves = false; }
    else if (kind > 0.88) { l.shorts = true; l.longSleeves = false; }
    if (rnd() < 0.2) l.glasses = pick([0x2b2f36, 0xb5482f, 0x2a9d8f]);
    if (!soft && rnd() < 0.24) { l.beard = l.hair; l.beardStyle = pick(['full', 'stache', 'goatee']); }
    out.push(l);
  }
  return out;
}

/** Varied but curated; drawn from a fixed pool so geometry stays shared. */
export function randomCustomerLook() {
  if (!pool) pool = buildPool();
  return { ...pool[Math.floor(Math.random() * pool.length)] };
}
/** Lead mechanic: coral overalls + mustard cap (the brightest thing in the garage). */
export function playerLook({ goldCap = false } = {}) {
  return {
    role: 'player', shirt: CREAM, outfit: 'overalls', outfitColor: CORAL, patch: CREAM,
    skin: 0xedb98a, hair: 0x4a3222, hairStyle: 'short',
    ...(goldCap ? { hat: 'goldcap', hatColor: 0xf2c230, hatBadge: 0xfff0a0 } : { hat: 'cap', hatColor: MUSTARD, hatBadge: CORAL }),
  };
}
const MECHANICS = [
  { outfitColor: 0x34557a, shirt: WHITE, skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'short', hat: 'cap', hatColor: 0x2a9d8f, hatBadge: CREAM },
  { outfitColor: 0x2a9d8f, shirt: 0xf2e8d5, skin: 0x8d5a3b, hair: 0x2b2118, hairStyle: 'curly', hat: 'beanie', hatColor: 0x34557a },
  { outfitColor: 0x2f4858, shirt: 0x5aa9e6, skin: 0xf6d3b3, hair: 0xb5482f, hairStyle: 'pony', hat: 'headband', hatColor: 0x8fd1b0 },
];
/** Hired mechanics: navy / teal overalls, three distinct variants. */
export function mechanicLook(index = 0) {
  const m = MECHANICS[((index % 3) + 3) % 3];
  return { role: 'mechanic', outfit: 'overalls', patch: MUSTARD, ...m };
}
/** Valet: teal waistcoat over a white shirt, coral bow tie, navy peaked cap. */
export function valetLook() {
  return {
    role: 'valet', shirt: WHITE, outfit: 'vest', outfitColor: 0x2a9d8f, bowtie: CORAL, longSleeves: true,
    pants: 0x2f4858, shoe: 0x1d1a1a, skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'short', hat: 'valet', hatColor: 0x2f4858,
  };
}

// ---------------------------------------------------------------- Harbor Town looks
// Teams are told apart from the high game camera by torso colour first:
//   garage mechanics   navy / teal overalls            (existing)
//   Spray Bay (paint)  WHITE overalls or purple vest, paint splatters, respirator, white caps with a purple band
//   Platinum Club      BLACK with GOLD: black overalls / waistcoat / tuxedo, gold trim, peaked caps
//   tow driver         orange hi-vis vest, yellow hard hat
//   managers           a suit in the colour of their facility, glasses, lanyard
const PURPLE = 0x8e5bd1, BLACK = 0x23272e, GOLD = 0xe8b923, GOLD_L = 0xfbe27a;
const PAINTERS = [
  { skin: 0xedb98a, hair: 0x4a3222, hairStyle: 'short', splat: [0xe5484d, 0x3b82c4, 0xf6c453], glove: PURPLE },
  { skin: 0x8d5a3b, hair: 0x2b2118, hairStyle: 'curly', splat: [0x2a9d8f, 0xf6c453, 0x8e5bd1], glove: PURPLE },
  { skin: 0xf6d3b3, hair: 0xb5482f, hairStyle: 'pony', splat: [0x8e5bd1, 0xd9a521, 0xe5484d], glove: PURPLE },
  { skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'short', splat: [0x3b82c4, 0x2b2f36, 0x2a9d8f], glove: PURPLE },
];
/** Spray Bay painter: white overalls with paint splatters, respirator, purple-banded white cap. */
export function painterLook(i = 0) {
  const p = PAINTERS[((i % 4) + 4) % 4];
  return {
    role: 'painter', shirt: WHITE, longSleeves: true, outfit: 'overalls', outfitColor: 0xf4f1ea, patch: PURPLE,
    mask: 'respirator', hat: 'paintcap', hatColor: 0xf4f1ea, hatBadge: PURPLE, bootColor: 0xd7dde0, ...p,
  };
}
/** The player's paint suit (put on at a spray booth's work mat): white hooded coverall zipped to the chin,
 *  respirator, goggles, shoe covers; coral gloves and name patch keep them the player from the high camera. */
export function paintSuitLook(base = {}) {
  const W = 0xf2f4f5;
  return {
    role: 'player', skin: base.skin ?? 0xedb98a, hair: base.hair ?? 0x4a3222, hairStyle: 'bald',
    shirt: W, outfit: 'paintsuit', outfitColor: W, patch: CORAL, glove: CORAL, longSleeves: true,
    hat: 'hood', hatColor: W, mask: 'respirator', goggles: true, bootColor: 0xd7dde0,
  };
}
/** Prep tech: white shirt, purple waistcoat, purple-banded cap: same team colours as the painters. */
export function prepTechLook() {
  return {
    role: 'preptech', shirt: WHITE, outfit: 'vest', outfitColor: PURPLE, longSleeves: false, pants: 0x4a4f5a,
    skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'spiky', hat: 'visor', hatColor: PURPLE, shoe: 0xf4f1ea, glove: 0xf4f1ea,
  };
}
/** Platinum Club host: black tuxedo, gold bow tie, chauffeur cap with a gold band, white gloves. */
export function hostLook() {
  return {
    role: 'host', shirt: WHITE, outfit: 'suit', outfitColor: BLACK, trim: GOLD, bowtie: GOLD, pocket: GOLD_L, pants: BLACK,
    shoe: 0x0f1114, skin: 0xedb98a, hair: 0x2b2118, hairStyle: 'short', hat: 'peaked', hatColor: BLACK, hatBadge: GOLD, glove: WHITE,
  };
}
/** Platinum Club master tech: black overalls, gold patch and cap badge. */
export function masterTechLook() {
  return {
    role: 'mastertech', shirt: BLACK, outfit: 'overalls', outfitColor: 0x2f343c, patch: GOLD, glove: GOLD, bootColor: 0x14161a,
    skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'short', beard: 0x2b2118, beardStyle: 'stache', hat: 'cap', hatColor: BLACK, hatBadge: GOLD,
  };
}
/** Platinum Club detailer: black waistcoat over a white shirt, gold apron-front, gold visor, a cloth is her tool. */
export function detailerLook() {
  return {
    role: 'detailer', shirt: WHITE, longSleeves: true, outfit: 'vest', outfitColor: BLACK, pants: BLACK, shoe: 0x0f1114,
    skin: 0xf6d3b3, hair: 0x7a4f32, hairStyle: 'bun', hat: 'visor', hatColor: GOLD, glove: GOLD, necklace: GOLD, bowtie: GOLD,
  };
}
const VIP_JACKETS = [0x7a1f3b, 0x1d6f5e, 0x1e3f8a, 0xede4cf, 0x4a2a6a, 0x9a6a2a];
const VIP_SKIN = [0xf6d3b3, 0xedb98a, 0xd99a6c, 0x8d5a3b, 0xb97a4f];
let vipPool = null;
function buildVipPool() {
  const rnd = mulberry32(777), pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = [];
  for (let i = 0; i < 14; i++) {
    const c = VIP_JACKETS[i % VIP_JACKETS.length];
    const woman = i % 2 === 1;
    out.push(woman ? {
      role: 'vip', shirt: WHITE, outfit: 'dress', outfitColor: c, trim: GOLD, pants: shade(c, 0.5), shoe: 0x2b2118, skin: pick(VIP_SKIN),
      hair: pick([0x2b2118, 0xc9a35a, 0x8a8f99, 0x4a3222]), hairStyle: pick(['long', 'bun', 'pony', 'curly']), necklace: GOLD_L,
      sunglasses: rnd() < 0.5 ? 0x15181c : null, hat: rnd() < 0.4 ? 'sun' : 'none', hatColor: 0xf2e8d5, hatBadge: c,
    } : {
      role: 'vip', shirt: WHITE, outfit: 'suit', outfitColor: c, trim: GOLD, tie: rnd() < 0.5 ? GOLD : null, pocket: GOLD_L,
      pants: shade(c, 0.7), shoe: 0x15181c, skin: pick(VIP_SKIN), hair: pick([0x2b2118, 0x8a8f99, 0xc9a35a, 0x4a3222]),
      hairStyle: pick(['short', 'short', 'bald', 'curly']), sunglasses: rnd() < 0.6 ? 0x15181c : null,
      beard: rnd() < 0.3 ? 0x2b2118 : null, beardStyle: pick(['goatee', 'stache']), hat: rnd() < 0.3 ? 'fedora' : 'none',
      hatColor: 0xede4cf, hatBadge: c,
    });
  }
  return out;
}
/** Gold-card customer of the Platinum Club: jewel-coloured suit or dress, gold trim, sunglasses. */
export function vipCustomerLook() {
  if (!vipPool) vipPool = buildVipPool();
  return { ...vipPool[Math.floor(Math.random() * vipPool.length)] };
}
/** Espresso bar: cream shirt with rolled sleeves, brown apron, beret, hair in a bun. */
export function baristaLook() {
  return {
    role: 'barista', shirt: CREAM, outfit: 'apron', outfitColor: 0x7a4f32, patch: CREAM, pants: 0x2f4858, shoe: 0x2b2118,
    skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'bun', hat: 'beret', hatColor: CORAL, glasses: 0x2b2f36,
  };
}
const MANAGER_TEAMS = {
  garage: { outfitColor: 0x2f4858, tie: CORAL, skin: 0xedb98a, hair: 0x4a3222, hairStyle: 'short' },
  paint: { outfitColor: 0xf4f1ea, tie: PURPLE, skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'curly', pocket: PURPLE },
  vip: { outfitColor: BLACK, tie: GOLD, trim: GOLD, skin: 0xf6d3b3, hair: 0x8a8f99, hairStyle: 'short', pocket: GOLD_L },
};
/** Floor manager of a facility ('garage' | 'paint' | 'vip'): a suit in the facility's colours, glasses, lanyard. */
export function managerLook(kind = 'garage') {
  const m = MANAGER_TEAMS[kind] ?? MANAGER_TEAMS.garage;
  return {
    role: 'manager', shirt: kind === 'garage' ? 0x5aa9e6 : WHITE, outfit: 'suit', pants: shade(m.outfitColor, kind === 'paint' ? 0.55 : 0.85),
    shoe: 0x15181c, glasses: 0x2b2f36, badge: kind === 'vip' ? GOLD : CORAL, ...m,
  };
}
/** Showroom buyer: grey suit, red tie, fedora, sunglasses and a goatee (a serious collector). */
export function buyerLook() {
  return {
    role: 'buyer', shirt: WHITE, outfit: 'suit', outfitColor: 0x5c6670, pants: 0x4a525c, tie: 0xe5484d, pocket: 0xf6c453, shoe: 0x2b2118,
    skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'short', hat: 'fedora', hatColor: 0x3b3f48, hatBadge: 0xc9a35a,
    glasses: 0x15181c, beard: 0x2b2118, beardStyle: 'goatee',
  };
}
/** Tow truck driver: orange hi-vis vest over a navy shirt, yellow hard hat, stubble. */
export function towDriverLook() {
  return {
    role: 'towdriver', shirt: 0x34557a, longSleeves: true, outfit: 'hiviz', outfitColor: 0xff8a2b, patch: 0xffffff,
    pants: 0x3a3f48, shoe: BOOT, bootColor: BOOT, skin: 0xedb98a, hair: 0x7a4f32, hairStyle: 'short', beard: 0x6a4a34, beardStyle: 'full',
    hat: 'hardhat', hatColor: 0xf6c453, hatBadge: 0xff8a2b, glove: 0x3a3f48,
  };
}

// ---- the places on Main Street and at the harbour: told apart by one colour each. Diner white and pink, pumps bottle green, Quick-Fit yellow
/** The Greasy Spoon's cook: white jacket, red neckerchief, a toque as wide as the head, moustache. */
export function cookLook() {
  return {
    role: 'cook', shirt: WHITE, outfit: 'jacket', outfitColor: 0xf7f4ee, longSleeves: true, pants: 0x46505c, scarf: 0xe2604f, shoe: 0x23282e,
    skin: 0xd99a6c, hair: 0x3a2a20, hairStyle: 'short', beard: 0x3a2a20, beardStyle: 'stache', hat: 'chef', hatColor: 0xfffcf6, build: { h: 1.02, w: 1.12 },
  };
}
const WAITRESSES = [{ skin: 0xf6d3b3, hair: 0xb5482f, hairStyle: 'bun' }, { skin: 0x8d5a3b, hair: 0x2b2118, hairStyle: 'pony' }];
/** Her colleague at the tables: pink dress, white apron with a bow, a starched little crown. index 0 or 1. */
export function waitressLook(index = 0) {
  return {
    role: 'waitress', shirt: WHITE, outfit: 'dress', outfitColor: 0xf08fa6, trim: WHITE, apron: WHITE, pants: 0xf2e8d5, shoe: 0xf7f4ee,
    hat: 'tiara', hatColor: 0xffffff, hatBadge: 0xf08fa6, ...WAITRESSES[((index % 2) + 2) % 2],
  };
}
/** Pump & Go's attendant as in the good old days: bottle green jacket, cream trousers, peaked cap, yellow bow tie. */
export function attendantLook() {
  return {
    role: 'attendant', shirt: CREAM, outfit: 'jacket', outfitColor: 0x1f6d5f, pants: 0xe9dcc0, bowtie: null, tie: null, patch: MUSTARD, shoe: 0x3a2e2a, scarf: MUSTARD,
    skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'short', hat: 'valet', hatColor: 0x1f6d5f, hatBadge: MUSTARD,
  };
}
const PIT = [
  { skin: 0xf6d3b3, hair: 0x4a3222, hairStyle: 'short', hat: 'cap', hatColor: 0x2b4a60, hatBadge: 0xe2604f, build: { h: 1.06, w: 0.98 } },
  { skin: 0x8d5a3b, hair: 0x2b2118, hairStyle: 'curly', hat: 'cap', hatColor: 0xe2604f, hatBadge: CREAM, build: { h: 0.97, w: 1.1 } },
];
/** Quick-Fit's two mechanics: yellow overalls over navy, one with a navy and one with a red cap (both throw it after a golden pit stop). */
export function pitCrewLook(index = 0) {
  return { role: 'pitcrew', shirt: 0x2b4a60, outfit: 'overalls', outfitColor: 0xf0b63c, patch: 0xe2604f, glove: 0x2b3640, ...PIT[((index % 2) + 2) % 2] };
}

// ---- pedestrians: a wide, curated pool (ages, builds, clothes) ----
const P_SHIRTS = [0xf26b5b, 0xf6c453, 0x2a9d8f, 0x5aa9e6, 0x9b8fd4, 0xf4a582, 0x8fd1b0, 0xf2e8d5, 0xe07a9a, 0xee8c3a, 0xc9d46a, 0x6c8ebf];
const P_MUTED = [0x7a8450, 0x6b4f6a, 0x8a6a4a, 0x4a6a7a, 0x9a4a4a, 0x5a7a62, 0xb0a48a, 0x3f4a5a];
const P_PANTS = [0x2f4858, 0x4a6fa5, 0xc2a878, 0x4a4f5a, 0x7a8450, 0x7a4f32, 0x3b3f48, 0xa8b0b8, 0x6b4f6a];
const P_HAIR = [0x2b2118, 0x4a3222, 0x7a4f32, 0xc9a35a, 0xb5482f, 0x3b4a6b, 0xe3cf9a];
const P_HAIR_STYLES = ['short', 'part', 'long', 'bob', 'bun', 'spiky', 'curly', 'bald', 'pony', 'fringe'];
let pedPool = null;
function buildPedPool() {
  const rnd = mulberry32(90210);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = [];
  for (let i = 0; i < 96; i++) {
    const age = rnd() < 0.14 ? 'kid' : rnd() < 0.18 ? 'senior' : 'adult';
    const kind = rnd();
    const l = {
      role: 'pedestrian', skin: pick(SKINS), pants: pick(P_PANTS), hair: pick(P_HAIR), hairStyle: pick(P_HAIR_STYLES),
      shirt: pick(P_SHIRTS), hat: 'none', hatColor: pick(P_SHIRTS), hatBadge: CREAM, shoe: pick([SHOE, 0xf2e8d5, 0x7a4f32, 0x2b2f36]),
    };
    // build: height and width scale
    if (age === 'kid') l.build = { h: 0.66 + rnd() * 0.12, w: 0.8 + rnd() * 0.08 };
    else l.build = { h: 0.92 + rnd() * 0.2, w: rnd() < 0.2 ? 1.12 + rnd() * 0.1 : rnd() < 0.3 ? 0.88 : 0.98 + rnd() * 0.06 };
    // clothes
    if (kind < 0.18) { l.outfit = 'hoodie'; l.outfitColor = pick(P_SHIRTS); l.patch = rnd() < 0.4 ? CREAM : null; }
    else if (kind < 0.34) { l.outfit = 'jacket'; l.outfitColor = pick(P_MUTED.concat(P_SHIRTS)); }
    else if (kind < 0.50) { l.outfit = 'dress'; l.outfitColor = pick(P_SHIRTS.concat(P_MUTED)); l.pants = pick([0xedb98a, 0x2b2f36, 0x4a4f5a]); l.trim = rnd() < 0.5 ? CREAM : null; if (l.pants === 0xedb98a) l.pants = l.skin; }
    else if (kind < 0.58) { l.outfit = 'suit'; l.outfitColor = pick([0x3b3f48, 0x2f4858, 0x5c6670, 0x6b4f6a, 0x7a6a4a]); l.pants = shade(l.outfitColor, 0.85); l.shirt = pick([WHITE, 0xa8c8e8, 0xf4cfd0]); l.tie = rnd() < 0.6 ? pick(P_SHIRTS) : null; }
    else if (kind < 0.68) { l.shorts = true; l.longSleeves = false; }
    else { l.longSleeves = rnd() < 0.4; l.stripe = rnd() < 0.25 ? pick(P_SHIRTS) : null; if (l.stripe === l.shirt) l.stripe = null; }
    if (l.outfit && l.outfit !== 'dress') l.longSleeves = false;
    // hats and accessories
    const h = rnd();
    if (h < 0.1) { l.hat = 'cap'; } else if (h < 0.18) { l.hat = 'beanie'; l.hatColor = pick(P_MUTED); } else if (h < 0.24) { l.hat = 'sun'; l.hatColor = 0xe3cf9a; l.hatBadge = pick(P_SHIRTS); }
    else if (h < 0.28 && age === 'adult') { l.hat = 'fedora'; l.hatColor = pick([0x7a4f32, 0x3b3f48, 0xc2a878]); l.hatBadge = CREAM; }
    else if (h < 0.32) { l.hat = 'visor'; }
    if (age !== 'kid' && rnd() < 0.2) l.glasses = pick([0x2b2f36, 0xb5482f, 0x2a9d8f]);
    else if (age !== 'kid' && rnd() < 0.08) l.sunglasses = 0x15181c;
    if (age === 'adult' && !['long', 'bob', 'bun', 'pony'].includes(l.hairStyle) && l.skin !== SKINS[0] || age === 'senior') {
      if (rnd() < 0.2) { l.beard = l.hair; l.beardStyle = pick(['full', 'stache', 'goatee']); }
    }
    if (rnd() < 0.18 && l.outfit !== 'dress') l.scarf = pick(P_SHIRTS);
    if (rnd() < 0.2) l.backpack = pick([0x2a9d8f, 0xe5484d, 0x3b82c4, 0x7a4f32, 0xf6c453]);
    if (age === 'senior') { l.hair = pick([0x8a8f99, 0xd8d8d8, 0xb7bcc4]); l.hairStyle = pick(['short', 'bald', 'bun', 'part']); l.build.h *= 0.96; if (l.beard) l.beard = l.hair; if (l.hat === 'visor') l.hat = 'none'; l.hat = rnd() < 0.5 ? 'fedora' : l.hat; if (l.hat === 'fedora') { l.hatColor = pick([0x7a4f32, 0x3b3f48]); } l.glasses = l.glasses ?? 0x2b2f36; }
    if (age === 'kid') { l.hat = rnd() < 0.3 ? 'cap' : 'none'; l.hairStyle = pick(['fringe', 'pony', 'spiky', 'curly', 'bob']); l.backpack = rnd() < 0.5 ? pick([0xe5484d, 0x2a9d8f, 0xf6c453]) : null; l.scarf = null; }
    out.push(l);
  }
  return out;
}
/** A random townsperson from a 96-strong pool; pass an index for a repeatable one. */
export function pedestrianLook(i) {
  if (!pedPool) pedPool = buildPedPool();
  const k = Number.isFinite(i) ? ((Math.floor(i) % pedPool.length) + pedPool.length) % pedPool.length : Math.floor(Math.random() * pedPool.length);
  const src = pedPool[k];
  return { ...src, build: src.build ? { ...src.build } : null };
}
