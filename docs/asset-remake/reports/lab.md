STATUS: DONE

# Report: `lab`, the test bench and the automatic checks

Work commit: 4c8be59 on `mc/agent-lab-8924237987555410` (this report is the commit after it). How to use everything: `tools/asset-check/README.md`.

## Built
- **Lab page** `/src/models/lab.html`: all 219 assets (21 car types + gold VIP, 187 people, tow trucks, traffic, ferry), every state of
  the API, five cameras, drive and walk modes, pause / step / 0.25x, `id=all` for a whole set. Everything is in the URL.
  `ab=1` shows before | after: two frames with the same state, dice, clock and camera; cost is shown per side.
- **Checks** `node tools/asset-check/run.mjs`: api, budget, fit, coplanar, mesh, tyres, motion, leaks. `--root <checkout>` runs them on
  another agent's worktree without copying anything.
- **Self-test** `selftest.mjs`: a clean stand-in car and person pass, 31 broken ones are each caught by the right check, 3 harmless ones stay
  quiet, 3 leaks are caught. It also compares the lab's copied camera, light and shadow lines with `engine.js`.
- **Open registry** (your note): props, buildings and so on need one entry in `SETS` (`src/models/lab/registry.js`) to appear in the
  lab and get budget, coplanar, mesh and leaks. The self-test proves the checks half with a demo set; the README has the recipe.

## Results on the old models (the baseline)
Full run: 219 assets, 19 to 24 s, exit code 1, 3464 failures, 317 warnings. Self-test: all passed.

| Check | Cars (22) | People (187) | Vehicles (10) |
|---|---|---|---|
| api | ok | ok | ok |
| budget | 22 fail: only shadow triangles (all over 2,000) | 187 fail: 5 draw calls, budget 1 | taxi, garbage, tow-2: shadow triangles |
| fit | 22 fail: wheels 2.5 cm outside the 1.5 m box each side, flat tyres about 10 cm, foam, towed flats 5 cm into the floor | 159 fail: wider than 0.35 m while idle | ok |
| coplanar | 22 fail, mostly dirt, foam, rust and stripes, also window corners and lamps at rest | 187 fail, mostly tools and overalls | 10 fail |
| mesh | 12 fail: triangles without area | ok | ok |
| tyres | suv only (1 cm, flat2 / spare) | - | 9 fail: bodies are built around the wheels |
| motion | ok | all 13 sampled fail: feet slide 1.5 to 6 m/s, arms snap when a pose ends, cloth 6 cm off the hand, cheer 1.6 cm in the floor | ok |
| leaks | ok | ok | ok |

Tried read-only on the unfinished trees of the other two agents, as they were at that moment:
- new sedan: 4,816 triangles, 5 draw calls, fit / mesh / tyres / motion ok, but **3,536 shadow triangles (budget 2,000)** and two coplanar spots
  (glass on paint at 0.66, 0.78, 0.28, 2 mm; a cream part at the rear at -0.07, 0.41, -1.33, 1 mm)
- new player: 1 draw call, but **1,574 triangles (budget 1,500), all of them casting shadows (budget 800)**

## Seen in the browser
Close, game, side, front, top, 3x, single and before | after, cars, town, classics, staff, customers, pedestrians, tow truck; driving, walking with a
stack, poses, pause and step. Dragging the camera moves both halves; they stay in step after one half reloads. No page errors.

## Decisions and assumptions
- **Game camera lens is 47 degrees, not 44**, at 430 x 932: `engine.js` widens it on tall phones, and the lab does the same.
- Wheels may move inwards up to 5 cm: the old ones do not fit the 1.5 m box, so "axles within 2 cm" and "inside the box" could not both hold.
  Along the car, up and in radius the 2 cm limit stays.
- A tyre may press its tread up to 2 cm into the floor (all old ones do, it cannot be seen). Bodies may not.
- People's width and height are both measured without the hat: brims would fail the 0.35 m.
- A car more than 2 cm taller or lower than before is a warning, since DESIGN.md can be read both ways.
- My limits, not from the brief: foot slide fails over 25 cm/s and warns over 12; hands and feet up to 12 m/s, trunk 5 m/s, car body 1.5 m/s.

## Not finished or not verified
- The controls for doors, driver, activities, one-shots, mood and look were only tried with faked functions; no real model has them yet. The same goes
  for the checks on seat and door spots, body lean direction, `lookAt` limits and new activities (only the door side is in the self-test).
- "Inside out" is best effort: open shells are only compared face to face, and it only warns.
- Coplanar looks at still poses only, and not at the half-way repaint (`sweep`), where two bodies overlap on purpose.
- Nobody has compared a lab screenshot pixel by pixel with the running game; the self-test compares the source lines.

## Needed from others
- `lab.html`, `lab.js` and `lab/` are copied, uncommitted, into `asset-baseline/src/models/`. Keep that server on 5209, and run
  `node tools/asset-check/sync-baseline.mjs` after changing lab files.
- New people need bones named as in DESIGN.md section 5, and `sockets.handR / handL`: motion uses them for hands and trunk.
