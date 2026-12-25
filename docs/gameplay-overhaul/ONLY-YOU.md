# Step G5: "Only you" (design by the lead, 2026-12-24)

The user on 2026-12-24: "Evet bunları ekleyelim oyuncunun zaman geçirebileceği şeyler olsun keyifli bir şekilde." Goal: when the garage runs itself, the player still has things
to do that are fun by themselves. Driving and fixing by hand are the toys of this game; automation took them away, this gives them back.

## Rules for everything here
- One thumb: joystick, standing still, stepping on or off a spot. No buttons, no text to read first.
- **Always optional.** Ignoring it costs nothing: no lost streak, no angry customer, no blocked lift.
- At most one offer at a time, from the second mechanic on, every 2 to 3 minutes, never during a rescue, a paint job or a tutorial step.
- Staff never touch these jobs ("Needs the boss"). An active player earns roughly 1.5 times what an idle one does; staff income is not cut.
- Real-world logic: every cue shows what would really happen.
- Pay scales with the garage's current income, so it matters in every stage of the game.

## A. Special jobs
1. **Express job.** An ambulance, fire chief's car, police car or race car pulls in with its lights on. 45 to 70 s to do its 2 or 3 jobs alone; a big timer ring round the lift. In time: 4x pay and a siren salute as it
   leaves. Late: normal pay.
2. **Mystery fault.** The bubble shows "?". Walk round the car to its check spots (wheel, bonnet, exhaust, underneath on the lift); standing at one shows a symptom: a wobble, a tick, smoke of one colour, a drip. Bring the part
   you think it is. Right first time 3x pay, second try normal pay. Symptoms can mislead a little, never lie. A small note on the wall collects what the player has learnt.
3. **Test drive.** The owner asks you to check the repair: drive the car round a short route in town, through 5 to 7 gates, smoothly. Fewer bumps and hard stops = a better tip. Uses the real streets and the driving camera.
4. **Star customer.** A celebrity wants the whole treatment: repair, a colour of their choice, a wash. You take the car from shop to shop. Pays with cash, fame and a signed photo for the lounge wall (a set of 12).

## B. Skill in what you already do
5. **Perfect turn.** While the player wrenches, a small arc runs round the ring; stepping off inside the bright part gives "Perfect!" and finishes that job at once. Doing nothing works as today.
6. **Streak that goes on.** The multiplier still stops at 10, but 15, 25, 40 and 60 in a row bring visible honours: golden wrench, sparkling boots, a gold frame on the sign, the crew applauds.

## C. Pastimes, no pressure at all
7. **Fishing off the quay.** Stand at the rod, wait for the bobber to dip, pull the stick the other way. 14 fish and odd things (a boot, a hubcap, a bottle with a gem), kept on a board in the lounge.
8. **Time trial.** Drive one lap of the town ring against your own ghost car. Medals; the best time hangs at the start.
9. **The garage cat.** Turns up one day; feed it and it follows you, sleeps on warm bonnets, once a day brings a coin. It can be named.

## Building it
| Part | Contents | Needs |
|---|---|---|
| G5a | the offer system, express job, mystery fault, streak honours | G1 |
| G5b | test drive, perfect turn, star customer | `wiring`, wash and paint states of the cars |
| G5c | fishing, time trial, garage cat | world lot and harbour spots, models from the asset agents |

Measure after each part with the review's bot idea: idle share of a player who takes every offer, income active against idle, and time to garage complete (must not get slower).

**For G5c (2026-12-25)**: all models are in `asset-remake` (CONTRACTS.md 4a, `docs/asset-remake/reports/play-props.md`). From that report: camper, surf van, bubble and hot rod have no place for the cat (`createCatSpot` returns null); a sleeping cat does not move with a car or lift, it has to jump down first (3.3 s); `ghost.giveWay(car.group)` every frame;
the game steers the cat round cars and people (example `steer()` in `src/models/lab/play-cat.js`); `petCat` with `{ height: CAT.back }`.
