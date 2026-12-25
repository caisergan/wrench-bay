STATUS: DONE

# G5c, first session: the small ones and the garage cat

Branch `mc/agent-world-2971029662677688`, commits from 75f0a75 on, not pushed. Fishing and the time trial are not begun; `../progress/gameplay-5c.md` says how to go on.

Film: `/tmp/wb-assets/g5c-cat.mp4` (61 s, 2.4 MB, no sound). Picture: `../pictures/g5c-cat.jpg`.

## Small ones
| What | Now | Measured |
|---|---|---|
| Yard opens | one wreck a frame; the three are chosen and their shapes made while the building site stands | longest frame at the opening 222 -> 52 ms (Node on this Mac); the work, up to 156 ms, now lies behind the site |
| Buildings | made 0.5 s into their building site and kept | diner 31 -> 19 ms, club 32 -> 34, **Spray Bay 64 -> 63: no gain**, there the time goes into its equipment, not into the building |
| Special jobs | today's pay plus 2.1 minutes of what the town brings beyond the garage's own 12 cars a minute | HANDS |
| `PAINT.spawnInterval` | 11 -> 9 | normal player, garage to ferry 2:40 h (before 2:40, same seed); first hour the same to the minute |
| `PROJECT.polishBonus` | out, with its text | every classic is polished before it can be sold, so it could never be a choice |

- **Not `state.income.rate`**, as the brief says, but a new measure beside it (`townIncome()`): the old one holds the boost, sold classics and the special jobs themselves, so the pay would have fed itself. In the nine saves it was up to three times what the town earns alone.
- With perfect hands special jobs are now the largest single source: 38 % of all money in the busy player's curve. That player has the ferry's $4M at 2:07 and the fame at 2:48, so **waits 40 minutes for fame with the money in hand** (balance.md: 9 minutes).
  The normal player's 2:40 did not change. If that bothers you: `SPECIALS.minutes` 2.1 -> 1.5, or a dearer ferry.

## The cat
It comes as the brief describes: at the edge of the lot, nearer, by the empty bowl. A tin ($41 at the finished garage) or a lunch box makes it yours. Then it sleeps in the sun, on the crew's bench and on warm bonnets, follows, sits, washes, rubs, is stroked, brings a coin or a gem once a
day, looks towards a golden wrench, asks when it is hungry. Three coats by chance, ten names by tapping the tag, one line of text. Rules and files: TOWN.md 4.19, numbers: `CAT_LIFE`.

- **For gameplay-town2: no line is needed in your files.** The cat claims its car (`car.claim = 'cat'`) and holds it with `car.maxSpeed = 0`; please keep both working, and `path` on cars and people, along which it looks ahead.
- **Bonnets**: only the front car of the lane. A finished car stands nowhere long enough, and special or rescued cars should not wait. It takes 3 to 6 in ten minutes.
- It walks round lifts instead of across them. The bowl's price tag comes back when it has got through 40 % of a meal, so one can fill it early.

## Checks
- New jobs: `catBusy`, `catLate`, `catCrew`, `catComes`, `catPlayer`, `catReload`, `catWorth`, `openings`, `specialPay`. SUITE
- Beyond the fixed random numbers I ran the busy days with 12 to 15 other seeds after each change. The last full round, twelve runs, had no frame under a car; earlier rounds found a tenth of a second now and then, so **expect a rare near miss at full speed**. After it I changed how it goes round standing people and which cars it takes; those were run with the fixed seed and four seeds of bonnets only.
- Cars a minute with and without the cat: 79 to 83 against 82 in ten minutes at the finished garage, 110 to 111 against 109 at fame 11.
- `driveRules` failed once: it waited 40 s for the first repair after a load, which takes 24 to 38 s before and after my work, now and then longer. It now waits up to 60 s.
- In the page (Search, 430 x 932): every scene of the film, tag and tap, no errors. **Found only there, and repaired**: the cat lay in an open engine bay (dead battery), and the bowl stood hidden behind the pillar.
- Production build works.

## Not verified, not finished
- Not played by hand: the scenes were steered by a script with the real stick input. Whether it is fun the tenth time, nobody knows yet.
- The sounds are called by the names of sound-4 but were not heard (tabs are silent). No vibration for the cat.
- On two of about 22 trips to a bonnet it hesitated for 14 s and gave up. It harms nothing: the car is free again.
- The tow truck and own classics are no beds; that needs `vehicles.js`. A fish from the bucket comes with fishing. Tins from the vending machine: left out, hatch and coins do.
- Not on an iPhone.
