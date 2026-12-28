STATUS: DONE

# `cars-club`: supercar, limo, gsuv, classic (Platinum Club)

Branch `mc/agent-cars2-6750244530198184`, last commit: see `git log`. All four cars are finished, one commit each.
Look first at `img/club-line-up.jpg` (all four, polished, game size in the corner), then `img/club-gloss.jpg` (dull, normal, half polished, mirror)
and `img/club-<type>.jpg` (old and new).

| | Triangles (max 5,000) | Draw calls (max 6) | Shadow triangles (max 2,000) | Told apart from above by |
|---|---|---|---|---|
| Supercar | 4,537 | 5 | 272 | black drop-shaped canopy, louvres, wide wing, bronze wheels |
| Limo | 4,976 | 5 | 272 | hood, roof and boot lid in a second colour, chrome radiator |
| Gsuv | 4,598 | 5 | 288 | long glass roof in a chrome frame, two-colour flanks |
| Classic | 4,930 | 5 | 372 | narrow body between flowing fenders, red seats, mahogany boat tail |

A mirror finish adds up to 2 draw calls for its sparkles, as on every new car. The classic's driver adds one more, as on the roadster.

- Every `VIP_COLORS` paint has its own second colour, chosen per car (`SECOND` in the limo, gsuv and classic; canopy colour in the supercar).
- **The polish is new for these four.** At mirror gloss the old formula turned dark paint milky: burgundy went mauve, black went grey. With `spec.deep: 2` the
  colour gets richer, the light boxes are crisp and a bright line runs along the body. Every other car keeps its formula.

## Checks (final code)
- `asset-check`, full run: my four and all other new cars are clean. The failures left are old models without a new version, plus `leaks` for "all car".
- `leaks` failed before my work too. My four alone stay at 225 geometries over four rounds.
- `cars-test/run.sh`, all 21 types: every check passes. `check-steer` picks its own two types; each of my cars was also run through `run.sh` alone.
- **Finished cars unchanged:** `fingerprint.mjs` gives the same hashes for 20 finished cars and liveries in nine states. It covers shapes and colours, not
  shaders. The shader change sits behind `uDeep > 1.5`, which only my four set.
- Lift: sills at 0.154 (supercar), 0.214 (limo), 0.334 (gsuv), 0.333 (classic). The pads reach 0.15 to 0.34, so supercar and gsuv are near the ends.

## Seen in the game (max save, sound off)
- All four drove in, were lifted, repaired, washed and left. All four were resprayed in the booth.
- The gsuv was hooked and towed. The other three were towed in the preview and by the checks only.
- In the preview: all town states, open doors, open hoods and drivers. `enterCar` on supercar, limo and classic, `exitCar` on the gsuv.

## Kit changes, all optional
- `kit-wheel`: rims `forged`, `turbine`, `grand`. `kit-town`: `spec.deep` (2 = club lacquer).
- `kit-body`: `floorTail`, for a big rear wheel close to the tail. `kit-open`: works without wheel arches; `open.elbow` for a narrow cockpit.
- New tools in `cars-test/`: `gloss-sheet.js` (the polish, step by step), `extreme.mjs` (which point sticks out of the size box).

## Decisions
- The supercar's front tyres are 28 cm wide, the rear ones 30 (both were 30). Axles moved by up to 2 cm, inside the allowed range.
- The supercar's front hood covers a hold with the battery; smoke and drips come from the rear, where the engine is.
- The limo first had a grille and a winged figure too close to a real brand. It now has a stepped radiator and a plain chrome drop.
- The classic closes its soft top by itself in the wash and the booth, like the roadster.

## Not done or not verified
- **The turntable was not tried in the game:** this branch has no Platinum Club building yet. The polish was judged in the preview, from a fixed camera.
- In mirror finish a flat hood (limo, gsuv) can turn almost white when a light box lies on it. It should pass as the car turns; look at it on the real turntable.
- Nothing was seen or measured on an iPhone, and no frame rate was measured.
- White paint changes little between normal and mirror; there the sparkles and chrome do the work.
- As a wreck (`setRestore(0)`) supercar and limo sit too low for the pads. Club cars are never wrecks, and the lift reads `dims.padY`.
- The console shows "Script error." without a source, as earlier reports say. I did not find its source.

## Needed from others
- `gameplay` / `world`: when the club is built, call `setGloss([front, right, back, left])` in small steps; the change is smooth from 0 to 1.
- `lead`: show the user the pictures.
