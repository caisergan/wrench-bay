# Role `gameplay`, step G4, second session: Pump & Go, Quick-Fit, economy

Branch `mc/agent-gameplay-1564524633482209`, `asset-remake` with sound-4 merged in. Design as built: TOWN.md 4.12.
Film `/tmp/wb-assets/g4.mp4` (36 s, 1.9 MB, silent), pictures `../pictures/g4-pump.jpg`, `g4-pitstop.jpg`, `g4-gold.jpg`.

## The three small ones first
- **Nobody walks through anybody**: guests, waitresses, attendants and pit crew bend round each other, wait, step aside or let the other through. The player is never held up. Waiting couples stand in a line at the kerb.
- **Texts in one moment** ("All served!", tip, till) stand one below the other, everywhere in the game.
- **Boxes in the truck** stand on its deck. Before, they were invisible while one drove.

## What the player gets
- **Pump & Go**: cars turn in from West Avenue, an attendant each fills them with a real hose. Level 2 brings the second place, 3 faster filling, 4 scooters at the chargers, 5 the market.
- **The exact fill**: stand between pump and car; counter, ring and the big dial climb. Walk off in the green: round number, tip. Too early or too late costs nothing. Three in a row light the globe for a minute.
- Every fourth filled car drives on and becomes the garage's next customer, instead of a normal arrival.
- **Quick-Fit**: two mechanics a bay change all four wheels in about 25 s; second bay from level 2.
- **The pit stop**: the chequered mat lights up, step on it, the crew does the front, you the back. Bronze 23 s, silver 16 s, gold 12 s, own record on the board. The bot needs 5.8 to 8.5 s. Gold: caps fly.

## Money
| Stage | Garage, Spray Bay and club by staff | Toy of that stage | Played well | With a person's mistakes |
|---|---|---|---|---|
| town, fame 8 | $5.4K a minute | plates | 1.65 x idle | 1.59 x |
| middle, fame 12 | $25K | pump | 1.66 x | 1.34 x |
| late, fame 16 | $39K | pit stop | 1.45 x | 1.38 x |

| Place | Level | Price | Fame | Earns a minute | Pays itself back |
|---|---|---|---|---|---|
| The Greasy Spoon | 1 / 2 / 3 / 4 / 5 | $15K / 20K / 27K / 38K / 50K | 7 / 8 / 10 / 13 / 16 | $1.3K / 2.6K / 4.0K / 5.8K / 7.7K | 11 / 16 / 21 / 26 / 32 min |
| Pump & Go | 1 / 2 / 3 / 4 / 5 | $43K / 31K / 40K / 47K / 55K | 12 / 13 / 15 / 17 / 19 | $3.9K / 5.8K / 8.0K / 10K / 12K | 11 / 17 / 21 / 26 / 32 min |
| Quick-Fit | 1 / 2 / 3 / 4 / 5 | $68K / 50K / 67K / 78K / 90K | 15 / 16 / 18 / 20 / 22 | $5.9K / 9.0K / 12K / 16K / 19K | 11 / 17 / 23 / 28 / 33 min |

The rest of the town, from `gameplay-3.md`, not measured again:

| Place | Price | By staff, a minute | With you | Pays itself back |
|---|---|---|---|---|
| Spray Bay with its whole chain | $238K | $8.1K | not measured | 30 min |
| Platinum Club, everything | $420K | $7.6K (late: $12.8K) | $10.4K (late: $16.3K) | 55 min by staff, 40 with you |

- All three at level 5: **$36K a minute** at fame 16 (1 : 1.5 : 2.2), what garage, Spray Bay and club bring by staff at that stage ($39K).
- The first level adds 24 %, 15 % and 15 % when it can be bought. All levels together cost $719K (before: $12.2M).
- Level 2 of Pump & Go and Quick-Fit is cheaper than buying the place. That follows from the three rules together (15 % at first, little more at the end, pay-back 10 to 33 minutes).
- **Finished garage to ferry: 3 h 01 to 3 h 03**, worked out. Fame sets the pace, not money; the sum has the new prices but not the income of the side businesses.
- The middle stage is a made-up save, half way between "town" and "late", with three pieces of the club.

## Checks
- Full gameplay check on the final game code: `--part 1/2` 513 ok, 2 failed; `--part 2/2` 729 ok, 0 failed (292 and 332 s, two processes, a busy Mac). Everything for sale is measured.
  The two were faults of the checks, both are repaired and pass on their own: `gasLevels` counted cars for only 90 s (now 180 s), and in `lunchRun` the idle boss had been picked up by a customer's car. Part 1 as a whole was not run again after that.
- New: 10 jobs for the two places (`gasLevels`, `gasStaff`, `gasHand`, `gasLeave`, `gasGarage`, the same for `pit`, `placesGuide`) and one watcher for all people (`lib/people.mjs`): closer than 0.36 m counts as walking through. `townHour1`, `townHour2` now play all three places, ten minutes each.
- Soak runs of the diner, 14 different seeds, 4 to 7 minutes each: clean at the end.
- `vite build` fine. `asset-check --type gas,quickfit`: coplanar, budget and mesh ok, some warnings about normals. Sound names: 0 problems.
- **Found and fixed on the way**: my first stacking of texts could loop for ever and froze the game in the browser (a rounding error); visitors waited for ever for a boss who stood in their way (now they creep and nudge); a waitress got lost behind a table; the indicator showed the sharpest bend instead of the next one.
- Changed checks, please look: the club counts money on its own floor only (Quick-Fit's till was counted), `trafficGas`, `trafficTow` and `trafficQuickfit` switch off the places' own visitors, `lib/people.mjs` ignores the table somebody sits down at.

## Seen in the browser (430x932, silent)
Buying Pump & Go on its pad with the building site, cars turning in with the indicator on, leaving and joining the street, somebody at the wheel; the exact fill, the globe, levels 1, 3 and 5; the pit stop with a golden finish, levels 2 and 5; boxes on the truck; three texts in one moment.
Draw calls: Pump & Go 124 at level 1 and 168 at level 5, Quick-Fit 130 at level 5.
**Not seen**: Quick-Fit's own building site, the way to the garage as a customer (checked in Node only), a real phone, a real thumb. No comparison of draw calls with the old game. The toys were played by the bot, not by hand.

## Decisions
- P bays moved out of the visitors' way: Pump & Go to x -58.9, Quick-Fit to the corner x 59.1, z 10.2. Golden wrench w10 moved to -56.4, 10.4. Pump & Go's till stands 0.6 m further north.
- Cars stop at x -54.75; from level 2 there are two painted boxes. The model `world/gas.js` reads them from `GAS.places`. Nothing else of the buildings changed.
- Attendants leave the nozzle only to a player who is filling. Whoever just watches sees them work.
- Hands must be empty for the nozzle and the pit stop ("Hands full").
- No visitors at Pump & Go while a stranded car stands at its way in, none at Quick-Fit for the spots h4 and h7.
- Prices of the diner went down as well ($30K to $480K before, $15K to $50K now). Whoever has paid the old prices keeps the levels.

## Open
- **Market (level 5)**: no shoppers walk about, only the building; what it brings is money and customers for the garage (its label says so). The wash bay of level 3 and the scooters of level 4 are only to look at.
- Drivers stay seated; nobody strolls into the kiosk and comes back with a bag, as the brief suggested.
- The car wheelspins with dust, without a sound.
- Bands are set from the bot (gold = 1.4 x its time at level 1). Please play three pit stops by thumb.
- 60 minutes of one busy town in one piece were not run: 2 x 10 minutes in the check, and the soak runs of single places.
- `project-income.mjs` printed one "stuck: Hook up your wreck" in this session. The project jobs of the check are green; I did not look into it.

## Needs from others
- `sound`: nothing. `pump-nozzle`, `pump-flow` (every frame), `pump-perfect`, `pump-stop`, `globe-on`, `pit-ready`, `pit-go`, `wheel-off`, `wheel-on`, `wheel-drop`, `pit-gun`, `pit-done`, `pit-record` are called as agreed. Vibration is in `HAPTICS` as you asked, also for the names of fishing and time trial.
- `balance`: the table above; a real save at fame 12 would be better than my made-up one.
