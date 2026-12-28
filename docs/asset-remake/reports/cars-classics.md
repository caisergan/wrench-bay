STATUS: DONE

# `cars-classics`: bubble, surfvan, woody, finback, gt, hotrod, and a tarp for each

Branch `mc/agent-cars2-6750244530198184`, last commit: see `git log`. All six classics have new models with four restore stages, and each has its own tarp.
Look first at `img/classics-line-up.jpg` (show cars, wrecks, patched), then `img/classics-<type>.jpg` (all four stages, front and rear, game size in the
corner), `img/classics-old-new.jpg` and `img/classics-tarps.jpg`.

| | Wreck (0) | Patched (1) | Painted (2) | Show car (3) | Triangles at stage 0 / 1 / 2 / 3 |
|---|---|---|---|---|---|
| Bubble | bird's nest on the rack, torn canvas, one eye out | grey nose, red door, plain canvas | plain cream canvas | striped canvas, suitcase, chrome waistline | 6,543 / 4,744 / 4,518 / 5,000 |
| Surf bus | sand, seaweed, a starfish, half a board, cardboard in the windshield | grey roof and nose, red door | two colours, empty rack | two boards, curtains, emblem, chrome V | 6,172 / 4,574 / 4,380 / 4,956 |
| Woody | grey timber, a plank gone, toadstools, a forgotten suitcase | raw sanded wood, grey hood, red fender | varnished wood, empty rack | luggage, blanket, basket | 6,710 / 4,681 / 4,487 / 4,939 |
| Finback | ivy, smashed rocket lamp, teeth missing, deck lid from another car | grey fins, red hood | one colour | cream roof and flank, chrome lines, jet | 6,140 / 4,532 / 4,422 / 4,982 |
| GT | straw, a cat's paw prints, taped lamp, ghost of a number, yellow hood | grey nose, red haunches | plain, steel wheels | cream nose, number 11, wire wheels | 6,265 / 4,555 / 4,515 / 4,985 |
| Hot rod | a young tree in the engine, ghost flames, bars missing | grey, red door and fender, air filter | black wheels, air filter | blower, flames, flame-coloured wheels | 6,548 / 4,249 / 4,157 / 4,982 |

- 5 draw calls in every stage. A mirror finish adds up to 2 for its sparkles, as on every new car. Shadow triangles 272 to 328.
- **A wreck is over the 5,000 budget.** Its four flat tyres alone take about 2,500 triangles. The finished compact as a wreck has 5,766.
- Every wreck also has rust, faded paint, four flat tyres, a bad lamp and wheels that no longer match. The front bumper hangs down at one end,
  on the GT only its left quarter. The hot rod has no bumper.

## Checks
- `asset-check`, full run: all six classics are clean, and so are the finished cars. The failures are old models without a new version, plus `leaks` for "all car".
- `leaks` failed before my work too. My six alone add no shared geometry from round to round; each wreck has four flat tyres of its own, by design.
- `cars-test/run.sh`: every check passes. `check-steer`: all six clear in 15 states.
- **Finished cars unchanged:** `fingerprint.mjs` gives the same hash for all 16 in nine states. Run it with the same list in the same order.
- Lift: `pads.mjs` measures the underside above the pads, 0.184 to 0.281, inside the lift's reach (0.15 to 0.34).
- Tarps: `tarp.mjs` finds no point of any wreck outside its cloth.

## Seen in the game (max save, sound off)
- All six, as show cars and again as wrecks: drove in, valet, lift, wash, exit. A finback wreck was hooked and towed.
- Hot rod, finback, GT and bubble were masked and resprayed. The surf bus and the woody were masked only in the preview.
- All ten body colours at stage 3, and three colours at all stages, at game size in the preview.

## How to use them (for `gameplay-2`)
- `setRestore(0..3)` works as before. A classic that was never given a stage looks like stage 3 with normal gloss.
- A wreck has no engine and no electrics: it does not tremble and its hazard lamps stay dark. On a lift its wheels hang and its tyres are round.
- `setColor(hex, 1)` also covers primer and odd panels, but the parts only change with `setRestore`. After the booth call `setRestore(2)`.
- `setRestore` sets the gloss of all four sides (0, 0.2, 0.42, 1). Call `setGloss` after it.
- `tarpShape(type)` from `cars.js` returns `{ geometry, width, length, height }`, in the car's own place and direction. Use a material with
  `vertexColors: true, side: DoubleSide` and your colour. It is about 1.7 x 3 m and has 1,128 triangles. The first call for a type took 0.07 to 0.2 s here, so make it while loading.
- The hot rod's engine gets a bag over its intake while it is foamed, wet or masked. Gameplay calls nothing.

## Needed from others
- **`world` (lift.js), one line:** `sillOf` should use the new `car.dims.padY` when it is there. Today it measures the car as it stands and remembers that per type.
  A wreck seen first stands 7 to 9 cm low, so its pads would stay about 5 cm below that type's sills.
- `lead`: show the user the pictures; add `tarpShape`, `dims.padY` and the notes above to CONTRACTS.md.

## Kit changes, all optional
- New `kit-classic.js` (parts per stage, moss, nest, vines, straw, cracks, lamp pods, bumpers, luggage) and `kit-tarp.js`.
- Parts named `body@0` or `doorL@23` are drawn only at those stages. Colours named `paint:door` are panels that can wear primer.
- `spec.restore`, `palette(look, stage, bare)`, `hub: 'paint'`, rim `bare`, `frontHold` (rear engine), `openWheels`, `cover`, holes in a panel, `foamZ`, `foamMin`,
  `damage.roof: null`, `bay.rodDown`, deeper polished paint for classics only (`uDeep`).
- New tools in `cars-test/`: `stages-sheet.js`, `tarp-row.js`, `game-run.js`, `pads.mjs`, `tarp.mjs`, `asset-check-parallel.sh`.

## Decisions
- The finback's second colour and the GT's cream nose only appear at stage 3, so that 2 and 3 differ from afar.
- The hot rod keeps its roof (it is a chopped coupe, as in the old game). Its rear wheels moved in by 2.6 cm.
- The surf bus has a small battery flap in front of the windshield instead of a hood.

## Not done or not verified
- Nothing was seen or measured on an iPhone, and no frame rate was measured.
- The tarps were seen in the preview only: the yard does not use them yet. The project-car flow itself does not exist on this branch, so it was not tried.
- In foam, luggage, boards and the hot rod's bag stick out of the suds.
- The console shows "Script error." without a source, as earlier reports say. I did not find its source.
