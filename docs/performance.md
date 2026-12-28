# Performance and flicker: what was done, what is left

## The asset remake (2026-12-25): every view draws less than the old game

Measured with `node tools/perf/views.mjs` (old game on 5209, new on your port, the same save, a phone's window). Table, pictures and what is left: `docs/asset-remake/reports/perf.md`.

What keeps it cheap, and what to know when you build something new:

| Where | What it does | What you do |
|---|---|---|
| `src/core/shadow-reach.js` | The shadow pass leaves out whatever throws no shadow into the picture (the sun's box is 40 x 40 m, the phone shows a third of it) | nothing |
| `src/core/cull.js` | Meshes over 2 m are asked by their box, not only by the ball around them | nothing; keep one mesh to one place, not half the town |
| `src/models/crowd.js` | Equal meshes (same geometry, same opaque material) become one draw call, gathered anew every frame | wrap a mesh that will stand around several times in `crowd(mesh)`; `solid()` and `piece()` do it for you. The game may move, scale, hide and remove it as always |
| `rowSeen(mesh)` there | An InstancedMesh whose pieces move about (drops, smoke) is drawn only while a piece is in the picture | use it instead of `frustumCulled = false` |
| `src/models/sleep.js` | While the picture is drawn, people and cars out of sight are skipped with everything that hangs on them | `figure(group, r)` for a new kind of figure; r = how far its parts can reach |
| `shadowMap()` in `shadow-reach.js` | 12 MB of shadow map a frame instead of 32 | nothing |
| `setFarView()` in `src/core/engine.js` | For the ferry's voyage, which shows the whole town: things under 7 pixels in radius are left out, the shadow map stands still once the sun is low | nothing; call it without arguments when a scene of your own ends |
| `warmShaders()`, `warmTexture()`, `dryLook()` there | Shaders and pictures of a view that comes soon go to the graphics card one by one | use them before a cut to a place nobody has seen yet |
| `src/models/cars/stepwise.js`, `src/game/warmup.js` | A car type's shape (20 to 40 ms, 50 to 90 in WebKit) is worked out in steps of a few ms while he plays. In the app a returning player sees no title screen, so the warm-up behind it never ran there | a new type of car or truck: nothing. A new kit of your own: `stepwise(function* ...)` |
| `disposeLater()` in `src/game/util.js` | An old town leaves the graphics card a few things a frame: shapes, pictures, bones, rows | whatever hangs in `ctx.root` goes by itself. Something of your own outside it: hand it over |

Traps:
- **One material, one kind of mesh.** three works the shader out again each time a material goes from a plain mesh to a skinned or instanced one, up to 100 times a frame. Clone it.
- **See-through and double-sided** is drawn twice unless the material says `forceSinglePass: true`. For flat glass and marks always say it.
- **An array of materials** on a box is six draw calls, twelve with its shadow.
- Hidden "caster" shapes are drawn in the picture as well, and some can be seen through gaps (the dark slit in the lift's columns). Do not hide them without comparing pictures.
- `perf.savings` (dev tool, Perf tab, or `__game.engine.perf.savings = false`) draws the old way, for comparing on one device in one session.

Tools in `tools/perf/` (all with a short manual in their first lines): `views.mjs` (table, pixel comparison against earlier pictures, overdraw, who draws), `ab.mjs` (A against B in one page), `profile.mjs`
(JavaScript of a frame), `load.mjs` (the start, blocks over 50 ms, opening a building), `shapes.mjs` (fingerprint of all geometry: may only change when you change a model), `unused.mjs` (files and names nobody uses), `voyage.mjs` (the ferry's voyage frame by frame, run `--part wait` and `--part sail` side by side),
`scenes.mjs quay|pier|lap|pump` (the lively moments, played by a thumb of the script), `long.mjs towns|late|laps|fish|panels` (does anything grow for good? `--who` names the maker). In a script take modules of the game with `__perf.mod(path)`: after an edit vite loads them with `?t=`, a plain import gives a second copy.
A run repeats itself to the pixel: seeded random, a clock that moves only with the frames the script pumps. So any changed pixel is yours.

## Before the remake

Started on 2026-11-13 after the report "it flickers when I move around". All numbers below come from the Search browser
(WebKit) on an Apple M5, with a late-game save (13 garage unlocks, wash, lounge, tow and paint shop in town).

## Done

### 1. Shadow flicker while moving (the reported flicker)
- **Cause:** the sun's shadow box followed the camera smoothly, so every frame it moved by a fraction of a shadow-map
  texel. Each shadow edge was then drawn onto slightly different texels, and all the shadows crawled and shimmered
  while the player walked. They stood still once the player stopped.
- **Fix:** `placeSun()` in `src/core/engine.js` moves the box in whole texels of light space, so every edge stays on
  the same texels. This applies to both the phone view and the Browser view.
- **Measured:** the scene was frozen and only the shadow box moved.

  | Shift of the shadow box | Pixels that changed before | After |
  |---|---|---|
  | 3 mm to 2 cm | about 6,700 to 9,200, some at near full brightness | 0 to 2 |
  | 30 cm | not measured | 2 (Browser view) and 15 (phone view) |

### 2. Labels forced a page layout per label, every frame
- **Cause:** `worldToScreen()` read `root.clientWidth` and `clientHeight`. The labels loop moves one label, then reads
  that size for the next one, so the browser redid style and layout once per label on every frame.
- **Fix:** `resize()` stores the size in `viewSize`. `worldToScreen()` and the off-screen pointers
  (`src/ui/guidance.js`) read it from there.
- **Measured:** the old and new code were switched in the same page, so both ran under the same conditions.

  | Per frame | Before | After |
  |---|---|---|
  | Labels update | 1.6 to 1.7 ms (4.4 ms while the Mac was busy) | 0.03 to 0.05 ms |
  | Pointers update | 0.21 to 0.26 ms | 0.06 to 0.09 ms |
  | All game updates, median | about 2 ms | under 1 ms |

### 3. Shadows jumped several times during the driving zoom (Browser view)
- **Cause:** the shadow box was re-fitted every time the zoom changed by 0.02. During the ease to the driving zoom of
  1.15 and back, that happened about 7 times each way, and each re-fit changes the texel size, so every shadow jumped.
- **Fix:** the box now re-fits once per zoom change. Pulling out fits the wider framing straight away; pushing back
  in waits until the camera has settled.
- **Measured:** one re-fit when getting into the tow truck and one about 1.2 s after the zoom back in.

### 4. Shadow map type
`PCFSoftShadowMap` no longer exists in three r18x, and three already fell back to `PCFShadowMap` with a console
warning. The engine now asks for `PCFShadowMap` directly. The shadows look the same and the warning is gone.

### How the game runs now
On the M5 with nothing else busy, the game runs at a steady 60 fps both before and after these changes, with about 3 ms
of JavaScript per frame. Early readings of 33 to 52 fps were caused by other load on the machine (another game tab,
a video stream, a second browser), not by the game. On this Mac the visible change is the flicker. The label fix
matters most on slower CPUs (iPhone), where a forced layout costs more.

## Dev switches for device tests (2026-11-14)

The iPhone 13 gets hot within minutes and the M5 MacBook works hard. To find out which change actually helps, the dev
tool has a **Perf** tab (see `docs/dev-tool.md`): frame cap, 30 fps when still, 5 fps under menus, pixel ratio, dynamic
resolution, antialiasing, shadow on / off, shadow map size and shadow redraw rate, plus presets and a log of the
phone's own thermal state. Nothing changes for players; the switches only apply while the dev tool is on.

Measured in the Search browser (late-game save, phone view 390 x 844, at the garage), each switch did what it says:

| Switch | Result |
|---|---|
| Cap 30 | 29-30 drawn frames a second |
| 30 fps when still | 30 standing still, 58 while walking |
| 5 fps under menus | 5 while paused, back to 60 after |
| Pixel ratio 1.5 | 585 x 1266 drawing buffer instead of 780 x 1688 (-44% pixels) |
| Shadow redraw every 2nd | 31 shadow redraws a second at 60 fps |
| Shadows off | 164 draw calls instead of 350 |
| Dynamic resolution | with frames forced to ~33 ms, 2.0 -> 1.25 in 6 s; back up 0.125 every 3 s once fast |

Where a frame goes at the garage: 391 draw calls and 214k triangles, of which the shadow pass is 184 calls and 115k
triangles (more than the picture itself). Inside the shadow box, the static town and environment are about 84k of the
138k shadow-casting triangles in only 29 meshes; the 16 cars are 30k in 64 meshes; the rest of the game objects 24k.

Two ideas were measured and dropped:
- **Fitting the phone's shadow box to the screen** (as the browser view does): the fitted box came out 40 x 36 m, about
  the fixed 40 x 40, and its deeper range drew more shadow triangles (141k instead of 115k). The phone's box already
  matches what is on screen.
- **No shadows from small or flat things** (under 5 cm high or 0.45 m across): only 41 meshes, about 1.6k triangles
  and 5-10 draw calls.

What the numbers point to next: **cached static shadows** (draw the town's shadows once, redraw them only when
something is built, and redraw only cars, people and cash every frame) would remove most of the shadow pass's
triangles; instancing (below) would remove most of its draw calls. Both wait for the device results.

## Left, not implemented

### Draw calls
Done with the remake: cash, coins, parts and wheels share draw calls (see the top). The fence of the locked district and the characters are still as they were.

### Not checked
- **iPhone:** not profiled on a device yet. The Perf tab's heat log is the first step; Safari Web Inspector's timeline
  on the Capacitor build would show the CPU side.
- **`THREE.Clock`:** deprecated in favour of `THREE.Timer`, so the console warns about it. No performance effect.
- **"Script error."** appears once in the console after load, with no file or line. It looks like an injected
  cross-origin script, not the game, but this wasn't confirmed.

## How to measure (gotchas)
- **Save slot:** open test tabs with `?save=<slot>`. Any tab on the same port shares localStorage with your own game
  tab and autosaves over it every 5 s.
- **Machine load:** compare A and B inside one page, under the same conditions, with a temporary switch in the code.
  Runs taken minutes apart differed by up to 2× on the same build.
- **Engine handle:** don't `import('/src/core/engine.js')` from the page after Vite has hot-updated that file. The app
  loads it with `?t=`, so you get a second, idle engine. Expose the real objects with a temporary `window` handle.
- **Reading pixels:** in WebKit, `gl.readPixels` on the canvas returned stale data. Render into a `WebGLRenderTarget`
  and use `readRenderTargetPixels` instead.
