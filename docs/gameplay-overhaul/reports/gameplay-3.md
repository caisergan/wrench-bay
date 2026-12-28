# Role `gameplay`, step G3: the Platinum Club opens

Two sessions. Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` with S3 (sounds) merged in. Design and API as built: TOWN.md 4.9, 4.16, 4.17, 6a.3.
Film `/tmp/wb-assets/g3.mp4` (45 s, 2.1 MB, silent), pictures `docs/gameplay-overhaul/pictures/g3-*.jpg`.

## What the player gets
- The club is for sale. A limo, supercar, classic or gold SUV rolls to the carpet, its owner walks in and sits down on a sofa.
- **Careful**: drive it gently onto a gold lift. **Fast**: 2 to 4 faults with gold cases before the sand runs out. **Spotless**: once round with the cloth on the
  turntable, dull to mirror, a sweep of light for one flowing round. **Goodbye**: a look, a bow and flashes or a nod, the money from hand to hand or on a tray.
- Three stars over the car are the only sign. No fail, no red, no countdown. Three stars pay double.
- Six pieces to buy, a manager, a guide for the first visit (five steps, each once), four hint lines, each once.

## This session
- **Each fault has its own movement** at the club too (wheel, oil, battery, engine, paint).
- **Guests sit** (found by `sound`; it was so: `owners.js` dropped `sit`). They get up before they walk; `club-room` has guests to count now.
- **Third star**: a thin ring of four quarters, one a side; open stars are smaller than earned ones.
- **Sand 30 s**, 45 s with the bar. The bot, which never hesitates, needs 9 to 12 s for two faults, 13 to 15 s for three and 14 to 19 s for four, depending on
  upgrades. I reckoned with twice that for a person: two or three are safe, four are tight. That factor is an estimate, nobody has played it by thumb.
- **Economy** rebuilt (table below), offline income, away: one quiet chip when the last side waits, no bell.
- **Pin at the mat**: a target that came up while the player already stood on it never let its pin go. Fixed for the whole game, with a check.
- **Bugs found by the hour check and fixed**: detailer and owners walked straight through the car on the turntable; the host's car met one backing off a lift; the
  next guest rolled into the car that was just being taken.

## Two questions of the lead
- **`guideTown`, "cash1 from 3.8,-5.7"**: the random start was the cash pile itself. Standing on the target now is a way of no length instead of "no way". A second
  random failure was a 60 cm slot between the parked truck and a wall where nobody fits: the check now keeps a person's width from parked cars too.
  Of eight other seeds two still fail with a different spot: the first half metre of a trail cuts a corner when one starts tight beside something. Not fixed (time limit).
- **"Script error" without a source**: not the game. The browser tool causes one for every snippet with several statements, also on a page without the game.

## Money (town stage, 15 minutes simulated, one run; a perfect bot, always three stars)
Garage and paint shop with the player idle: $5,471 a minute.

| Club with | Price | Staff alone, a minute | With you, a minute | Pays back: staff / you |
|---|---|---|---|---|
| nothing | $60K | 0 | $5.3K | - / 11 min |
| + bar | $20K | 0 | $5.2K | see effect |
| + master tech | $35K | 0 | $4.9K | see effect |
| + host | $45K | $3.2K | $4.9K | 14 min / - |
| + paparazzi wall | $70K | $5.5K | $10.4K | 31 / 13 min |
| + second lift | $90K | $7.0K | $10.4K | 59 min / - |
| + detailer | $100K | $7.6K | $10.4K | 172 min / - |

- Everything, $420K: about 55 minutes with staff alone, 40 with you. The Spray Bay with its whole chain ($238K) brings $8.1K a minute: 30 minutes.
- Being there brings $2.8K a minute more than staff alone; special jobs in the garage bring $2.8K too. So it is a choice of mood. The club alone is 1.37 x idle;
  all places together only 1.21 x, because the garage earns along. Late stage: staff $12.8K, you $16.3K, on top of $25.7K.
- Before the host is hired the club is worth more than special jobs ($5.3K against $2.8K), but it earns nothing without you.
- The bar, tech, second lift and detailer add no money for a perfect player who does everything. Their effects are measured one by one (all `ok`): sand 30 -> 45 s and
  two cars at once 1 -> 2 in time; faults repaired without you 0 -> 3; parked without you no -> yes, never bumped; guests in 5 minutes 6 -> 12; cars on
  lifts 1 -> 2; sides polished without you 0 -> 3 of 4.
- With you: 5.3 gems and 49 fame points a minute at the full club (staff alone 2.3 and 27). Gems per car are as planned (1, or 2); worth a look if gems get too easy.

**Changed numbers**: `mult` 5 -> 2.5, `starBonus` 20 % a star -> 20 / 40 / 100 %, new `shineBonus` 10 % a side, `patience` 60 -> 30, `techPace` 0.55 -> 0.42,
`paparazziMult` 0.6 -> 0.5, waits at the turntable, detailer faster. Chain order: the wall now comes before the second lift (first more guests, then room for
them); wall $120K -> $70K, lift $70K -> $90K, detailer $90K -> $100K.

## Checks
- Full gameplay check: `--part 1/2` 364 ok, `--part 2/2` 628 ok, 0 failed, 70 and 79 s with two processes, no job over 15 s. Everything for sale is measured.
  `clubWish` was added after that run: 4 ok, run on its own.
- New: 12 club jobs (six of them from the first session) and `clubHour1-3` (an hour of a busy club in 15 s: nobody stuck, no car in another, nobody in two places). Four more hours with other random
  numbers: clean.
- `vite build` fine. Sound names: 0 problems. Garage complete to ferry still 3 h 01 to 3 h 14 (worked out, without the club in the sum).
- `bootGame()` twice in one process used to run two worlds side by side and mixed up their money; now it is one world. The club checks got four times faster.

## Seen in the browser (430x932, silent)
Building site and opening, first visit with the guide (car, gold case, cloth), all six pads and pieces, a three-star limo, a bumped car, a seated guest, the full club
with two cars on lifts, one on the turntable and one waiting.
**Not seen**: the guide's work mat and tray steps, the away chip on screen, the manager at the tray (checked in Node only), a real phone, a real thumb.

## Decisions
- The third star is Spotless by hand, because it is the part that is fun by itself and takes five seconds.
- The guide leads only while the player is at the club: nobody is pulled over from the garage.
- A car backing off a lift waits up to 10 s while the player drives one, so nobody loses the star through somebody else.

## Open
- When the player stands right under the bubble it fades (as everywhere), also while polishing on the far side of the car.
- An old game tab on port 5217 (`save=g5b-town`) is open in Search. It is not mine, I left it. My server is stopped.

## Needs from others
- `sound`: nothing. Names used are the ones agreed.
- Lead or user: play three cars by thumb and say whether 30 s and `bumpSpeed` 1.5 feel right.
