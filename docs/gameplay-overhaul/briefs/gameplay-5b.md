# Role `gameplay`, step G5b: test drive, star customer, perfect turn

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), `../ONLY-YOU.md`, `../reports/gameplay-5a.md` (the offer system you build on), TOWN.md 4.18, then `src/game/specials.js`, `special-express.js`, `special-mystery.js`,
`honours.js`, `repair.js`, `cars.js` (driving), `roads.js`, `town.js`, `wash.js`, `paint.js`. `../../asset-remake/reports/wiring.md` tells how people move now.

**Why**: the user wants things to do "keyifli bir şekilde": fun by themselves, not another chore. Express and mystery are in. These three use what is best in the game: driving, the town, and the feel of a job done well.

**You own**: `src/game/*` (except the door lines in `getin.js`, another agent is there), `src/core/*`, `src/config*.js`, TOWN.md, `tools/gameplay-check/*`, small props in `src/models/special/*`. In `src/ui/*` only the smallest additions. Not yours: other models, audio.
`world-streets` is rebuilding the streets right now with the same layout: take positions from the config, never from the look.

## 1. Perfect turn (the smallest, do it first, it touches every repair)
While the player works at the mat, the job ring shows a bright arc of about 14 % somewhere in its second half. **Stepping off the mat while the ring's end is inside the arc** gives "Perfect!": the job is finished at once, a clear sound (`perfect-turn`), sparks from the tool, a hop of the counter. Standing still works exactly
as today, stepping off elsewhere pauses the job as today: nobody loses anything.
- It must reward skill, not speed up the game by much: measure it. Target for a player who hits 70 %: 5 to 8 % more income. Three in a row: the next arc is a bit narrower and pays a small tip; the row is shown as small stars on the ring, no text.
- Not in tutorial steps, not on special jobs whose clock runs in another way, not for staff. Very short jobs (high upgrades): below 0.9 s there is no arc; say what share of late-game jobs still has one, and if it is small, propose something in the report.
- The first time, one hint line. Colours: readable for colour-blind players, at 430x932 under the bubble.

## 2. Test drive (`special-drive.js`, a special job)
The offer car's owner points at a wheel: "listen to this". The player drives it off the boss spot, **out of the lot, round a short course of 5 to 7 gates in the open part of town, and back** to the owner. Before the town is open the course stays on the lot and Harbor St if the bounds allow it, else this kind is not offered yet.
- A gate = two cones and a painted line, only the next two are visible, with the existing pointer to the next. Three or more courses, chosen by what is unlocked; no gate where cars wait, on pads or on crossings.
- **Smooth is the skill**: the ride has five sparks above the car; every bump and every hard stop costs one (not less than one stays). A cup of coffee on the roof that wobbles, spills and tips would show it better than any number: build it, if it reads from the game camera. Pay by sparks left, inside the range of the other specials.
- No clock. Leaving the car or standing still 45 s: a valet fetches it, normal pay. The garage never waits for the player: the crew goes on as in any other absence, no calls beyond today's rule.
- At the end the owner nods and says it in one gesture; at five sparks a short celebration.

## 3. Star customer (`special-star.js`, rare: at most every fourth offer, only with wash or Spray Bay owned)
A celebrity (sunglasses, scarf, a look of their own: 12 different ones from the people kit) comes in a club car and wants the whole treatment: repair by the player, then a **colour of their choice** if the Spray Bay is owned, then a **wash** if there is one. The bubble shows the steps as icons and ticks them off. The player drives the car from shop to
shop and works at each; staff leave it alone, a booth and the wash arch are kept free for it once it is close, and nobody else waits more than one car's time. Fans: two or three people with phones at the kerb.
- No clock either; patience is a mood, never a loss. Left alone for 60 s, the crew finishes it for normal pay.
- Pay: cash in the range of the specials times the number of shops, fame, and a **signed photo** for the lounge wall: a set of 12, each celebrity once (one canvas like the showroom's collection wall, a place on the lounge's wall from its model; before the lounge is owned they are kept and go up when it is). All 12: gems and a small golden star on
  the garage sign.

## 4. Rest from `wiring`
- A rescued car drives from the tow zone to its slot without a driver, and the tow truck backs into its shed without one. Somebody must sit there (the valet, the tow driver, or the player who has just parked it: whatever is logical).
- The street in front has cars that turn in: they must not go through a test-drive car or a gate.

## Rules
As in G5a: one thumb, no buttons, always optional, one offer at a time, pay by multipliers of the normal payout, old saves load, one hint line each, ever. No text needed. New sounds: `ctx.sfxAt` with a new name, listed in the report for the `sound` role with moment and wish.

## Check
- `tools/gameplay-check`: new jobs for all three, the 200 offers now with all four kinds; a save in the middle of each phase; each kind played well, badly, ignored, left. The full run stays under 80 s (it runs in 4 processes: split big jobs).
- Income as in G5a (`income.mjs`): idle, active without, active with specials: the last stays at about 1.5 (at most 1.7) times the idle one. Time to garage complete within noise for an idle player.
- In the browser at 430x932, silent: every kind by hand (or by a bot that steers the joystick) in time and late, perfect turn hit and missed. Is the arc readable with a thumb on the screen and the bubble above? Is a gate visible early enough at full speed?
- One silent film of all three, under 6 MB, `/tmp/wb-assets/g5b.mp4`, not in the repo; pictures in `pictures/g5b-*.jpg`.

Order: perfect turn, test drive, star customer, rest. Commit after each. Hand off at 55 % of your context: the star customer is a good place for a fresh session.

## Second session (lead, 2026-12-25)
Parts 1, 2 and 4 are integrated. Read `../progress/gameplay-5b.md` first, then build in this order:
1. **The ring of the perfect turn, finer.** The user asked for "more refined" signs in the world the same day (pins of the guide: flat, thin navy line, no thick frames, `docs/asset-remake/img/guide-pins.jpg`). The ring is a thick white band with a heavy black outline and a clumsy badge for the stretch. Make it slim: a thin band, one navy hairline,
   the stretch in the same width but bright, a small round head, small stars. It must still be readable under a thumb at 430x932.
2. **Yes to one ring for all parts at the car** when each job alone is too short (late game): one ring for the whole bundle, one hit finishes the bundle, one tip. Goal: a ring on at least half of the player's visits to a mat at every stage, 5 to 8 % of the income early and in a finished garage, not less than 3 % late.
3. **Star customer**, as in the brief and in your predecessor's plan.
4. **Nobody drives an empty car** (answer to the question in the hand-off: yes). Cars that roll up in the lane and cars that back off a lift to the pick-up stop have somebody behind the glass: in the lane the owner stays in the car until it stands at the front; off the lift the valet or the mechanic who has just finished it. Where that would slow the garage or
   change its rhythm, put a driver behind the glass without the walk. Nobody may be in two places at once.
5. `offers*` with four kinds, `income.mjs`, time to garage complete (idle player, within noise of before), film, one build.
6. Small ones found by `guide`: with no free lift the yellow hint still says "Drive to a free lift!" (`hud.js`), say what is true ("All lifts are busy") or say nothing; the first particle effect of a game costs about 12 ms once: build its sheet behind the title screen (`world/effects.js`, `warmup.js`); on a test drive the trail runs along
   the kerb in places instead of the middle of the lane.
`guide` is integrated: the player is led by `ctx.guide` (pin, zone, trail), read TOWN.md 6a.8. The star customer uses it for every step. The streets are new (same layout), the Platinum Club has its models (gameplay comes in G3, not now).
