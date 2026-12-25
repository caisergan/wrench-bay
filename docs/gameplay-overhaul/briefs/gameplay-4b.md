# Role `gameplay`, step G4b: town life

Port 5217. Read `docs/asset-remake/briefs/common.md`, TOWN.md 4.10, 4.12, 4.15, the head of `src/game/traffic.js` (visitors' cars run on it already), `docs/gameplay-overhaul/reports/gameplay-4b.md` and `gameplay-4.md`, `docs/asset-remake/reports/vehicles.md` (traffic models, bus, ferry), `world-streets.md`, then `TRAFFIC`, `TRAFFIC_TYPES`, `PEDESTRIANS`, `TOWN.roads` in the configs.

**Why**: the streets are beautiful and empty. The models for taxi, bus, ice-cream van, scooter, police, rubbish truck, ferry and gulls exist and nobody calls them. After this step the town breathes, and **it never gets in the player's way**.

**You own**: `src/game/*` (without `soundscape.js` while a sound role runs), `src/core/*`, `src/config*.js`, TOWN.md, CONTRACTS.md, `tools/gameplay-check/*`.

## Small ones from the lead's look at G4 (first)
- **Oil drops**: a leaking car leaves an even string of 25 and more black dots across the whole street; it looks like beads and dirt. Fewer (one every 1.5 to 2.5 m, uneven, smaller), and each fades after 8 to 10 s on the street. The puddle where such a car stands stays. (`src/models/leak.js`, the caller in `src/game`.)
- **While a toy runs** (exact fill, pit stop, perfect turn, serving, polishing) the guide's trail and pin step back, whatever they point at; the chips and edge pointers stay. They come back 2 s after it is over.
- **A filled car becomes the garage's customer**: watch it once in the browser on its whole way.
- Pump & Go at level 5: two or three shoppers at the fruit stand, and now and then a driver who strolls to the kiosk and comes back with a bag. The wash bay of level 3 takes a visitor's car now and then (there is a brush, let it turn).
- `project-income.mjs` printed one "stuck: Hook up your wreck": find out whether a player can get stuck there.

## What
1. **Street traffic** on the rails of `traffic.js`: `TRAFFIC_TYPES` by weight, at most `TRAFFIC.max` (`maxBeforeMain` while Main Street is closed). Lanes, one-way arrows, stop lines and zebras as painted. They keep distance, brake for the player on foot and at a wheel, for people on zebras, for customers and tow trucks turning, and let the player out of a driveway. Somebody sits in each.
   Real-world logic: indicators before a turn, brake lights, nobody stops in the middle of a crossing, no queue that blocks a customer's way into the garage. **A traffic car never costs the player anything**: no patience, no star, no gate of a test drive; before a time trial, a test drive or a rescue the street thins out early enough.
2. **Characters, not only cars**: the bus stops at its two stops (doors, two people get out, one gets in); the ice-cream van parks at the park for a minute and three people queue; the scooter filters past a standing car only where there is room; the rubbish truck stops at a skip; the taxi brings a customer's friend to the lounge now and then; a police car is only a police car (the express job keeps its own).
3. **People on the pavement** (`PEDESTRIANS`): stroll from door to door, look into the showroom, sit on benches, wait at the bus stop, cross on zebras. They give way to the player and to each other (the pattern of the diner). A few wave when you finish a rescue or drive by in a restored classic; that is the only thing they ever want from you.
4. **Gulls** on quay rail and roofs: take off when you come close or honk, land again later; one follows the ferry.
5. **Ferry**: at its pier in turns of about four minutes: comes in, barrier up, two cars and some people off, others on, horn, out again. Before the player owns the ticket it is a promise: a person with a suitcase waves from the rail.
6. **Golden wrenches** (`TOWN.wrenches`): look whether finding them works as TOWN.md 4.10 says; if not, build it (16, toast "Golden wrench 3/16", gems and fame, the golden cap at the end).

## Its own rules
- **Cheap**: only within `activeRadius` or in the picture; nothing allocated per frame; one shared mesh per type where the models allow it. The draw calls of the six town views stay under the old game's plus 15 % (numbers in `world-main.md`), a frame on this Mac at most 1 ms more. Measure before and after, A/B in one page.
- Nothing pops up or vanishes inside the picture. The first car is on the road when the town opens, so the opening shows it.
- Calm: at most two things a minute that ask for a look. No bubbles, no HUD.
- Sounds: names in `docs/sound-overhaul/briefs/sound-4.md` (all made; loops are called every frame, see `docs/sound-overhaul/reports/sound-4.md`) (`bus-stop`, `bus-go`, `car-by`, `ferry-in`).

## Check
New jobs: an hour of full traffic in the busiest town (nobody inside anybody, nothing stuck longer than 20 s, no customer kept from the garage: cars per minute with and without traffic within 2 %), a player who stands in the road, who parks badly, who drives against the arrows; rescue tow, test drive, club arrivals and visitors in full traffic; save and load. All old jobs green.
In the browser at 430x932, silent: 90 seconds at each of five corners. Film `/tmp/wb-assets/g4b.mp4` (under 6 MB, silent), pictures `pictures/g4b-*.jpg`. Report `reports/gameplay-town-life.md`.
Order: traffic, bus, people, ferry and gulls, the rest. Commit after each. Hand off at 55 %.
