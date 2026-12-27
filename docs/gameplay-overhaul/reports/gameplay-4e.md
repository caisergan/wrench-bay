STATUS: MERGE POINT

# G4e, parts 1 and 2: the cat on the bonnet, the market at Pump & Go

Branch `mc/agent-world-2971029662677688`, not pushed; `asset-remake` 452e2e3 is merged in. Part 3 (the truck in a car) is not begun. Film `/tmp/wb-assets/g4e.mp4` (51 s, 3.1 MB, silent, copy in `wb-assets-keep/wb-assets/`), picture `../pictures/g4e-shop.jpg`. Design as built: TOWN.md 4.12.

## 1. `catPlayer`
Both were wrong. **The cat**: it goes only to a bonnet at most 16 m away, and its bed by the west wall is 17.5 m from the car, so from there it never came. Now 19 m. **The check**: a special job could come into its scene, and which bed the cat lay in was luck. Now all three beds with all three cars, no special jobs.
Green with SEED 0 to 10 (36 checks each). With the old 16 m it fails for that bed every time. `catWorth`: as many cars repaired as without a cat (SEED 0, 1, 2).

## 2. Shoppers and drivers
- **Driver** (every level, about half of them): gets out while an attendant fills the car, goes round its tail to the hatch, pays, takes the bag, back, in, then the car goes. Not when the boss fills by hand or stands at the car.
- **Shopper** (level 5): somebody off the pavement looks at the fruit, takes one, puts it on the hatch, pays, walks home with a bag.
- New: a shelf at the kiosk's window; the crates are solid now (one could walk through them).
- **A filled car on its whole way** was looked at in the browser: street, pump, hatch, out, the garage's lane. It keeps its driver there (before, a stranger got out).
- **Money**: nothing on top. A buyer pays in what the till has earned anyway; after four minutes the till holds the same with and without them (`shopMoney`).

**Found on the way and repaired in `gas.js`**
- The second pump mostly did nothing: behind a long car the next one stopped half a metre short of its mark, did not count as there and stood unserved until the first had gone. Level 5, staff alone, eight minutes: 34 to 35 cars before, 40 to 46 now. Filling by hand stayed the same (70 to 72 round numbers with one player script).
- Attendants took each other's cars; with the boss standing in the gap between car and pumps one could stand still for good. Now each minds their own pump and goes round the other way.

**Measured** (eight minutes a run, levels 1, 3 and 5): about 15 trips of drivers a run, 12 to 21 s each; a full car waits 0 to 9 s for its driver, mostly 2 to 4. Nobody in a car, pump or hose, nobody left behind when the boss leaves, the game is closed or a new level is bought in any step.

## Checks
- New: `shopFirst`, `shopSecond`, `shopMarket`, `shopBot`, `shopWalk`, `shopMoney`, `shopInTheWay`, `shopLeave1` to `4`: green, most on several sets of random numbers.
- Green on the merged state: all cat, gas and `places` jobs named in the brief's area, `trafficGas`, `trafficQuickfit`, `trafficTow`, `streets1`, `streets2`, `streetsKerb`, `streetsGarage`, `folk1`, `folk2`, `townHour1`, `townHour2`, `passRate`, `findsPlaces`, `findsPlaces2`, `findsHour3`, `garage`, `openings`, `upgrades`, `saves`, `paintAndFerry`. Most of these ran before the last three commits, which touch only `gas.js`, `gas-shop.js` and the check. Production build works.
- **`stops` is red with the standard numbers**: bus and rubbish truck on Main Street, 0.25 m in each other. With the old `gas.js` in its place it is green: the station now sends other cars at other times, so other moments come up on Main Street. SEED 1 is green, SEED 2 red (taxi and van). `asset-remake` (452e2e3) without my changes: 0, 1 and 3 green, 2 red as well. So the weakness is the street's (`traffic.js`); I did not touch it, but the suite will show it until it is repaired there.
- `passStops` is green here with SEED 0 to 5, SEED 2 too. That may be the new street code or other random numbers: the truck in a car is not repaired by it.
- The whole suite was not run.

## To know
- `shopWalk`: a boss who runs into people for eight minutes has somebody against the wall for a moment now and then; the check allows three such moments of 0.2 s.
- A car that turns into the station can push a stroller off the pavement so that they brush its tail (`pedestrians.js`, as before). The check leaves those out.
- The hatch lies partly under the canopy's edge in the game's picture: one sees people, bag and fruit, but little of the shelf.
- Outside my files: the hatch, `gasShop`, `createFruit` and the crates' solid in `models/world/gas.js`, their export in `models/index.js` and `buildings-main.js`. None in the town agents' files.
- The wash bay was not built. No person has played it. Port 5214 and 5314 did not run when I came; I started and stopped my own.
