# Building the remaining car types (roles `cars3`, `cars-town`, `cars-club`, `cars-classics`)

Port: `cars3` and `cars-town` 5216, `cars-club` 5211, `cars-classics` 5218. Read `common.md`, `../DESIGN.md` (sections 2, 3, 4),
`../reports/cars.md` and `cars2.md` (if there), then `src/models/cars/types/sedan.js` and `sports.js`, `build.js`, and the `kit-*.js` files as you
need them. From `src/models/cars/legacy.js` read only the `SPECS` entry and the `EXTRAS` of your types: sizes and what makes each type itself.

**The user approved the style of the sedan, the sports car and the gold VIP on 2026-12-24.** Match it: same roundness, panel lines, glass, lamps,
wheels, paint and level of detail. Look at `../img/pilot-cars.jpg` first and compare yours with it, side by side, all the time.

| Role | Types | What must be recognisable from above and by silhouette |
|---|---|---|
| `cars3` | compact, pickup, van | tiny friendly city car with contrast roof; work truck with a real open bed, tailgate and light bar; tall delivery-style van, two-tone, roof rack |
| `cars-town` | hatch, suv, muscle, camper, roadster, rally | sloped tailgate and black roof; tall 4x4, rails, spare wheel; long hood, fastback, scoop, twin stripes; living box over the cab, awning, roof hatch; open two-seater, folded top; raised hatch, wing, light pod, mud flaps, own livery |
| `cars-club` | supercar, limo, classic, gsuv | mid-engine wedge, big wing; long upright saloon; open tourer with flowing fenders and boat tail; bolt-upright luxury 4x4, running boards |
| `cars-classics` | bubble, woody, surfvan, hotrod, finback, gt | tiny domed car, canvas top; timber-framed estate with luggage; split-window bus with a surfboard; open wheels, blower, flames; tail fins, chrome spear; sixties tourer, wire wheels, roundel |

**You own**: `src/models/cars/types/<your types>.js` and one import + entry line each in `src/models/cars.js`. Kit files (`kit-*.js`, `build.js`): only
additions that leave every finished car unchanged; list each in your report. If another car role runs at the same time, put type-specific code in your
type file instead of the kit. `cars3` goes first and alone: make the kit ready for boxy bodies, open beds, roof loads and open cars.

## Deliverables per type
1. The car, finished, one file, one commit. Look at it before starting the next.
2. Everything `createCar` does on the sedan works on it: five problems, tyre stories, shine, towing, hazard, hood with a fitting engine bay (rear and
   mid engines smoke and drip there), doors, driver, steering, and the wash, paint and restore states from `cars2`. Open cars show the interior and the driver.
3. Same sizes as today (`dims`, axles, wheels, height within 2 cm), inside 1.5 x 2.8 m. Works in every `CAR_COLORS` colour, club cars in `VIP_COLORS`.
4. `cars-classics` only: `setRestore` 0-3 is the point of these cars: 0 a sad but charming wreck, 1 patched with primer, 2 fresh paint, 3 show car.
5. `cars3` only: **service cars** for the express job (`docs/gameplay-overhaul/briefs/gameplay-5a.md`). `look.service`: `ambulance` (van), `chief` (pickup), `police` (sedan), `race` (sports): own livery without any real emblem or text of a
   real service, a small light bar with `setBeacon(on)` (flashes in `update`), the race car with a number roundel and stripes instead. Same body and budget as the normal type, at most 1 draw call more. Pictures of all four.

## Check
`node tools/asset-check/run.mjs --type <ids>` and `docs/asset-remake/tools/cars-test/run.sh <ids>` side by side, clean for your types; full runs at the end.
All your types at the game camera in a row with the finished ones: can you tell them apart at a glance? In the game (`?autoplay&save=<role>`): each of
your types through arrival, lift and exit, at least one towed, washed and resprayed. One picture per type, old and new, `../img/<role>-<type>.jpg`, 150 KB at most.
