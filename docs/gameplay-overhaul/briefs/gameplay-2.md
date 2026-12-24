# Role `gameplay`, step G2: Rust & Gold Salvage and Bay Classics

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), `../PLAN.md`, `../reports/gameplay-5a.md` and `gameplay-1.md`, TOWN.md 4.4, 4.11 and 6a, then `CLASSICS`, `PROJECT` and the
two places in `src/config.town.js`, `src/game/town.js`, `vehicles.js`, `rescue.js` (hooking and towing), `lifts.js`, `paint.js`, and what `createJunkyard()` and `createShowroom()` return.

**Why**: from about minute 90 to 210 the game has no new content, and the crew does all the work. This is the player's own project: find a wreck, bring it home, make it shine with your own hands, drive it, sell it or fill the collection. It should feel like
the best toy in the game, not like another shop.

**You own**: `src/game/*`, `src/core/*`, `src/config*.js`, TOWN.md, `tools/gameplay-check/*`, small props in `src/models/special/*`. In `src/ui/*` only the smallest additions. Not yours: other models, `src/audio/*`. The classics and both buildings still have their
old models; new ones come later with the same names, sizes and methods, so hard-code nothing about their looks. `setRestore(0..3)` works today.

## The way of a project car (one at a time, saved at every step, no timer anywhere)
1. **Find.** Three stands in the yard, each a car under a tarp: the outline, the price and, if it is not in the collection yet, a star. Pay on the pad: the tarp flies off, dust, the name on a sign. New finds after `refresh` or after a sale; what is offered fits what the player can
   afford now or soon, and one missing in the collection is always among the three.
2. **Tow it home** with the tow truck, as a rescue is towed (same hook, same driving). Without a truck of your own the yard brings it after 20 s. It waits on a marked place on the lot that is in nobody's way.
3. **Make it run.** Push it onto a free lift (walk up as with any car; it rolls slowly, no engine). `mechJobs` with the usual parts, no patience. Mechanics help when no customer needs them. It may never keep customers from a lift for long: untouched for 60 s while cars wait, the crew finishes it first.
   The moment it starts: a cough, a puff, then it runs, and everybody near looks up.
4. **Drive it.** From now on it is a player vehicle (4.4), also around town, just for fun.
5. **Colour.** Drive it into a free booth of the Spray Bay; the first can you bring decides the colour. Without the Spray Bay this step is skipped and a primer look stays, with a lower price.
6. **Polish by hand.** On a showroom turntable, or without the showroom on the marked place on the lot: walk round it with a cloth, each of the four sides goes from dull to mirror while you are beside it. Only the player can do it. Then the finished car gets its moment: it turns once, sparkles, its picture goes on the
   collection wall, the bonus is shown.
7. **Sell or keep.** Yard office: the base price at once. Showroom turntable: x`showroomMult`, a buyer comes after `sellTime`, walks round it, nods, drives it away; the money lies on the desk. As long as it stands there or you drive it, it is yours. You may take it back until the buyer is in.
- **Collection**: first time each: +`collectionBonus` on every payout for ever, `collectionGems` for all six. The wall in the showroom and the Fame panel show it (both exist, hidden until the yard opens).
- Remove `soon` from `junkyard` and `showroom`. Bay Classics is worth buying alone: three turntables, the better price, and it may show finished cars you keep there (each different one brings a few more visitors to the garage, at most +6 % together).

## Rules
One thumb, no buttons. At every moment one arrow or sign shows the next step, and nothing hurries the player. Real-world logic: a wreck does not drive, a car without wheels nuts tightened does not leave the lift, paint needs a booth. A step can be left at any time and found again after a reload. Rescue calls, special jobs and the project never want the truck
or the boss spot at the same time: decide who waits, and say it in the report. Existing prices stay unless your measurement below says otherwise.

## Check
- `tools/gameplay-check`: the whole way for each of the six cars with and without the Spray Bay, the showroom and the truck; a save and reload at every step; no lift, booth, lane or turntable ever stays blocked; old saves that already own the places; the ferry's needs grow with the two places as `soon` goes.
- With the bot: how long one project takes (target 4 to 6 minutes of play for the first one, driving included) and what it earns per minute, against an active player without it: between 1.3 and 2.5 times, for the car that fits the stage. Time from garage complete to the ferry before and after: longer content, not a slower game.
- In the browser (`?autoplay&save=g2-...`): one car the whole way with the game's own controls, one kept in the showroom, one sold, the tarp moment and the first start looked at closely at 430x932.
- A video of one whole project, sped up where nothing happens, muted, under 8 MB, in `/tmp/wb-assets/`, not in the repo.

**Session plan**: a big step. A good place to hand off (`STATUS: HANDOFF`) is after the car runs (points 1 to 4).
