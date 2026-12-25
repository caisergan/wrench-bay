STATUS: HANDOFF

# G5b: perfect turn and test drive are in, the star customer is not begun

Branch `mc/agent-gameplay-1564524633482209`, not pushed. Parts 1, 2 and 4 of the brief are built, checked and seen in the browser. **Part 3, the star customer, has no code yet**; its plan
is in `../progress/gameplay-5b.md`. The film of all three and the production build wait for it.

## What is new
- **Perfect turn**: a ring runs round the player while they repair, with a golden stretch in its second half. Walk off inside it: "Perfect!", the job is done, a tip. Stars under the ring count the row.
  The job bubble moves up, so you can see yourself work.
- **Test drive**: three courses with 6 or 7 gates. A mug of coffee rides on the roof under five stars; bumps, cones and hard stops spill it. The owner is delighted, nods or shrugs, pays and drives off.
  Left standing for 45 s, a runner fetches the car.
- **Somebody at the wheel**: the owner of a rescued car gets out of the tow truck and drives it into the lane. A yard hand backs the truck into its shed.
- New tools for others: `src/game/way.js` (a car's way through town round everything solid) and `bootGame(save, { env: true })` (the headless check with the real crates and skips).

## Numbers
| | Result |
|---|---|
| Active with special jobs against idle, finished garage, 3 runs | **1.49 x** (target 1.5); active without: 1.16 x |
| Perfect turn, player who hits 70 %, tips only | early garage +7.6 %, finished garage +2.5 %, late game +0.4 % |
| Player's jobs that have a ring | early about 90 %, finished garage 37 %, **late game 6 to 13 %** |
| Test drive, bot | smooth 4.8 of 5 stars, rough 1; 22 to 49 s |

- **The perfect turn misses your 5 to 8 % outside the early garage.** The time saved is worth about 1 %, so I added a tip to every hit (0.3 average cars, 0.6 after three in a row).
- **Proposal for the late game**: one ring for all parts lying at the car, instead of one per job. Fast tools finish most jobs in under 0.9 s, too short for a ring.

## Checks
- Full gameplay check with two processes: 814 ok, 4 failed, 105 s. The four were faults of the checks (a bot that could not walk home from town; a limit set too tight). Fixed, and those jobs run again with the
  other offer jobs: 76 ok, 0 failed. I did not repeat the full run, and did not measure it with four processes (the 80 s limit).
- 200 offers with express, mystery and test drive in turn: every one ends, no lift stays blocked, the garage never stops. Saves in the middle of a drive, a fetch and the way out load and run on.
- Browser at 430x932, silent: ring hit, missed and in a row; offer, gates, a spill, the return; rescue and truck. All by bot or script.

## Decisions
- A perfect turn counts when the player sets off, not at the edge of the mat: the work stops at that moment.
- No course uses the east alley: washed cars come out of it, and crates leave 1.0 m free.
- During a test drive no car backs off a lift for up to 8 s while the player crosses the lot, and others give way on the road.
- One word more in `src/ui/hud.js`, so "Drive to a free lift!" does not show on a test drive.

## Not verified, known flaws
- **No person has played any of it**: whether a thumb hits the gold and eases off the brake is my guess. The numbers are in `TURN` and `DRIVE` (config.js).
- A rescued car now leaves about 6 s after it is put down, because its owner walks to it first.
- Found, not fixed: cars that roll up in the lane, and cars that back off a lift to the pick-up stop, still have nobody at the wheel. Tell me if the next session should do it.
- Time from the second mechanic to garage complete was not measured again.

## Needed from others
- **`world-streets`**: keep 2.6 m free along the lines `DRIVE.courses[].via` (config.js): west alley, back lane, both avenues, Main St. If something closes a line, that course is no longer offered.
- **`guide`**: the drive only calls `ctx.town.setGuide(next gate)`. I changed one condition of the free-lift marker in `lifts.js` (not for cars on a test drive).
- **`sound`**, all through `ctx.sfxAt`, silent until they exist:

  | Name | Moment | Wish |
  |---|---|---|
  | `perfect-turn` | the turn is hit | bright, short, very satisfying |
  | `drive-go` | the test drive begins | engine, light start signal |
  | `gate-pass`, `cone` | through a gate; a cone is hit | soft tick upwards; hollow plastic knock |
  | `tyre-squeal` | hard stop | short, not harsh |
  | `coffee-spill`, `coffee-drip` | a star is lost; the same when only one is left | splash; one drop |
  | `drive-done`, `drive-perfect` | back at the owner; with all five stars | friendly end; small fanfare |

## Next session
Star customer, then the offers with all four kinds, income, film, one production build, final report. Pictures so far: `../pictures/g5b-*.jpg`.
