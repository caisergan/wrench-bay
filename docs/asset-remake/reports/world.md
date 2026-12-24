STATUS: DONE

# world, task 1: kit, garage lot and the pilot props

Branch `mc/agent-world-2971029662677688`. Pictures: `docs/asset-remake/img/world-*.jpg` (old left or top, new right or below).

## Built
- **Kit** `src/models/world/` with README, sample boards in the lab (set `props`), and the garage hall (session 1).
- **Lot** `garage-lot.js`: warm slabs like the hall's; both car lanes are one continuous grey ribbon from street to street, with four rounded
  drop-off boxes, "DROP-OFF" and "PICK-UP" on the lane, a painted waiting spot with footprints for the owner, steel drains at the
  pavement; plank deck with bench and planters, four planting beds, hedge, bin; crew corner with parasol table, tree, tyres and drums.
- **Lift** `lift.js`: steel channel columns, control panel, motor, beacon. No striped floor frame any more, only a flat cable cover. The
  arms are folded beside the columns while the bay is empty, so nothing is in a car's way; in the first 8 % of the travel they swing
  under the car, then car and arms rise together. Lowering does the reverse.
- **Stations and parts**: tyre rack with wheel balancer, oil barrel with tap and hand pump, spare tyre, oil jug, cash bundle. Piles of tyres have
  no air between them any more.
- The "OIL" poster now hangs next to the oil station, "TIRES" on the other side.

## Checks
- `run.mjs props`: 15 assets, 0 failures, 0 warnings. People: 187 assets, 0 failures. New sedan and sports: 0 failures. The other 19 cars and all
  10 vehicles are the old models and fail as before.
- `compare-old.mjs`: all identical (town and plot boxes, API, solids and anchors of every prop). The lift has two new methods.
- Production build works.
- Cost against the old game, same save, 430 x 932, late game (new cars and people included, since they are on this branch):

  | View | Draw calls old / new | Main triangles old / new | Shadow triangles old / new |
  |---|---|---|---|
  | back | 253 / 224 | 77,018 / 111,815 (1.45x) | 118,504 / 107,835 |
  | left | 270 / 230 | 80,404 / 115,715 (1.44x) | 141,776 / 131,107 |
  | right | 245 / 214 | 77,110 / 106,721 (1.38x) | 104,428 / 93,738 |
  | front | 258 / 219 | 77,184 / 114,569 (1.48x) | 96,464 / 85,795 |
  | lot | 230 / 201 | 62,502 / 93,333 (1.49x) | 97,024 / 86,334 |

- Pad against sill, measured on the raised car with `fitTo`: sedan 1.106 m both, sports 1.071 m both.
- Played by keyboard in the early garage: got into a sedan, drove it onto lift 2, it went up, fetched oil and tyre, repaired it, it went down, collected
  the cash (800 to 846), the car left. In the late garage the staff worked on their own at 6x speed; the pictures taken afterwards show repairs, raised cars and cash piles.

## What I saw
Calmer than the old garage and not darker. Cars, cash and people stand out better: the grey lane carries the cars, the bays are empty
floor. The weakest spot is the border to the old streets: cracked asphalt and old bins next to the clean lot. It is a clean edge, but the
difference in style shows until the streets follow.

## Needed from others
- **One line in `src/game/lifts.js`** (not my file): `this.model.fitTo?.(car)` where `setLight?.('busy')` is called. It measures the car once per type and
  sets the pads to its sills. Without it the sedan fits (1 mm), the pads sit 3.4 cm inside the sports car's sill (not visible from
  outside), and tall old cars such as the SUV float about 10 cm above them. Cars with sills under 15 cm stay slightly inside even with it.
- `CONTRACTS.md` still describes the hazard-striped floor marking of the lift.

## Decisions
- "DROP-OFF" is new text; "PICK-UP" moved onto the lane, because the corner pillar hid part of it.
- I raised my own lab budget for the asset `garage` from 26,000 triangles and 7 calls (hall only) to 36,000 and 9 (hall and lot).
- Lifts, stations and plants throw their shadows from plain hidden shapes.

## Not done or not verified
- Not looked at on an iPhone.
- The triangle budget is nearly used up (1.49x of 1.5x in the lot view): the remaining garage props must not add any.
- Stations and parts for battery, engine and paint, toolbox, pads, cart, valet stand and billboard are still the old models. They do not look broken
  next to the new ones, but the paint and engine stations look plainer.
