# Role `gameplay`, step G3: the Platinum Club opens

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), TOWN.md 4.9 (the design), 6a (how a feature plugs in, facilities, pads, guide), `docs/asset-remake/reports/world-club.md` (models, places, solids), `../reports/gameplay-2.md` and
`-5b.md` (what exists), then `VIP`, `VIP_UNLOCKS`, `VIP_CAR_TYPES`, `MANAGERS` in the configs, `src/game/facility.js`, `lifts.js`, `cars.js`, `paint.js` (the second facility, your example), `project-steps.js` (polishing by hand exists there), `soon-sign` states in `town.js`.

**Why**: "places that cannot be played" was the strongest finding of the user's review. The hall stands there finished and says "opening soon". After this step it is the best thing to own in the town: few cars, each one an event, and **skill pays**. The garage is about flow; the club is about care.

**You own**: `src/game/*`, `src/core/*`, `src/config*.js`, TOWN.md, CONTRACTS.md, `tools/gameplay-check/*`, small props in `src/models/special/*`. In `src/ui/*` the smallest additions. Models of the club: change only what stands in the way of playing, and say so.

## How it plays
1. **Arrival.** With the club built, gold VIPs no longer come to the garage lane. A limo, supercar, classic or gold SUV rolls to the red carpet; its owner gets out by the door, walks the carpet, takes a sofa (host greets, photographers flash once). Slow and rare: `spawnInterval`, at most two waiting.
2. **Careful.** The player gets in and drives to a gold lift. A bump faster than `bumpSpeed` costs the star: a dull thud, the owner winces, the star over the car cracks. No numbers. The lane to the lift is wide enough to do it well on the first try, not without looking.
3. **Fast.** 2 to 4 jobs, all with the gold case from the cabinet. The star runs out like a sand glass (the patience), quietly.
4. **Spotless.** The car backs onto the turntable by itself, with somebody at the wheel. The player walks one lap with the cloth: each side goes from dull to mirror. Whoever does it in one flowing round gets a sweep of light over the car.
5. **Goodbye.** The owner comes down the carpet, looks at the car (three stars: delight, a bow, a photo flash; fewer: a friendly nod), gets in; the turntable turns it to the exit; money and gems in the owner's hand to yours or on the tray, not as a pile thrown on the floor.
Three stars over the car are the only sign: they fill, crack or stay empty. **No fail, no red, no countdown.**

## Its own points
- **Always fair to an absent player**: with nobody there the club works through its staff slowly (master tech, host, detailer do their own star each: host = careful, tech = fast, detailer = spotless) and earns the normal share; before they are hired cars wait, nobody gets angry enough to leave a mark. Away calls (`away.js`) know the place.
- **The hand is better than the staff**: staff bring at most two stars together, the third (your choice which, tell why) only comes by the player's hand. So the player has a reason to walk over.
- The chain in `VIP_UNLOCKS` works piece by piece and every piece is measured in the "what is sold" table of the check. Second lift, bar, paparazzi wall: visible effect at once. Manager and dispatcher of the garage do not reach the club unless the config says so.
- Economy: with all pieces, a player who works there earns about what they would earn with special jobs in the garage (1.3 to 1.7 x idle), so it is a choice of mood and not of duty. Price and pay-back time like the Spray Bay's. Fame and gems as in TOWN.md. Say what you changed.
- Free things already there and use them: `createPolishKit`, `photo wall setFlash`, `goldLift` ring light, `rev()` of cars that have it, boarding by the doors (`getin.js`), the guide for the first visit (every step once), one hint line each, ever.
- **Star customer** (G5b) may come from the club's guests, no change needed. The gold VIP of old saves: whoever is on the lot when the club opens finishes normally.
- **Nobody drives an empty car**, a facility with its own `depart` hook must put the driver behind the glass itself.
- The `soon` state goes for `vip` only; old saves that own it get it ready to use.

## Small ones from the lead's look at G5b
- While the player already stands on the work mat and works, the guide's pin (wrench) still hangs beside the ring. Once you are at the target the pin goes and only comes back when you leave without being done.
- The full gameplay check takes more than two minutes on this Mac when memory is short. Split the longest jobs so that no single one takes more than 15 s, and give `run.mjs` an option `--part 1/2` that runs a fixed half, so that two calls cover everything.

## Check
- New jobs: a car with three stars, one with none, all by staff, all by hand, half and half, player leaves in every phase, save and load in every phase, both lifts busy, a full lounge, club bought while a gold VIP is on the lot. 60 minutes of a busy club: nobody stuck, no car inside another, no person in two places.
- Income (`income.mjs`): town stage with the club at each point of its chain; pay-back time of every piece in a table.
- In the browser at 430x932, silent: buy it on the building site, first visit with the guide, every piece bought, a three-star car, a bumped car. Is every star's state clear without a word? Does the limo get everywhere?
- Film, silent, under 6 MB: `/tmp/wb-assets/g3.mp4`; pictures `pictures/g3-*.jpg`.

Order: arrival and leaving with one lift first (a car goes through with zero stars), then the three stars, then the chain, then staff, then economy. Commit after each; hand off at 55 % of your context.
