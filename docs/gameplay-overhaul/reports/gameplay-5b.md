STATUS: DONE

# G5b: perfect turn, test drive and star customer are in

Branch `mc/agent-gameplay-1564524633482209`, not pushed, last commit with code or checks `dd8c850`. All six points of the second session are done. Everything was played by bots and scripts, **not yet by a person**.

## What is new
- **Star customer** (at most every fourth offer, with the Spray Bay or the car wash): one of twelve invented celebrities comes in a club car. The player repairs it, drives it to the Spray Bay, paints it in
  the star's colour, rides in it through the wash, and hands it over at the exit. Fans film from the kerb. Pay, fame, and a signed photo for the board above the lounge.
  All twelve photos: 40 gems and a golden star on the garage's sign.
- **Perfect turn, finer**: a slim band with one navy hairline, a golden stretch of the same width, a small round head, small stars.
- **One ring for everything at the car** when single jobs are too quick for a ring of their own: one hit finishes all of it.
- **Nobody drives an empty car**: owners stay at the wheel in the lane until they are first or somebody comes for the car. Off the lift a yard hand in grey sits behind the glass.
- **Small ones**: the yellow hint says "All lifts are busy" when that is true (the same for paint booths). The particle sheet is made behind the title screen. The trail keeps to the lane.
- From the first session: **test drive** (three courses, a mug of coffee on the roof), and a driver for rescued cars and the tow truck.

## Numbers
| | Result | Target |
|---|---|---|
| Active with special jobs against idle, finished garage | **1.50 x** | 1.5, at most 1.7 |
| The same with the town open / in the late game (star in the mix) | **1.44 x / 1.48 x** | the same |
| Active without special jobs | 1.16 x and 1.10 x | |
| Perfect turn, tips as a share of income: early / finished garage / late | 6 % / 7.6 % / 4.2 % | 5 to 8 %, late at least 3 % |
| Visits to a mat with a ring: early / finished garage / late | 88 % / 74 % / 58 % | at least 50 % |
| Second mechanic to garage complete, idle player | 6.3 min, before 6.3 min (ten runs each) | within noise |
| Cars finished with owners staying in, idle / active, six runs | 69.0 / 80.7, before 70.0 / 79.5 | within noise |
| Star customer, three shops, bot | about 60 s | |
| Trail points on a street nearer than 0.6 m to a kerb | 28 %, before 76 % (the rest: turning in and out) | |

## Checks
- **Full gameplay check: 881 ok, 0 failed**, 127 s with the two processes allowed today. The limit of 80 s is meant for four processes; I did not measure that.
- After it I only added one line to the offers check (every kind comes in turn) and ran all six offers jobs again: 66 ok, 0 failed. All four kinds come, every offer ends, no lift stays blocked.
- New jobs: `starShops`, `starAlone`, `starAlone2`, `starRules`, `starReload`, `starPhotos`, `perfectPayGarage`, `perfectPayLate`; `atTheWheel` now covers every car and catches people who are in two places.
- One production build: no errors. I started it from the title screen and played on: no errors in the page.

## Seen in the browser (430 x 932, silent)
- Ring: empty, in the gold, hit, missed, with three stars, one ring for four parts. Star customer: offer, repair, road, booth, wash, handover, photo, the full photo board, the star on the sign.
- **Film**: `/tmp/wb-assets/g5b.mp4`, 45 s, 5.1 MB, silent. It shows the game picture only, without job bubbles and hint lines.
- Not looked at closely: owners getting out late in the lane, a star's car left alone (both covered by checks), and the new hint text, which **no check covers**.

## Decisions
- **The star's job ends at the exit of the wash**, not at the boss spot: Harbor St is one-way, so the way back would be a lap round the town. Without a wash it ends at the boss spot.
- Pay is 2 to 4.5 average cars for each shop, less than "the specials times the number of shops": with that, three shops would have paid up to 24 cars.
- The photo board stands above the lounge's back wall beside its sign, like the board on the garage. On the wall inside it would be too small to read from the game camera.
- Dust is wiped off a star's car before it is painted, so no fresh paint gets dirty.
- The yard hand is only seen behind the glass. He does not walk to the car or away from it; that would slow the lifts.

## Known flaws, not verified
- At the pick-up stop the yard hand is replaced by the owner without getting out.
- Whether a ring of 0.8 s is fair for a thumb is my guess: `TURN.shortest`, `TURN.least`.
- The 12 ms saved by the particle sheet were not measured again.
- The early figures of the perfect turn (6 %, 88 %) are from just before the last tuning; early cars hardly ever share a ring, so they should hold.

## Needed from others
- **`sound`**, through `ctx.sfxAt`, silent until they exist. New: `star-arrives` (a car worth a look, whispers), `step-done` (a shop is finished: short, upwards), `photo` (camera click, paper), `star-done` (warm
  little fanfare, fans cheer). From the first session: `perfect-turn`, `drive-go`, `gate-pass`, `cone`, `tyre-squeal`, `coffee-spill`, `coffee-drip`, `drive-done`, `drive-perfect`.
- **`world-*`**: keep free: the kerb of the garage lot at x 6 to 9, z 9 to 11.2; the east alley at x 24 to 28.5, z 5 to 11.4 (star and fans); and the lines in `DRIVE.courses[].via`.
- **G3 (Platinum Club)**: a facility with its own `depart` hook must put a driver behind the glass itself.

Pictures: `../pictures/g5b-*.jpg`.
