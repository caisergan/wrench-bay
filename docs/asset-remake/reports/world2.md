STATUS: DONE

# world2: stations, parts, pads, garage extras, town props, rescue props, effects

Branch `mc/agent-world-2971029662677688`. Pictures: `docs/asset-remake/img/world2-garage-before-after.jpg` (old left, new right), `docs/asset-remake/img/world2-props.jpg`.

## Built (all six groups of the brief)
1. **Stations** for battery, engine and paint, and **all parts**: battery, engine (now the engine block of the job icon instead of two gears), paint tin,
   premium case, lunch box, spray canisters in every colour.
2. **Effects**: soft camera-facing sprites instead of cubes. Everything flying (poof, sparks, confetti, mist, foam, sparkle, dust, splash) is one mesh:
   one draw call and two triangles per bit, before one draw call per bit. Rain is one mesh as before. Oil spots are flat, dark and glossy.
3. **Mats, buy pad, upgrade pad, zone ring**: same size, icons, states and motion, new material. A mat is one draw call instead of two, a ring too.
4. **Scrap bin, coffee cart, billboard, valet stand, tool cabinet.**
5. **Town props**: for-sale sign with the new `setState('soon')`, construction site (builders are now real people of the people system), hoarding, boom gate,
   chain, parking bay, drop ring, golden wrench, tip tray, coins, safe, crew table, bus stop.
6. **Rescue props**: warning triangle, tow zone, phone.

`props.js`, `props-rescue.js` and `fx.js` are thin fronts now; `props-town.js` keeps the helpers that the buildings use.

## Checks
- `run.mjs props`: 57 assets, 0 failures, 9 warnings (a few faces of thin tubes and shapes that shade slightly dark).
- `compare-old.mjs`: "all identical" for API, solids, anchors and seats, now also for the town and rescue props. Sizes moved by up to 55 cm (the paint station
  lost the big brush on its roof).
- Production build works. Sedan and SUV: 56 failures with my change and 56 without it (the SUV is still the old model).
- Cost of the garage, late save, 430 x 932, cars and people hidden, against the state before my work:

  | View | Draw calls before / after | Main triangles before / after | Shadow triangles before / after |
  |---|---|---|---|
  | back | 152 / 146 | 111,121 / 110,795 | 110,530 / 101,801 |
  | left | 125 / 127 | 111,209 / 111,069 | 136,938 / 126,830 |
  | right | 138 / 134 | 107,255 / 107,673 (+0.4 %) | 96,766 / 88,147 |
  | front | 150 / 145 | 114,143 / 113,376 | 88,250 / 79,843 |
  | lot | 132 / 130 | 95,639 / 95,766 (+0.1 %) | 91,970 / 80,800 |

  Four town views against the old game (port 5209), same save, cars and people hidden, one measurement each:

  | View | Draw calls old / new | Main triangles old / new | Shadow calls old / new | Shadow triangles old / new |
  |---|---|---|---|---|
  | tow shed | 87 / 96 | 87,720 / 108,088 (1.23x) | 95 / 121 | 124,080 / 114,889 |
  | paint hall | 161 / 173 | 128,568 / 127,302 (0.99x) | 105 / 132 | 135,164 / 134,190 |
  | Main Street | 73 / 70 | 56,080 / 75,446 (1.35x) | 70 / 88 | 117,028 / 106,620 |
  | wash | 114 / 98 | 73,618 / 79,419 (1.08x) | 53 / 46 | 64,208 / 55,903 |

  Three of them make more shadow calls than the old game, two also more draw calls. I did not look into which pieces cause that; the numbers include
  everything on the branch, not only my work.

## Seen in the running game
Bought the tow shed by standing on its pad (sign, pad filling, building site); the paint hall with its canisters; a rescue call with its triangle; the tow zone; rain;
the wash with its coin piles; the lounge's tip tray with notes on it; the bus stop; the late garage with staff, repairs, sparks and confetti. Poof, dust, foam, splash,
sparkle and mist I triggered by hand in the garage.

## Over budget
- **The garage is still over the 1.5x limit in two views.** World alone against the old game: lot 1.53x, front 1.50x, back 1.44x, left 1.47x, right 1.40x. It was
  1.53x and 1.51x before I started; I did not add to it, but I did not bring it under either.
- Several props have more than 1.5x their old triangles: battery station 1,544 (628), engine station 1,562 (664), boom gate 637 (252), bus stop 771 (394), crew
  table 652 (376), safe 436 (264), small building site 6,684 (4,050; two builders are about 2,900 of it). Their shadow triangles are far lower, except the site.

## Files of others that I touched
- `src/models/leak.js`: only the shapes of oil spots, puddles and drops (the first two are exported for the lab).
- `src/models/cars/legacy.js`: smoke puffs are round instead of cubes; their three materials lost `flatShading`. `cars/kit-fx.js` (smoke of the new cars) is unchanged.
- In my own earlier pieces: fewer triangles in the tyre and oil stations, spare tyre and oil jug; a thin gap in the kit's awning closed.

## Needed from others
- `src/game/soon-sign.js` can go: `createForSaleSign().setState('soon')` shows the same board. Until then its own board covers mine.

## Not verified
- Not looked at on an iPhone.
- Foam at the wash brushes and mist at the spray gun: effects were running while I watched, but I did not see them at those machines.
- Hoarding and boom gate: only in the lab. In the save I used Main Street was already open, so its gate was not there.
- Not seen in use: chain, drop ring, golden wrench, crew table, premium case, lunch box, phone. All but the phone I looked at in the lab.
