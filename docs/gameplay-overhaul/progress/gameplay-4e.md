# Progress: G4e shoppers, cat on the bonnet, truck and cars (`gameplay-shop`)

## Done
1. **`catPlayer`** (2fd73cb): the cat's bed by the west wall is 17.5 m from the car, it gave up at 16 (`CAT_LIFE.bonnet.far` = 19 now). The check let a special job into its scene; it now tries all three beds with all three cars.
2. **Shoppers and drivers** (1b1a8e2 to d664518): `src/game/gas-shop.js`, `GAS.shop`, `gasShop` / `createFruit` / the hatch in `models/world/gas.js`, `checks/shop.mjs`, `browser/page-shop.mjs`. Design as built: TOWN.md 4.12.
   `asset-remake` (452e2e3) is merged in afterwards (4b4cfe7).

## Next: 3. The truck in a car
Nothing begun; on this merged state `passStops` is green with SEED 0 to 5 (other random numbers or the new street code), so take the scene from `asset-remake` 452e2e3 or measure with the busy laps first. `asset-remake` has moved on since (ferry): merge it again. Brief: `../briefs/gameplay-4e.md`, step 3. **The lead's first scene**: `SEED=2 node tools/gameplay-check/run.mjs passStops`: the truck comes at 2.7 m/s, cuts off the bus at (-1.5, 14.5) and is 0.86 m in it (t 25), also before today's
changes. `passStops` has to be green with SEED 0 to 5 at the end. Then the 12 busy laps and 20 minutes of ordinary towing (how measured: `../reports/gameplay-5c-3.md`).
Read first: `room.js` (`stepBody`, `WayOut`), `vehicles.js` (the truck's step and `keepLane`), `towing.js`, `lib/steer.mjs`, `checks/pass.mjs`, `checks/trial.mjs`. `gas*.js` and `cat*.js` can be skipped.

## Traps
- A person who walks does not know cars: `Passer.cost` only sees people and solids. `Driver.cost` in gas-shop.js adds cars and hoses; the strollers get a `cost` of their own while they shop (and lose it afterwards).
- Whoever may not go somewhere must be let out if they already stand there (`among` counts only from outside), or they stand still for good.
- Two who wait for each other: a car that stands because of a person is not "coming" (`v.out`).
- `Stroller.follow` and `goTo` put down whatever is in the hand: act 'bag' again afterwards. A stroller nobody sees only slides along and never turns (`faces`).
- The page's tab can die after a merge (every script answers "can't be returned"): close it and open a new one.
- Many short films cost a lot of context when the sheets are looked at: 0.42 pictures a second and 130 px are enough.
