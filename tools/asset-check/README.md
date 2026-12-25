# Asset lab and asset checks

## Checks (no browser)
```
node tools/asset-check/run.mjs                              # everything, about 25 s
node tools/asset-check/run.mjs cars                         # a group or a set: cars, town, vip, classics, people, staff, ...
node tools/asset-check/run.mjs --type sedan,mechanic -v     # some ids (mechanic = mechanic-0..2); -v also prints the measured numbers
node tools/asset-check/run.mjs --check coplanar,tyres --json
node tools/asset-check/run.mjs --root ../other-worktree     # check another checkout (it needs its own node_modules)
node tools/asset-check/selftest.mjs                         # proves that every check can fail (4 s)
```
Exit code 1 = at least one FAIL, 2 = wrong arguments. `warn` never fails. `--jobs n` sets the worker processes (default 4 at most).

| Check | FAIL when |
|---|---|
| `api` | something the old factories returned, or a module export, is gone or has another type; `dims`, wheel centres and radii, the tow hitch path, the ferry ramp or the carry anchor moved more than 2 cm (wheels may move inwards up to 5 cm: the old ones stood outside the 1.5 m box). New contract functions are tested once they exist: door side, closing, `doorSpot`, `seatSpot`, bone names, right hand at local -x |
| `budget` | over the table in DESIGN.md section 3 (`src/models/lab/stats.js` holds the numbers); people also with a tool in hand |
| `fit` | a car state leaves the 1.5 x 2.8 m box, a body goes below the floor or a tyre more than 2 cm into it; a person reaches over 0.45 m from the axis while idle (warns over 0.35, the collision circle) or taller than 1.75 m, both without the hat |
| `coplanar` | two colours overlap by more than 1 cm2 less than 3 mm apart, facing the same way, and somebody can see it from the game camera, above or a side: that flickers. Cars in every state, people in every pose. `polygonOffset` counts as separated |
| `mesh` | NaN, triangles without area, missing colours or normals. Warns about faces that look inside out |
| `tyres` | anything of the body enters a tyre's real, measured shape by more than 5 mm (5 mm is the measuring step: a warning), in every tyre state and at both steering limits |
| `motion` | jumps, NaN, a pose that changes at `update(0)`, trouble with dt 0.25; cars: rolling, steering side and limit, leaning the wrong way (cars outwards; anything on two wheels in line, as measured, into the bend and about as far as balances it), twitching while standing, lifted, towed or teleported; people: planted foot slides over 25 cm/s (warn over 12), feet in the floor, hand over 3 cm from its tool, head beyond a human neck |
| `leaks` | geometries or materials still pile up after 200 assets, three times over; the update loop creates geometries, materials or objects. Not run with `--type` |

`motion` runs on 13 typical people; `--all` or `--type` runs it on anybody. Smoke, sparkles and other small parts that blink or
fly on a standing car are recognised by behaviour and left out of `fit` and `coplanar`; nothing longer than 0.5 m ever is.

`baseline.json` = the models before the remake. `make-baseline.mjs` writes it from the old checkout (`../asset-baseline`, or
`WB_BASELINE=path`). Do not regenerate it from new models: it is what "today" means in the design.

### Add an asset or a set
- A new id of an existing car, person or vehicle type appears by itself (the ids come from `src/config.js`); a new look
  function needs a line in `STAFF` or `PEOPLE` in `src/models/lab/registry.js`.
- **A new set (props, buildings, ...)** is one entry in `SETS` in `src/models/lab/registry.js`. The factory may return a
  Group or `{ group, update? }`. It then shows up in the lab and gets `budget`, `coplanar`, `mesh` and `leaks`:
```js
props: {
  kind: 'model',                                              // 'car' | 'person' | 'vehicle' are for the full contract
  modules: { P2: 'src/models/props-town.js' },                // arrives as M.P2; a checkout without the file skips the set
  ids: () => ['safe', 'bus-stop'],
  create: (M, id) => (id === 'safe' ? M.P2.createSafe() : M.P2.createBusStop()),
  budget: { tris: 1500, calls: 3, shadow: 800 },              // or (id) => ({ ... }); leave a number out for no limit
  view: { dist: 5, half: 1.6, look: 0.6 },                    // lab camera: distance, half height of flat views, look-at height
},
```
  A module that imports `core/engine.js` cannot be loaded (it starts the game); one that paints canvases can.
- A new check is one file in `checks/` with `{ id, kinds, run(ctx) }`, listed in `checks/index.mjs`, plus a broken stand-in in
  `lib/fixtures.mjs` and a line in `selftest.mjs`.

## Lab page
`http://127.0.0.1:<port>/src/models/lab.html` on any vite dev server. Every control writes the URL, so a link shows the same view.

- `set`, `id` (`all` = the whole set; side and front then show a wall of silhouettes), `color=3b82c4`, `cols`, `seed`
- `cam=close|game|side|front|top`; close: `az el dist` (drag, wheel), `spin=1`; `yaw=90` turns the asset; `mag=3` magnifies the
  game camera's real pixels. The game camera renders 430 x 932 at 2x with the game's lens (47 degrees at that shape, 44 on wider ones)
- `ui=0` hides the panel, `labels=0` the names; `pause=1`, `rate=0.25`, `t=1.5` (start after 1.5 s: with `pause=1` a fixed frame)
- Cars: `p=tire+tire+oil`, `tyre=flat|spare|worn`, `dirt foam towed` 0..1, `tri wet mask hazard shine`=1, `stripe=ffffff`,
  `gloss=0..1` or four values, `restore=0..3`, `sweep=0.5`, `y=0.9` (on a lift), `door=L|R|LR`, `driver=f26b5b`, `drive=straight|eight|reverse`, `v`
- People: `pose=working+carrying`, `carry=4`, `walk=2.4` (m/s, 0.5 m floor squares), `path=line|circle|stop`, `act`, `play`, `mood`, `look=60`
- Vehicles: `drive`, `v`, `boom`, `beacon`, `doors`, `ramp`
- **Known quirk**: in a tab just opened in the Search browser, `ab=1` stays empty on the first load. Load the page again (`navigate` to
  the same URL) and it works. Cause not found: frames run and repeating the `ready` message does not help.
- `ab=1`: before | after. The left half is the old game's own copy of this page on port 5209 (`old=http://...` for another server),
  fed with the same state and clock. After changing lab files run `node tools/asset-check/sync-baseline.mjs` to copy them there.
