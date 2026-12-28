STATUS: DONE

# `cars2`: wash, paint-shop and restore states of the sedan, the sports car and the gold VIP

Branch `mc/agent-cars2-6750244530198184`. Code final at fe34489; the commit after it only adds this report.

## Result
All seven setters work on the three new cars: `setDirt`, `setFoam`, `setWet`, `setMasked`, `setColor` / `setStripe`, `setGloss`,
`setRestore`. Look at `img/cars2-states-sedan.jpg` and `cars2-states-sports.jpg` first: every state, close up and at game-camera size.

| Draw calls / triangles | Rest | Dirt, wet, stripe | Foam | Masked | Wreck |
|---|---|---|---|---|---|
| Sedan | 5 / 4,700 | same | 6 / 5,856 | 6 / 4,580 | 5 / 5,940 |
| Sports | 5 / 4,841 | same | 6 / 6,109 | 6 / 4,617 | 5 / 5,961 |
| Gold VIP | 5 / 4,991 | same | 6 / 6,259 | 6 / 4,767 | 5 / 6,111 |

The limit was 2 more draw calls and 1,500 more triangles. Mirror gloss adds up to 2 small glints for a moment, as today.

## What was built
- **One shared town material** (`cars/kit-town.js`) draws dirt, water, gloss, the spreading paint, stripes, rust and wrapped trim on
  the car's own skin, per pixel. No second layer, so nothing can flicker. A clean car keeps the old, cheaper material.
- **Foam** (`kit-foam.js`): a thick sheet with bubbles. It comes on from nose to tail; rinsed, the roof clears first and the rest slides
  to the sills. Its edges end under the paint, away from the arches.
- **Masking** (`kit-mask.js`): paper with blue tape over every window, bags over the wheels; the shader wraps lamps, grille and trim.
  The paper catches some of the new paint.
- **Setters** in `kit-states.js`. A later type needs no code; two optional numbers are described in `progress/cars2.md`.

## Checks
- `tools/asset-check`: sedan, sports, sports-gold have 0 failures (14 warnings). The full run fails only on models that are not remade yet;
  `leaks` ok.
- `cars-test/run.sh`, all 21 types: smoke, hood, tow, tow2, tyre clearance and steering pass.
- Drawing cost, 15 cars filling the game camera at 430 x 932 x 3 on this Mac: clean 0.9 ms, dirty 1.4, wet 1.3, foam 1.4, masked 1.6,
  wreck 1.6. Other agents share this Mac, so read these as rough.

## Seen in the game (430 x 932)
- **Car wash**: sedan and sports, dirty, tri-colour foam, brushes, rinse, dry, shine.
- **Spray booth**: sedan teal to red with white stripes, sports coral to lime with black ones; masked, painted, cured, unmasked, driven out.
- **Sports car, new**: driven to the lift, raised, tyre, oil and engine repaired, lowered, reversed out. Towed while dirty from h2
  through turns: over 559 frames the body did not twitch and the front wheels stayed straight. I did not follow it to the drop.
- The booth, lift and tow runs were before the last changes (noise texture, grid index, foam in slices, wreck wheels). After those I
  repeated only the car wash in the game; the rest was re-checked by the tests and the preview.

## Not done or not verified
- **Nothing was measured or seen on an iPhone.** Whether the bubbles or the dust shimmer in motion there is untested.
- The first new car of a game compiles the town shader: 45 ms here. It is meant to happen during loading, which only works if a new
  type is among the first cars, so today it can fall into play.
- A door opened while the car is covered in foam leaves a jagged foam edge. No gameplay does this.
- On the wreck, the rims' shading does not turn with the wheel. It does not show on the plain steel rims.
- Restore stages are plausible, not tuned: the classics that use them come later.
- The console shows "Script error." without a source now and then. It appeared only around my own test snippets; I did not find its source.

## Decisions
- Dirt goes on at once and washes off in about half a second. Foam rinses in about 1.1 s (was 0.7) so the sliding can be seen.
- `setStripe` also recolours the factory stripes of the sports car.
- `setGloss` order is as today: front, local +x, back, local -x.
- Dirt, paper and water stay out of the cabin and the engine bay.
- A towed wreck's flat tyres sink half as far, or its tail would touch the road.

## Needed from others
- `lead`: show the user the two state sheets. Building a type for the first time takes about 70 to 270 ms here (from task 1, not new):
  the wiring task should build the types behind the title screen.
