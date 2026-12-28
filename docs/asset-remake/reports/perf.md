STATUS: DONE

# perf: every view of the new game draws less than the old one

Branch `mc/agent-world-2971029662677688`, asset-remake (f509e4b) merged, not pushed. **All 14 views have fewer draw calls (picture and shadow pass together: 1.2 to 5 times fewer) and fewer triangles than the old game.**
Texture memory and shader programs are still higher than in the old game, and the start is slower; see below.

## The table
Same save (everything bought), 430 x 932, ratio 3 (the game draws at 2). Draw calls: picture + shadow pass; triangles in thousands, the same way. Textures in MB on the card, which add up as the run visits more places.

| View | Old game | New, before | New, now | Textures old / now |
|---|---|---|---|---|
| garage empty | 151 + 118 = **269**; 85 + 99 | 168 + 112 = **280**; 121 + 40 | 82 + 39 = **121**; 99 + 27 | 76 / 62 |
| garage busy | 318 + 323 = **641**; 118 + 136 | 233 + 196 = **429**; 159 + 54 | 142 + 47 = **189**; 141 + 31 | 76 / 63 |
| lounge | 175 + 277 = **452**; 94 + 131 | 164 + 228 = **392**; 130 + 59 | 83 + 34 = **117**; 108 + 31 | 83 / 95 |
| wash | 158 + 202 = **360**; 100 + 99 | 146 + 202 = **348**; 122 + 54 | 72 + 26 = **98**; 81 + 28 | 83 / 112 |
| spray bay | 253 + 237 = **490**; 147 + 158 | 206 + 192 = **398**; 142 + 78 | 105 + 40 = **145**; 128 + 53 | 96 / 145 |
| tow shed | 162 + 367 = **529**; 103 + 174 | 121 + 240 = **361**; 134 + 74 | 86 + 31 = **117**; 110 + 22 | 99 / 152 |
| diner, level 5 | 87 + 207 = **294**; 57 + 133 | 86 + 173 = **259**; 98 + 58 | 64 + 48 = **112**; 65 + 23 | 101 / 163 |
| yard | 107 + 112 = **219**; 65 + 125 | 56 + 122 = **178**; 57 + 58 | 30 + 13 = **43**; 39 + 12 | 103 / 163 |
| showroom | 69 + 25 = **94**; 54 + 61 | 59 + 69 = **128**; 54 + 34 | 28 + 8 = **36**; 36 + 7 | 105 / 168 |
| club | 44 + 110 = **154**; 62 + 92 | 157 + 149 = **306**; 104 + 49 | 95 + 31 = **126**; 87 + 22 | 106 / 172 |
| harbour | 269 + 265 = **534**; 83 + 129 | 170 + 186 = **356**; 138 + 51 | 131 + 42 = **173**; 133 + 32 | 107 / 173 |
| street corner | 98 + 207 = **305**; 106 + 156 | 109 + 227 = **336**; 99 + 90 | 50 + 27 = **77**; 75 + 39 | 109 / 177 |
| Pump & Go, level 5 | 156 + 74 = **230**; 58 + 91 | your 168 | 52 + 20 = **72**; 61 + 16 | 111 / 182 |
| Quick-Fit, level 5 | 78 + 36 = **114**; 48 + 48 | your 130 | 53 + 20 = **73**; 50 + 16 | 114 / 190 |

- **How to read it**: "before" was measured before asset-remake was merged, so "before" and "now" do not show exactly the same cars and people. Diner, club, Pump & Go and Quick-Fit have guests in the new game and none in the old one.
- **JavaScript per frame** is only comparable inside one page. Savings off against on: Chrome, drawing alone 2.2 -> 1.7 ms (busy garage), 2.1 -> 1.4 (diner). WebKit (Search), 3.8 -> 2.3 (garage), 4.0 -> 2.4 (diner), 3.0 -> 2.1 (wash),
  3.7 -> 2.6 (harbour). Against the old game in the final run: 8 views within 0.2 ms or faster; street corner and harbour 0.3 slower; the four places with new guests 0.3 to 0.8 ms slower.
- **Layers painted per pixel**: 1.4 to 2.8, old game 1.9 to 3.7. GPU times on this Mac jump by a factor of two between runs and prove nothing.
- **The picture alone** (without the shadow pass) still has more triangles than the old game in 9 of 14 views; harbour is the largest gap (133k against 83k).

## Done
1. **Shadow pass only draws what throws a shadow into the picture** (`src/core/shadow-reach.js`). The biggest single gain: tow shed 238 -> 79 shadow calls, 0 pixels changed.
2. **Equal things share a draw call** (`src/models/crowd.js`): parts, cash, coins, lifts, tanks, boards, wheels. The game code did not change; a mesh joins with `crowd(mesh)`.
3. **Big meshes are asked by their box** (`src/core/cull.js`); drops, smoke, fish and tarps are no longer drawn all over the town.
4. **People and cars out of sight are not walked through** (`src/models/sleep.js`).
5. **Shadow map 12 MB instead of 32**, written every frame.
6. A stand's board in the yard: 2 draw calls instead of 16. Flat glass and marks were drawn twice.
7. **Building the world**: car shapes and the sea are worked out 3 to 4 times faster, byte for byte the same.
8. **Old code out**: the box cars (`cars/legacy.js`), `preview-cars-before.js`, 16 helpers nobody calls: 56 KB less in the bundle.

## Is the picture the same?
- 14 views at a frozen moment, savings on against off: at most 56 of 1.6 million pixels differ, scattered single pixels on edges (a row of copies rounds its corners a hair differently).
- `same.mjs`: 40 moments all over the town, a quarter of them with the driving zoom, at most 167 pixels differ clearly; 24 moments in the wide browser view, at most 21. In WebKit four places, at most 22.
- The 16 bit shadow map is not part of that switch. Compared on its own, it changed at most about 100 more pixels a view, by 15 of 255 or less.

## Loading
Production build with readable names, late save, Chrome slowed down 2.5 times. Start with `?autoplay`, so the first picture is also the moment you can play; the title screen was not timed.

| | Code runs | First picture |
|---|---|---|
| Old game, two runs | 1.2 to 1.7 s | 1.9 to 2.5 s |
| New, before | 2.0 s | 3.8 to 4.2 s |
| New, now, two runs | 1.2 s | **2.6 to 2.7 s** |

- **What blocks the start**: the town (1.1 s in one go) and the buildings, crew and wrecks (1.6 s in one go). Nothing can be drawn before both are done. A picture after the first block would need a change in `main.js`.
- **Opening a building**, longest block: junkyard 336 ms, Spray Bay 170, tow shed 161, club 86, wash 85, diner 85, lounge 82, showroom 62.
- **While playing**: the first car of each type 130 to 270 ms with its damage, if it was not prepared behind the title screen.
- **Bundle** 8.1 MB: sound 4.9, models 1.04, three and state 0.66, game 0.50, pictures 0.64, UI 0.20. Loaded late: only the dev tool and the Capacitor plugins.

## Decisions for you
1. **Floors at 80 pixels a metre instead of 95 to 110**: 20 MB less on the card and about 15 MB less canvas memory. 5,000 to 45,000 pixels change a little; I see no difference at double size (`../img/perf-floor-80.jpg`, now above, 80 below).
   One line: `Math.min(ppm, 80, ...)` in `floorSheet`, `world/ground.js`. I recommend it.
2. The old preview pages (`preview.html`, `-main`, `-people`, `-town`, `-vehicles`) are not part of the game. The lab replaces them, but notes and tools still name them, so I left them.

## What others should do
- **Gameplay, `src/game/yard.js`**: `refill()` builds three wrecks at once: 336 ms in one frame when the yard opens, 280 ms of the start (both 2.5 times slowed down). One stand a frame, or only when its tarp comes off.
- **Gameplay, `src/game/town.js`**: a building is made in the frame its site ends (60 to 170 ms). The models are kept once made, so calling its factory once while the site stands (3.5 s) takes the block out of play.
- **gameplay-town**: new cars and people sleep and share wheels by themselves. Anything else that stands around several times: `crowd(mesh)`. Never `frustumCulled = false`: use `rowSeen`. I changed one thing in `leak.js` before your message: `rowSeen(m)` in two places.
- **Lab**: the diner fails its budgets at all five levels (13 lines). It did so before my work; its budget or its models need a decision.

## Only a phone can tell
Dev tool, Perf tab, card **This view**: "Measure 8 s" writes one line, "Savings off / on" two lines to compare, "Copy" takes them along.
- Whether it stays cool, and whether the frame rate holds with traffic in it.
- Whether the 16 bit shadow map looks right on the iPhone. It does in WebKit on this Mac.
- The real start time: my 2.5 times slow-down is a guess at an iPhone 13.

## Checks
- `gameplay-check` part 1/2: 515 ok, 0 failed. **Part 2/2: 728 ok, 1 failed**: `pitLevels`, level 4 of Quick-Fit serves 2.0 cars a minute where 2.16 are asked for.
  It passes on asset-remake and fails on my branch every time, but my changes are not the cause. three names its objects with `Math.random`, and I create fewer objects, so the check gets other luck. With names taken from a separate
  row of numbers both versions give the same results in all ten levels of Quick-Fit and Pump & Go, down to the next random number. The check counts five or six cars in 150 s, so one car decides. Whoever owns it should count longer or give the names their own numbers.
- `asset-check`, everything: only the 13 budget lines of the diner fail, the same 13 as before my work. `selftest`: passed. `compare-old`: all identical. Production build works.
- `shapes.mjs`: 50 fingerprints (whole town, 21 cars in their states, buildings, people) the same before and after the faster building.
- WebKit (Search): starts, looks right, no errors in the console.

## Not verified
- Nothing on an iPhone. No flicker check by eye while moving; I compared still moments only.
- Driving: the tow truck was out with its driver during my test, so I compared the driving zoom, not a real drive.
