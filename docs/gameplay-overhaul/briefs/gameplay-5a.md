# Role `gameplay`, step G5a: special jobs only the player can do

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), `../ONLY-YOU.md`, `../reports/` of step G1, then
`src/game/cars.js`, `lifts.js`, `facility.js` (hooks), `staff.js`, `player.js`, `owners.js`, `registry.js`, `src/core/state.js` (streak, payout).

**Why**: about 25 minutes in, the crew does everything and an idle player repairs as many cars as an active one. The user wants things to do that are fun by themselves ("keyifli bir şekilde").

**You own**: `src/game/*`, `src/core/state.js`, `src/config*.js`, TOWN.md, `tools/gameplay-check/*`, new small props in `src/models/special/*` (build them with the world kit, see `src/models/world/`).
In `src/ui/*` only the smallest additions. Not yours: other models, `src/audio/*`, `src/ui/audio.js`.

## 1. The offer system (`src/game/specials.js`, a registered system; all numbers in `SPECIALS` in the config)
- Starts with the second mechanic. First offer 60 s later, then 120 to 180 s after the last one ended. Only while the player has been on the garage lot for 10 s; nobody calls them back from town.
  Never during a rescue, a paint job, a build moment or the first steps.
- The car does **not** join the drop-off lane. It pulls up at its own **boss spot** on the forecourt: a marked place that no other car's path crosses. Find it on the current lot, with room to walk round and to drive to every lift.
- It waits 40 s. The player walks up and gets in as with any car, that is the yes. Nobody comes: the driver shrugs in a friendly way and leaves. No penalty, no sad sound, streak untouched.
- Once taken, the player drives it to a lift. The valet keeps one lift free for it until it is there. Crew and valet never touch it: a mechanic beside it folds their arms or steps back.
- **It can never block a lift.** Time over, or the player away from it for 45 s: it turns into a normal car and the crew finishes it for normal pay.
- Two kinds for now, in turn, the first ever is the express job. Made so that G5b can add test drive and star customer without touching this file much.

## 2. Express job
Arrives with its beacon on. 2 or 3 jobs from the unlocked parts. A big ring on the floor round the lift empties while the time runs: base time from what a player at that upgrade level really needs (measure it: walk, pick up, work),
plus 35 %, inside 45 to 70 s. It starts when the car sits on the lift. In time: pay x4, confetti, the driver salutes, lights and siren on the way out. Late: normal pay, a thank-you, no more.
The service cars come from the car agents as `look.service` = `ambulance` (van), `chief` (pickup), `police` (sedan), `race` (sports). If a model does not know it yet, use the plain car with a small beacon from `src/models/special/`.

## 3. Mystery fault
The job bubble shows one "?". On the lift, the car has four check spots, marked on the floor: nose, one wheel, tail, and below (stand beside the raised car). Standing still there for 0.8 s shows what is to be seen and heard there:

| Real fault | Nose | Wheel | Tail | Below |
|---|---|---|---|---|
| tire | fine | wobbles and hisses | sits low on one side | fine |
| oil | ticks | fine | thin blue smoke | dark drops, a small puddle |
| battery | click, click, nothing; lamps glow dim | fine | tail lamps flicker | fine |
| engine | knocks and shakes | fine | puffs of black smoke | fine |

"Ticks" and "knocks" are close on purpose: one look can mislead, two settle it, none ever lies. Bring the part you believe in to the work mat. Right the first time: x3 and "Good eye!". Wrong: the part hops back into your hands, the car
shakes its nose, try again for normal pay. Spots already checked keep a small sign of what was seen above the car. A **board on the garage wall** gets one drawing for every symptom solved for the first time (up to 9), without words.

## 4. By your own hand
The streak and its multiplier stay as they are; the crew keeps it going alone, so honours must not hang on it. Count cars where the player did at least one job and that finished in time, in a row. A late one of those starts again at 0; the
crew's own cars neither add nor break. Special jobs count 3. Honours, visible in the world as long as the count holds: **15** golden wrench in the hand, **25** boots that sparkle, **40** gold frame round the garage sign,
**60** the crew stops for a moment and applauds, then again every 20. One toast each. Save the count and the record.

## Rules
One thumb, no buttons, no text needed to understand it: the first express and the first mystery each get one hint line, never again. At most one offer at a time. Prices only through multipliers of the normal payout. Nothing here makes the garage
slower for someone who ignores it. New sounds: call `ctx.sfxAt` with a new name (unknown names are silent) and list name, moment and wish in the report for the `sound` role. Old saves load; the new fields have defaults.

## Check
- `tools/gameplay-check`: 200 offers on a bot in a headless world at several stages of a garage: every offer ends, no lift stays blocked, the lane never stops, no offer during the forbidden moments, a save in the middle of one loads cleanly.
- Income over 20 minutes in a finished garage, three bots: idle, active without specials, active with them. Target: the last earns about 1.5 times the idle one. Time to garage complete not longer than before. Say what you changed to get there.
- In the browser (`?autoplay&save=g5a-...`), by hand: one express in time and one late, one mystery right and one wrong, one offer ignored, one left alone on the lift, all four honours (dev tool). At 430x932: is the ring readable, does a bubble hide a
  symptom, can every check spot be reached between two lifts with cars on them?
- A video of one express job and one mystery, muted, under 6 MB, in `/tmp/wb-assets/`, not in the repo.
