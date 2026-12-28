# G1: everything for sale and its measured effect

Made by `node tools/gameplay-check/run.mjs --table` on 2026-12-24: 465 checks ok, 0 failed. Before -> after buying the entry, in the running game.

| For sale | Promise | Measured | |
|---|---|---|---|
| BOOSTS.income | 2x income | the same car pays $127 -> $254 | ok |
| BOOSTS.speed | you move faster | 7.1 m/s -> 10.66 m/s | ok |
| MANAGERS.garage | cash to one safe | in the safe after 2 min $0 -> $16874 of $18231 | ok |
| MANAGERS.paint | cash to one safe, full income while away | in the safe after 2 min $0 -> $25104 of $29581; offline income of the town $2884 -> $3445 a minute | ok |
| PAINT_UNLOCKS.irlamps | paint cures twice as fast | curing 6 s -> 3.3 s | ok |
| PAINT_UNLOCKS.paint_bay1 | one more booth | booths 1 -> 2 | ok |
| PAINT_UNLOCKS.paint_black | customers ask for black | share of customers 0 -> 0.17 | ok |
| PAINT_UNLOCKS.paint_gold | customers ask for gold | share of customers 0 -> 0.13 | ok |
| PAINT_UNLOCKS.paint_lime | customers ask for lime | share of customers 0 -> 0.27 | ok |
| PAINT_UNLOCKS.paint_purple | customers ask for purple | share of customers 0 -> 0.1 | ok |
| PAINT_UNLOCKS.paint_teal | customers ask for teal | share of customers 0 -> 0.17 | ok |
| PAINT_UNLOCKS.painter0 | one more painter | painters 0 -> 1 | ok |
| PAINT_UNLOCKS.painter1 | one more painter | painters 1 -> 2 | ok |
| PAINT_UNLOCKS.preptech | parks the cars for you | cars painted in 2.5 min without the player 0 -> 11 | ok |
| PAINT_UNLOCKS.stripes | two-tone jobs | share of customers with a second colour 0 -> 0.32 | ok |
| PRO_UPGRADES.crew | +10 % staff work and walking per level | mechanic walks 3.1 -> 4.96 m/s, works 1.52 -> 2.43, valet 3.4 -> 5.44 m/s, painter works 1.52 -> 2.43 at level 6 | ok |
| PRO_UPGRADES.renown | +15 % fame per level | 100 fame counts 100 -> 175 at level 5 | ok |
| PRO_UPGRADES.stock | +1 part per shelf and paint tank per level | a full shelf holds 4 -> 10 parts, a tank 4 -> 10 at level 6 | ok |
| PRO_UPGRADES.tips | +3 % on every payout per level | the same car pays $120 -> $142 at level 6 | ok |
| PRO_UPGRADES.truck | +6 % truck speed per level (you at the wheel) | top speed 10 -> 13 m/s at level 5 | ok |
| PROPERTIES.ferry.1 | everything pays 3x in the next town | a tyre job pays $10 -> $30 (without fame, upgrades and collection) | ok |
| PROPERTIES.lounge.1 | wait 35 % longer, happy customers tip 8 % | patience 82.5 s -> 111.4 s; $1493 on the tray from $19591 of bills (7.6 %) | ok |
| PROPERTIES.lounge.2 | wait 70 % longer, happy customers tip 15 % | patience 82.5 s -> 140.3 s; $2596 on the tray from $17684 of bills (14.7 %) | ok |
| PROPERTIES.paint.1 | a paint shop with its own customers | customers in 40 s: 0 -> 3 | ok |
| PROPERTIES.tow.1 | a truck and rescue calls | calls in 20 s 0 -> 1, truck 8.6 m/s | ok |
| PROPERTIES.tow.2 | faster, better paid rescues | truck 8.6 -> 10 m/s; pay x2.5 -> x3.75, calls after 50-90 s -> x0.75 | ok |
| PROPERTIES.tow.3 | calls get answered for you | rescues without the player 0 -> 1, the car paid x5.63 (with the fast bonus) | ok |
| PROPERTIES.wash.1 | cars leaving the garage pay for a wash | 16 of 24 cars washed in 3 min, $1293 on the pile | ok |
| PROPERTIES.wash.2 | pays double, clean cars wash too | 20 of 23 cars washed in 3 min, $3308 on the pile; fee $52 -> $116 | ok |
| PROPERTIES.wash.3 | more money, more fame | 20 of 24 cars washed in 3 min, $6174 on the pile; fee $116 -> $231, fame from 0 -> 20 washes | ok |
| UNLOCKS.billboard | more customers, more VIPs | a car every 3.5 s -> 2.45 s, VIP share 5.33 % -> 9.95 % | ok |
| UNLOCKS.coffee | customers wait longer | patience 55 s -> 82.5 s | ok |
| UNLOCKS.lift1 | one more lift | lifts 1 -> 2 | ok |
| UNLOCKS.lift2 | one more lift | lifts 2 -> 3 | ok |
| UNLOCKS.lift3 | one more lift | lifts 3 -> 4 | ok |
| UNLOCKS.mechanic0 | one more mechanic | mechanics 0 -> 1 | ok |
| UNLOCKS.mechanic1 | one more mechanic | mechanics 1 -> 2 | ok |
| UNLOCKS.mechanic2 | one more mechanic | mechanics 2 -> 3 | ok |
| UNLOCKS.station_battery | cars with battery jobs | share of cars with such a job 0 -> 0.45 | ok |
| UNLOCKS.station_engine | cars with engine jobs | share of cars with such a job 0 -> 0.47 | ok |
| UNLOCKS.station_oil | cars with oil jobs | share of cars with such a job 0 -> 0.69 | ok |
| UNLOCKS.station_paint | cars with paint jobs | share of cars with such a job 0 -> 0.39 | ok |
| UNLOCKS.valet | parks the cars for you | cars repaired in 2 min without the player 0 -> 7 | ok |
| UPGRADES.capacity | +1 part in hand per level | 3 -> 11 parts at level 8 | ok |
| UPGRADES.price | +20 % price per level | the same car pays $58 -> $150 at level 8 | ok |
| UPGRADES.repair | you and the crew repair faster | you + a mechanic 1.96 -> 4.31 work a second at level 8 | ok |
| UPGRADES.speed | you walk faster | 4.8 m/s -> 7.87 m/s at level 8 | ok |
| UPGRADES.supply | shelves refill faster | an engine part every 4 s -> 1.5 s at level 8 | ok |
