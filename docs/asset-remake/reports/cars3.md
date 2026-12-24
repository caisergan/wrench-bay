STATUS: DONE

# `cars3`: compact, pickup, van and the four service cars

Branch `mc/agent-cars2-6750244530198184`. Code final at 2e9e309; later commits only add pictures, a picture tool and this report.

## Result
| | Triangles (max 5,000) | Draw calls (max 6) | Shadow triangles (max 2,000) |
|---|---|---|---|
| Compact | 4,534 | 5 | 272 |
| Pickup | 4,959 | 5 | 336 |
| Van | 4,755 | 5 | 304 |
| Ambulance / chief / police, beacon on | 4,829 / 4,979 / 4,900 | 6 (5 with it off) | as their type |
| Race car (no beacon) | 4,992 | 5 | as the sports car |

Look at `img/cars3-line-up.jpg` first (with the sedan, sports and VIP), then `cars3-compact`, `-pickup`, `-van` (old and new), `cars3-service`,
`cars3-states-*` (all town states).

- **Compact**: big round lamps, upright tailgate, cream roof (teal on a cream car) on dark pillars.
- **Pickup**: real open bed with ribbed floor and wheel boxes, sunlight falls into it; tailgate, steel bumper and bar, amber light bar.
- **Van**: cream above the waist (mint on a cream car), black face, sliding door, double rear doors, roof rack with a ladder.
- **Service cars**: `createCar({ service: 'ambulance' | 'chief' | 'police' | 'race' })`. Type and colour come with the livery. `setBeacon(on)` exists on every
  new car and does nothing without a light bar. `SERVICE_IDS` is exported from `cars.js`. Signs are invented: heart, plain shield, a 7.

## Checks
- `tools/asset-check`, full run: compact, pickup, sedan, sports, sports-gold clean. **The van has one failure**, `fit`: towed it reaches 13.0 cm behind the
  2.8 m box (14.8 with flats). That is geometry, not the model: any tall van leans back when its nose is lifted 42 cm, and the old van
  reached 14.1 cm by the same measure. The other failures of the full run are old models.
- Service cars: checked with a temporary entry in `lab/registry.js` (not committed). Clean, but for the ambulance's same towing overhang.
- `cars-test/run.sh`, all types: every check passes. `check-steer` for the five new types: clear in 15 states.
- Lift pads: underside of the sills at 0.204 (compact), 0.324 (pickup), 0.225 (van), all inside the lift's range; seen touching.
- All ten `CAR_COLORS` seen on the three types.

## Seen in the game (430x932)
Compact, pickup and van each drove in, were lifted, repaired, washed and left. A van was hooked and towed, front wheels in the cradle.
A pickup and a van were masked and resprayed in the booth.

## Not done or not verified
- Nothing was seen or measured on an iPhone. No frame rate was measured.
- The service cars were only seen in the preview: gameplay does not spawn them yet.
- In foam, thin slivers of the service cars' light bars show through.
- The console shows "Script error." without a source in the game, as earlier reports say. I did not find its source.
- The sedan and sports car changed slightly: a hairline gap in the middle of sunken panes is closed, so some flat cells on the centre line are split
  along the other diagonal. Triangle counts are the same and their checks are clean. I did not compare pictures pixel by pixel.

## How to make a new type (one file, `types/<id>.js`)
1. Copy the nearest type: `sedan` (three boxes), `compact` (cabin to the tail), `van` (tall box), `pickup` (open bed), `sports` (low, humps).
2. Take L, W, r, wr, ax, axR, yb from `SPECS` in `legacy.js`; `top` = old roof + 0.09. Arch radius is r + 0.054: doors and seams must lie between the arches.
3. Draw `plan` (seen from above), `lid` (height of hood and deck), `inset` (side walls), then `cabin.cols` (pillars and panes, foot and roof).
4. Colour cell by cell in `wall(c)` and `cab(c)`; lamps, handles, trims in `details()` with `on.hit` and `F.*`.
5. Add the import and entry in `cars.js`, look at `preview-cars.html?view=sheet&type=<id>`, then with `&big=0,1`, then all states
   (`states-sheet.js`), then the checks. Pictures: `pair-sheet.js`.

| You need | Use |
|---|---|
| Cabin that reaches the tail | no `trunk`, `tail: [corner x on the body, on the cabin foot]` |
| Open bed | `trunk.bed` = floor height, `shape.buildBed(k)` in `build` |
| Second paint (roof, panel) | colour role `roof` or `paint2` in `palette`; `damage.roofCol` |
| Dark arch trims | `F.archTrim` + `damage.rustOut` |
| Tall side walls, roof load in foam | `foamSide: [y, y]`, `foamOn: [[half w, z, z, depth, level]]` |
| Roof swings too far (`motion` fails) | `sway: 0.9` |
| Driver in the glass, sky bands, round lamps | `F.driverGlass`, `F.skyBands`, `F.disc` |
| Livery on a type | spread the type, see `service.js`; signs need `damage.lift` |

Traps: the engine bay's `shelf` must lie above the arch top, and `bay.x` inside `wellF`. Big wheels need a smaller `wellF` and `lipIn`. A decal cut from
the rear or top hits everything behind it too: give it `max` or `min`. Keep signs 4 mm apart in height. Vertical seams in the cabin are thin columns (see `sb`, `sc` in the van).

**Not covered: open cars.** The brief asked for the kit to be ready for them, and none of my types is one. The first open type (roadster) still needs a cabin without a
roof, a visible driver instead of the one in the glass, and its own numbers for the clean fans on a dirty windshield (`cabin.cols[0]`, `[1]`).

## Kit changes
`kit-body` (tail, bed, bed shadow, `lipIn`, centre line, floor under a short nose), `kit-parts` (new helpers, light bar), `kit-foam`, `kit-damage`, `kit-inside` (cab over the
wheels, `bay.fuse`), `kit-mesh` (second paint, drops slivers without area), `kit-town` (second paint), `kit-motion` (`sway`), `build` (`setBeacon`).

## Needed from others
- `lab`: compare a towed car's overhang with the old one; add the service cars to the registry.
- `gameplay`: spawn with `look.service`, call `setBeacon`. `lead`: show the user the pictures; add both to CONTRACTS.md.
