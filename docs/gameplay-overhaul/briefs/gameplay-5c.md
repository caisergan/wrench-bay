# Role `gameplay`, step G5c: pastimes (cat, fishing, time trial)

Port 5214 (another gameplay role works on 5217 on streets and trucks). Read `docs/asset-remake/briefs/common.md`, `../ONLY-YOU.md` (rules for everything, part C, and the note at its end), `docs/asset-remake/reports/play-props.md` and CONTRACTS.md 4a (all models are ready), `../reports/gameplay-5b.md` (test drive: gates, camera, road), `special-drive.js`, `special-road.js`, `turn.js`, `getin.js`, `traffic.js`.

**Why**: the user: "oyuncunun zaman geçirebileceği şeyler olsun keyifli bir şekilde". Three things to do when you do not have to do anything. No timer that calls you, no chip in the HUD, no loss. They are found by walking past. The garage earns on meanwhile.

**You own**: `src/game/*`, `src/core/*`, `src/config*.js`, TOWN.md, CONTRACTS.md, `tools/gameplay-check/*`; small additions in `src/ui/*`. Models: only what stands in the way of playing.

## Small ones first (from `docs/asset-remake/reports/perf.md`)
- `yard.js` `refill()` builds three wrecks in one frame (336 ms at an iPhone's pace) when the yard opens and at the start: one stand a frame, or each when its tarp comes off.
- `town.js`: a building is made in the frame its building site ends (60 to 170 ms): call its factory once while the site stands, so the opening does not stutter.
- **Special jobs pay by the wrong measure** (`../reports/balance.md`, point 3): `rewardFor` in `specials.js` pays in average garage cars, so from fame 9 on the garage with its special jobs is worth only 1.02 to 1.13 x idle. New measure: about 2 to 2.5 minutes of the whole town's income (`state.income.rate`), never less than today's pay, still a round sum, the jobs keep their
  order among each other (express, mystery, test drive, star). Aim 1.3 to 1.45 at every fame, measured with `node tools/balance/hands.mjs`; the first 20 minutes stay as they are.
- `PAINT.spawnInterval` 11 -> 9 so that lamps and second painter have customers; look at the curve (`tools/balance/curve.mjs`) that garage to ferry stays above 2.5 hours for the normal player.
- `PROJECT.polishBonus` is read nowhere although a restored classic can be polished: make it count or take it out with its text.
- Whatever stands around several times joins with `crowd(mesh)`; never `frustumCulled = false`, use `rowSeen`.

## 1. The garage cat (first, it is with the player all the time)
- **Arrives** one quiet day after the second mechanic: sits at the edge of the lot and looks. Next visit a bit nearer. An empty bowl stands by the wall; fill it (a tin from the lunch hatch or the vending machine, or for a few coins at the bowl) and it is yours. No text except one line, once.
- **Lives**: sleeps on a **warm** bonnet (a car that just came off a lift or parked), on the crew table, in the sun by the door; stretches, washes, looks up when you come, follows you for a while, sits down when you work long, rubs your leg when you stand still for 4 s. Standing beside it strokes it: purr, eyes shut. Three coats: which one comes is chance and stays in the save. Name: one of ten by tapping the bowl's tag, no typing.
- **Gives**: once a day a coin or a gem laid at your feet, now and then a golden wrench's direction (it sits down and looks that way).
- Never in the way: it leaves a bonnet about 3.3 s before the car moves (a customer who is ready waits for it with a smile), walks round everybody, is never under a wheel or lift. Hungry only means it asks more often; it never leaves, never gets ill.
## 2. Fishing off the quay
- A rod in its rest with a fish on the sign. Stand there: you cast by yourself. Wait 3 to 9 s, one or two shy dips, then **the float goes under: pull the stick away from the water** within about 1 s. Then the reel: hold against the pull while the rod bends, let go for a moment when it bends too far (a slack line loses nothing, a snapped one does not exist: the fish just swims off with two sad notes). 10 to 20 s a fish.
- 14 catches by chance and place (deeper at the pier's end), the golden one rare. New ones go up on the **catch board**. Fish go into the bucket: the cat takes one, or the diner's cook buys them (a small till of its own, about half of what special jobs bring: it is for joy). All 14: a cap with a hook, some gems.
- It must work with the thumb lying anywhere on the screen and in both directions of the quay.
## 3. Time trial
- The arch stands on the ring road when Main Street is open. Drive under it **slowly in any own vehicle or a restored classic** and stop on the line: three lights, go. One lap (about 35 to 45 s) through the town, a few gates, against your own best as a **ghost**; medals bronze, silver, gold and the best time per vehicle on the board. Driving on instead of stopping means nothing happens.
- The street thins out before the start; whoever is still there gives way. A bump costs time by itself, nothing else. Leave the road and it is over without a word.
- Once a day a small prize for a medal; the rest is honour. The ghost is saved small (at most 6 KB for all vehicles together).

## Its own rules
- Everything works while the garage is at its busiest: away calls stay as quiet as decided, a special job is not offered during a cast, a lap or while the cat sleeps on your arm.
- Sounds: names in `docs/sound-overhaul/briefs/sound-4.md` (all made; loops are called every frame, see `docs/sound-overhaul/reports/sound-4.md`), call exactly those.
- Two sessions: small ones and cat; then fishing and time trial. Hand off between them. **The street part (time trial) waits** until the town's traffic is merged into `asset-remake`.
## Check
New jobs: a day with the cat beside a busy garage (never in a car, a wall, a person, never moved by a lift), fishing by a good, a slow and an absent player, a lap well, badly, broken off, saved and loaded in every phase. All old jobs green. Browser: each by hand at 430x932, is it fun a tenth time? Films `/tmp/wb-assets/g5c-cat.mp4`, `/tmp/wb-assets/g5c.mp4`, silent. Report `reports/gameplay-5c.md`.
