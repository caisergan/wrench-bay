# G3 Platinum Club: progress

Order: 1 arrival and leaving with one lift, 2 three stars, 3 chain, 4 staff, 5 economy, 6 small ones (pin at the mat, `--part`), 7 checks, browser, film, report.

## Design decisions (made before the code)
- **Files**: `src/game/club.js` (facility, car, lift, owners), `club-table.js` (turntable, polish, goodbye), `club-staff.js` (doorman, host, master tech, detailer, barista), `polish.js` (the cloth, shared with project cars), `src/models/special/club.js` (tray, arcs, sweep).
- **Third star by hand = spotless.** The detailer polishes three sides and leaves the last one for you if the car has its other two stars; he waits beside it. Without one of the two he does all four.
- **The sand of the fast star runs from the moment somebody takes the car**, not while it waits: nobody is punished for being elsewhere.
- **A doorman is there from the start** (free): he greets and moves cars from the lift to the turntable, so no car moves empty and nobody appears out of nothing.
- **Money**: into the player's hand when he is near the car, else on a small tray at the carpet, on the owner's way.
- **One sign**: three stars in the head strip of the job bubble; below it the gold cases only while the car is on the lift.
- Only the first car of the lane can be taken, so nobody gets into the second one while polishing beside it.

## From the lead while working (bind)
- Sounds, exactly these names, through `ctx.sfxAt`: `club-arrive` (car reaches the carpet), `club-flash` (photographers), `star-fill` with n = 1..3 in the event, `star-crack` (bump), `polish-wipe` (repeats while polishing), `polish-side` (one side is mirror), `polish-sweep` (all four in one round), `club-goodbye` (leaves with three stars), loop `club-room` with the number of guests, like the lounge murmur. Other new names: list them in the report. `sound-3` may add a line or two in `project-car.js`.
- Menu pictures are integrated on `asset-remake` (a7e6c20) and found by the English card name (`BY_NAME` in `src/ui/pics/index.js`): renaming an entry of `VIP_UNLOCKS` means changing it there too. I rename none.
- A game tab can eat 4 GB of disk through swap: keep it short.

## Hand-off 1 (context at 50 %)

### Done and checked
- **Part 1, arrival and leaving**: `soon` is gone, a club car goes the whole way with one lift; the doorman moves it, so no car is empty. No gold VIP in the garage lane once the club stands; the one on the lot finishes there.
- **Part 2, three stars**: careful, fast, spotless, the star strip in the job bubble (`setStars` in `ui/label-job.js`, `job.css`, icons `starOut` / `starCrack`), polishing with arcs, flowing round, light sweep, money by hand or on the tray.
- **Code for parts 3 and 4 is there and runs** (`furnish` in `club.js`: bar + barista, tech, host + desk, second lift, detailer + trolley, photo wall), but no piece is measured and **the pay pads of the chain were never looked at**.
- Checks (`tools/gameplay-check/checks/club.mjs`): `clubStars` 8/8, `clubStaff` 5/5, `clubNobody` 4/4, `clubLeave` 3/3 (8 phases), `clubReload` 2/2 (8 phases), `clubOpens` 4/4. Also run and fine: places, goals, missions, saves, garage, paint, managers, upgrades, perfectTurn, atTheWheel, projectBubble, projectRules, projectShare, seven offers jobs. **The full check was not run.**
- `run.mjs --part 1/2` and `2/2`; an unknown job name stops at once. Offers jobs split (25 / 17 each). `--part` itself was **not run yet**.
- Seen in the browser at 430x932, silent: lane, lift, polishing, sweep and turn, money by hand, detailer leaving the last side, a bump. Pictures `g3-show.jpg`, `g3-pay.jpg`.

### Next, in this order
1. **Chain**: look at the pads in the browser (bar, tech, host, lift, detailer, photo wall; do they lie in the way?), a `t.row('VIP_UNLOCKS.<id>', ...)` for each of the six, `t.row('PROPERTIES.vip.1', ...)`, `t.row('MANAGERS.vip', ...)`: without them the full run fails with "for sale, but no job measures". The manager's way to the tray (`fac.tray.reach` in `manager.js`) was never run.
2. **Numbers**: `VIP.patience` 60 s is far too long (by hand 80 to 90 % of the sand is left at the late stage, the tech alone never loses the star, so the bar has no effect). Idea: about 30 s, so that two or three faults are done in time and four only with the bar or the boss. Then `income.mjs` with the club: worker there 1.3 to 1.7 x idle; pay-back table. A visit now takes about 20 s on the turntable by hand, 30 s by staff. Spawn 45 s (27 s with the wall). Offline income for the club (`addOfflineSource`, like `paint.js`) is missing.
3. **Guide for the first visit** (each step once, `state.town.hints.club_*`) and one hint line each (`ctx.specials.hint(id, text)`): take the car, gold case, cloth, money. Hint texts in `hud.js` `whereTo`: the club says "Drive to a free lift!"; better "a gold lift, gently".
4. **Away calls** (`away.js`): name is 'VIP Club' and the text "Speedy bonus"; for the club "fast star". A mild call when the last side waits would give the reason to come over.
5. **Small ones**: pin gone while the player stands on the mat and works (`guide.js` / `guide-steps.js` `first()`, kind 'work'); not started.
6. More checks: both lifts busy with a full lounge; 60 minutes of a busy club (nobody stuck, no car in another, no person in two places).
7. TOWN.md 4.9 and 6a (`def.prepare`, `player.pace`, `car.onPush`, `sfxAt(…, extra)`, `polish.js`), CONTRACTS.md if touched, `tools/gameplay-check/README.md` (club jobs, `--part`), film `/tmp/wb-assets/g3.mp4` under 6 MB, pictures, full check in two parts, one build, report.

### Decisions
- Staff bring two stars at most because the detailer leaves the last flank to the boss when careful and fast are there (`sys.waits` in `club-table.js`), for `VIP.finishWait` seconds. Without one of those two she does all four sides.
- The full-screen "Perfect!" shows only for the first perfect visit ever: it covered the best moment.
- A slow club car does not end the garage's streak.
- The bill is fixed when the owner has looked at the car (`car.bill`); paid at the tray on the way down if the boss is away, the rest by hand if they come after all.
- Job type is always `premium`; the real fault is `job.kind` (bubble, model, movement still to do: `repair.js` `moveFor` reads only `job.type`, so every fault looks like engine work now).

### Known, open
- `guideTown` fails 1 of 5: "a way from everywhere: cash1 from 3.8,-5.7". Not caused here: the code before G3 fails the same job with other random numbers (seeds 22 and 33 of four), G3 fails with 20261224 and 22 of five. The search-time failure in the same job came and went with the load of the Mac.
- Two "Script error. @ :0:0" in the page's console during the last look, without a source; not explained.
- The partly filled third star is hard to tell from a full small one at a glance.
- Guest and car: a guest now steps aside before they wince; changed after the last look, not seen again.
- Cost: the club adds 0.14 ms a step in Node (0.66 to 0.80).

### Sounds called
As the lead named them: `club-arrive`, `club-flash`, `star-fill` (n in the event, `o.n`), `star-crack`, `polish-wipe`, `polish-side`, `polish-sweep`, `club-goodbye`, loop `club-room` (in `soundscape.js` `places`, volume by guests). No other new names; `cash`, `done`, `engine`, `lift` are the old ones. In `soundscape.js` the repair loops read `job.kind` too.

### Tools and traps
- `/tmp/wb-assets/g3/a.mjs "<pieces>" <seconds> '{"bump":true,"away":true,"two":true}' [q]` prints one visit as a timeline; run it from the worktree root.
- Browser: `browser/page-club.mjs` (`start`, `car`, `till`, `play`, `ps.strip`). The save goes into `localStorage['wrench-bay-save-v1:gameplay']` from a page without the game (`/package.json`), then `/?autoplay&save=gameplay`. A reload overwrites it unless `beforeunload` is stopped first. `shots.mjs <folder> 5317`: folder first.
- `/tmp/wb-assets/g3/mksave.mjs <pieces>` writes `public/g3-save.json` for that: delete it afterwards (`public/` is not in the repo).
- `ctx.cars` is the garage's only; `ctx.allCars` has everybody.
- At most two Node processes at once (the user's rule), so shorter jobs help more than more workers.

Files to read first: `club.js`, `club-table.js`, `club-staff.js`, `checks/club.mjs`, `lib/club-bot.mjs`, `VIP` in `config.town.js`. Can be skipped: `rescue*.js`, `roads.js`, `special-*.js`, `project*.js`, `wash.js`.
