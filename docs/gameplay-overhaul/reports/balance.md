# Role `balance`: the money of the whole game

Branch `mc/agent-world-2971029662677688`, not pushed. Everything was measured in Node with the real game; nobody has played it by hand.

**In short**: before, everything was bought two hours after the start of the game and the normal player then waited 38 minutes for fame, with $3.6M in hand. Now there is
something to buy until 10 to 14 minutes before the ferry, and the money for the ferry arrives within ten minutes of the fame (idle player: 11 to 19). From fame 8 on one's own hands were worth 0 to 25 %; now
most toys are worth 30 to 60 %. Two toys stay too weak, special jobs in the garage and (late) the club. For the special jobs no number in the config can mend that, only the code (point 3 below).

Pictures: `../pictures/balance-before.svg`, `../pictures/balance-after.svg`.

## The curve (seed 1, hours:minutes)
| | busy before | after | normal before | after | idle before | after |
|---|---|---|---|---|---|---|
| Town opens | 0:10 | 0:10 | 0:19 | 0:19 | 0:17 | 0:17 |
| Garage complete | 0:26 | 0:24 | 0:30 | 0:31 | 0:52 | 0:49 |
| Spray Bay | 0:23 | 0:27 | 0:33 | 0:37 | 0:50 | 0:55 |
| Platinum Club | 0:57 | 1:01 | 1:07 | 1:15 | 1:37 | 1:47 |
| Pump & Go | 1:20 | 1:34 | 1:31 | 1:48 | 2:10 | 2:28 |
| All places owned | 1:37 | 2:00 | 1:52 | 2:14 | 2:34 | 2:57 |
| Money for the ferry | 1:54 | 2:43 | 2:15 | 3:14 | 3:13 | 4:14 |
| Fame for the ferry | 2:19 | 2:52 | 2:30 | 3:22 | 3:14 | 3:55 |
| **Garage complete to ferry** | 1:52 | **2:28** | 1:59 | **2:51** | 2:21 | **3:24** |

Three seeds, normal player, garage to ferry: 2:51, 2:34, 2:46; seed 1 once more after the last small change: 2:40, so +-10 minutes are luck. Seed 2 played in full, without jumps: 2:39 (busy 2:32, idle 3:18). So the jumps are good to about 4 %.

**Who plays**: busy = the bots, perfect hands, always at something. Normal = the same with 1.5 x slower legs, longer thinking, mistakes at the toys, a pause of 12 s for every minute of play; idle and walking together are well over half
of the time. Idle = works until the valet and a mechanic are there, then only buys. All three buy in the same way: roughly the cheapest first, a new place sooner. Nobody opens the gem shop, claims missions or brings the
crew lunch. Busy takes the free 2x boost whenever it is ready, normal less often, idle never. **Walking to cash and pads is a fixed cost in seconds**, and rescues are driven by a formula, not by the stick.

## The rules
| Rule | Before | Now |
|---|---|---|
| 1. A purchase in reach (4 / 8 / 12 min) | 1.8 / 1.8 / 9.4, but 38 min with nearly nothing for sale | normal player, worst of three seeds: 2.2 / 2.7 / **12.7** (played in full 12.8): the wait for fame 20 and the last level of Quick-Fit. From there to the ferry itself 11 to 14 min |
| 2. Two or three to choose from | yes until 1:52, then one thing at a time | yes until ~2:25; **after that one or two things per fame level**, beside saving for the ferry |
| 2. Order matters | yes | yes: garage first completes it at 0:19, cheapest first at 0:31, town first not within 75 min. Earned after an hour: $642K, $323K, $117K |
| 3. Hands 1.3 to 1.7 | see below | **met by the best toys of every stage, not by the garage from fame 8 on, nor by the club from fame 13 on** |
| 4. Pay-back 10 to 40 min or something to see | 9 to 66 | see the table |
| 5. Garage to ferry 2.5 to 3.5 h | 1:59 | 2:34 to 2:51 (full run 2:39). The last hour has fewer purchases than the one before (14 against 36), each much bigger |
| 6. Gems | 36 every 20 min, 5 a minute at the club by hand | 8 to 14 every 20 min, 3 a minute at the club by hand, missions on top. The cheapest pack costs 10 |
| 7. Coming back after 1 / 8 / 24 h | 7 to 10 / 15 to 18 / the same as 8 | 8 to 11 / 13 to 19 / the same as 8 minutes of play: $46K / $92K / $92K at "garage complete", $917K / $1.4M / $1.4M at fame 19. Unchanged |
| 8. First 20 minutes | | no number touched that counts there |

## Hands: income of the town with the toy, against the player idle (busy, no boost)
| Fame | Garage and special jobs | with rescues | Club | Plates | Pump | Pit stop | Project cars |
|---|---|---|---|---|---|---|---|
| 4 (garage complete) | 1.64 | 1.75 | | | | | |
| 7 | 1.28 | 1.57 | | | | | 1.64 |
| 9 | 1.07 | 1.12 | 1.51 | 1.32 | | | 1.25 |
| 11 | 1.13 | 1.21 | 1.46 | 1.46 | | | 1.63 |
| 13 | 1.05 | | 1.13 | 1.52 | 1.59 | | 1.47 |
| 15 | 1.02 | | 1.18 | 1.43 | 1.59 | | 1.53 |
| 17 | 1.07 | | 1.13 | 1.33 | 1.47 | 1.46 | 1.45 |
| 19 | 1.02 | | 1.17 | 1.28 | 1.41 | 1.31 | 1.41 |

Before, at fame 11 to 19: garage 1.01 to 1.06, club 1.03 to 1.10, plates 1.19 to 1.24, pump 1.26, pit stop 1.12; project cars 2.6 as soon as the showroom was there. One run of five minutes each: +-0.05.
The club brings a third more fame than any other toy, and fame is what the ferry waits for.

## The whole town after the change (staff alone; each three seeds of 8 minutes; small pieces +-30 %)
| Place | Piece | Price | Brings a minute | Pays itself back | By hand |
|---|---|---|---|---|---|
| Tow Truck | 1 / 2 / 3 | $1.5K / $15K / $60K | 0 / 0 / $1.8K | - / - / 33 min | rescues, +$3K at fame 4 |
| Car Wash | 1 / 2 / 3 | $3.5K / $15K / $60K | $0.3K / $1.2K / $1.8K | 13 / 13 / 33 min | |
| Harbor Lounge | 1 / 2 | $6K / $25K | $0.2K / $0.4K | 31 / 57 min (one sees it: espresso bar, aquarium) | |
| Spray Bay | place to prep tech | $78K | $6.2K | 12 min | |
| | lamps, second painter | $25K | $0.4K | 61 min (glow, one more person) | |
| | gold, purple, stripes | $149K | $4.0K | 37 min | |
| Platinum Club | place, bar, tech, host | $160K | $5.4K | 29 min | +$10K before the host |
| | paparazzi wall / second lift | $60K / $70K | $2.3K / $2.0K | 26 / 35 min | |
| | detailer | $60K | $1.0K | 58 min (one sees her polish) | |
| Salvage yard, Bay Classics | | $18K, $80K | 0 | 2 to 5 cars | $25K to 39K from fame 11 on |
| The Greasy Spoon | 1 / 2 / 3 / 4 / 5 | $20K / 35K / 55K / 80K / 110K | $1.3K / 1.2K / 1.7K / 2.0K / 2.8K more | 15 / 28 / 33 / 39 / 40 min | $6K to 26K |
| Pump & Go | 1 / 2 / 3 / 4 / 5 | $60K / 70K / 95K / 130K / 165K | $3.9K / 1.8K / 2.4K / 3.0K / 3.5K more | 15 / 39 / 39 / 43 / 48 min | $30K to 39K |
| Quick-Fit | 1 / 2 / 3 / 4 / 5 | $100K / 120K / 160K / 210K / 270K | $5.9K / 3.1K / 3.9K / 4.6K / 5.4K more | 17 / 39 / 41 / 45 / 50 min | $29K to 36K |

The club as a whole now pays back in 33 minutes instead of about 55, the Spray Bay in 24. All levels of the three side businesses cost $1.68M instead of $719K, and no level costs less than the one before.
What is above 40 minutes shows: chargers with scooters, the harbor market, tyre tower, glass roof, crew floor.

## Every changed number (`src/config.town.js` only)
| What | Before | Now | Why |
|---|---|---|---|
| Ferry | $2M, fame 20 | $4M, fame 21 | the money was there long before the fame; every fame level from 12 to 20 now has something to buy, the ferry comes after the last one |
| `FAME.xp` vip, respray | 10, 4 | 8, 3 | cars the staff finish made most of the fame; what one does by hand (`vipPerfect`, rescue, restore) keeps its fame |
| Greasy Spoon: prices | 15 / 20 / 27 / 38 / 50K | 20 / 35 / 55 / 80 / 110K | 11 minutes of pay-back, bought in passing |
| ... fame | 7 / 8 / 10 / 13 / 16 | 7 / 8 / 10 / 12 / 18 | the roof terrace fills the last hour |
| ... income (base) | 1100 2100 3100 4150 5200 | 1100 2100 3400 4900 6700 | upper levels worth their higher price |
| Pump & Go: prices | 43 / 31 / 40 / 47 / 55K | 60 / 70 / 95 / 130 / 165K | level 2 cost less than the place |
| ... fame | 12 / 13 / 15 / 17 / 19 | 12 / 13 / 14 / 17 / 19 | spread over the levels |
| ... income | 2900 4200 5500 6700 7800 | 2900 4200 5900 7900 10100 | as above |
| Quick-Fit: prices | 68 / 50 / 67 / 78 / 90K | 100 / 120 / 160 / 210 / 270K | as Pump & Go |
| ... fame | 15 / 16 / 18 / 20 / 22 | 15 / 16 / 17 / 18 / 20 | level 5 came after the ferry |
| ... income | 4100 6100 8000 9750 11400 | 4100 6200 8800 11800 15200 | as above |
| Spray Bay | $12K | $18K | paid back in 9 minutes |
| lime, painter, teal, booth 2, black, prep tech | 1.5 / 4 / 5 / 8 / 7 / 12K | 2.5 / 7 / 8 / 13 / 11 / 18K | the same; this slows the middle of the game a little |
| lamps, second painter | 16K, 24K | 10K, 15K | they bring almost nothing |
| Car wash 2, 3 | 9K, 30K | 15K, 60K | 9 and 14 minutes |
| Club: wall, lift, detailer | 70 / 90 / 100K | 60 / 70 / 60K | 46, 44 and 66 minutes |
| `VIP.mult`, `starBonus` | 2.5; 0, 20, 40, 100 % | 2.2; 0, 35, 60, 220 % | staff bring the same as before, three stars by hand 40 % more |
| `VIP.gems`, `gemsPerfect` | 1, 2 | 0, 1 | a gem is for three stars |
| Tips: dish; round number; pit stop | 0.5; 1.7 / 2.2; 9 / 7.5 / 6 / 4 | 1; 3 / 3.8; 21 / 17 / 14 / 8 cars | the toys were worth 12 to 26 % late in the game |
| `showroomMult`, `minSale` | 1.6, 1.15 | 1.3, 1.05 | the Gran Corsa gave $210K for three minutes, 2.6 x the whole town |
| Classics' values: van, rod, finback, GT | 62 / 85 / 145 / 215K | 52 / 75 / 110 / 185K | the same |
| Pro Gear: `base` | 4 / 6 / 5 / 8 / 7K | 6 / 9 / 7.5 / 12 / 10.5K | all of it was gone before Quick-Fit came |
| Pro Gear: `growth` | 2.0, tips 2.1, renown 2.2 | 2.15, 2.25, 2.35 | the last levels are something to save for |

- That is more than "few numbers". Fewer did not do it: a higher ferry price alone left the last 50 minutes empty.
- **Old saves** keep every level and place. Three things pay such a player less: a classic they are restoring sells for less, a club car without three stars gives no gem, and paint and club cars give less fame. Who is at fame 20 with
  $2M for the ferry has to go on.
- **Missions and achievements**: none names an amount that these prices touch ("Earn" follows the measured income, tills $1,000 stay easy).

## Checks
- `gameplay-check` with the numbers: part 1/2 511 ok, 3 failed; part 2/2 729 ok, 0 failed (194 and 290 s). The three failures were two checks with the showroom's old factor 1.6 written into them. They now read the config
  (`checks/projects.mjs`) and pass. Afterwards I only put the dispatcher's price back to $60K and changed comments: `goals`, `dispatcher` pass, part 1 as a whole was not run again.
- The books of the played games are right to the dollar: what the game paid out is what the sources add up to.
- `gameplay-check/income.mjs`, `club-income.mjs`, `place-income.mjs`, `project-income.mjs` and `pace.mjs` are unchanged; `tools/balance` replaces what they were used for.

## What only people can tell
- Whether 0:19 to the town and 0:31 to the complete garage is what a real first-timer needs. The normal player is my estimate, not a measured person.
- Whether the last 50 minutes, saving up for the ferry with one or two purchases every ten minutes, feel like a goal or like waiting.
- Whether $400K for one more level of Pro Gear feels right: at the top it never pays itself back.
- Pump and pit stop at their new pay by thumb: the bots hit nearly everything.

## What the lead should decide or hand on
1. **Bug: the street gets stuck for good.** The hired tow driver going west on Harbor Street and the cars coming out of Pump & Go stop in front of each other; soon ten cars stand there and no visitor comes any more. Seen with calls at h2 and h5.
   `node tools/balance/jam.mjs save=tools/balance/saves/fame17.json min=6`: stuck for 3.6 of 6 minutes, until the end. It needs the player at Pump & Go and the dispatcher; at the garage and at Quick-Fit it did not happen.
2. **"+0" gems**: `src/game/club-table.js:165` shows the gems of every club car. With `VIP.gems` 0 it must only do so `if (gems)`. Until then a "+0" floats up after a car without three stars.
3. **Special jobs need a new yardstick** (`rewardFor`, `src/game/specials.js:42`). They pay in average garage cars, while the town grows from 9 to 45 such cars a minute, so at fame 19 they add 2 %. The comment there says "worth about a minute of the
   whole garage". I tried a minute of the whole town: 1.12 to 1.19. For 1.3 it takes two to two and a half minutes of `state.income.rate` a job. The same idea would let all other tips grow by themselves.
4. **Lamps and second painter**: the Spray Bay has too few customers for them. `PAINT.spawnInterval` 11 -> 9 would help, but it raises income and fame of the whole game, so I left it.
5. `PROJECT.polishBonus` is read nowhere.

## New tools (`tools/balance`, a minute each)
`curve.mjs` the curve for three players, `order` compares orders of buying, `full` plays every second; `hands.mjs` what each toy is worth; `places.mjs` what each place brings; `away.mjs` coming back; `jam.mjs` the stuck street;
`saves/` nine real saves of the normal player from "garage complete" to fame 19. `SET='FAME.xp.vip:10' node tools/balance/curve.mjs` tries a number without touching the config.
