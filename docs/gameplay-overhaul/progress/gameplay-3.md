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

## Finished (second session)
All parts are done; the report is `../reports/gameplay-3.md`, the design as built TOWN.md 4.9. Open points are in the report under "Open".

### Tools and traps
- Browser: `browser/page-club.mjs` (`start`, `car`, `till`, `play`, `film`, `ps.strip`). The save goes into `localStorage['wrench-bay-save-v1:gameplay']` from a page without
  the game (`/package.json`), then `/?autoplay&save=gameplay`. For the club's guide the save needs `stats.unlocks` >= 3 and no tow truck (rescue calls come first).
- Labels fade with the real clock: wait 0.3 s before a screenshot when the page's clock is held.
- `ctx.cars` is the garage's only; `ctx.allCars` has everybody. `club-income.mjs 1 town from=5` measures only the end of the chain.
- "Script error." in the console comes from the browser tool's snippets, not from the game.
