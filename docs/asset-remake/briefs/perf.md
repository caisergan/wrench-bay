# Role `perf`: the new world runs cooler than the old one

Port 5214. Read `common.md`, `docs/performance.md` (what was done, the dev tool's Perf tab, measuring recipes and traps), `src/core/engine.js`, `src/core/perf.js`, the numbers in `../reports/world-main.md`, `world-streets.md`, `world-club.md`.

**Why**: the user's iPhone 13 got hot within minutes with the *old* game. The remake has new models everywhere, five of six town views draw more calls than before, the diner alone 183. More is coming (traffic, people on the pavements). Before it does, the room for it has to be made. **Goal: every view of the new game costs less than the same view of the old one**, and nobody sees a difference.

**You own**: `src/models/*` except what a running role holds (your start message), `src/core/engine.js`, `src/core/perf.js`, `src/models/world/*`, `docs/performance.md`, new tools in `tools/perf/`. **Not** `src/game`, `src/ui`, `src/config*`: write down what should change there, with numbers.

## 1. Measure first, one script, one table
`tools/perf/views.mjs` (headless Chrome through the installed browser, or the page itself driven by one tab: choose what gives steady numbers; the whole run about a minute): old game (http://127.0.0.1:5209) and new (your port), same save, 430x932 at pixel ratio 3, twelve views: garage empty and at its busiest, lounge, wash, spray bay, tow shed, diner level 5, yard, showroom, club full, harbour, a street corner.
Per view: draw calls and triangles (picture and shadow pass apart), programs, textures and their memory, geometry memory, JavaScript per frame (median and worst of 300 frames), GPU time if the browser tells it, overdraw as a picture for the three worst.
On this Mac the clock says little (noise, M5): counts are the measure, time only A/B in one page.
## 2. Then the big ones, in order of gain
Look for: meshes that can share one draw call (same material, never moved: whole buildings, street furniture, plants, people parked at a desk), instances for what repeats (wheels, plants, lamps, cars' wheels), shadow casters that throw no shadow anybody sees, objects that are drawn outside the picture, materials and programs that differ by nothing, canvases larger than their picture on the screen, transparent layers on top of each other (glass roofs, floor glow, labels), things that update while nobody can see them.
Every change must leave the picture as it is: compare before and after, pixel by pixel at a frozen moment (at most a handful of changed pixels, say which), or it is a decision for the lead.
## 3. Loading
Time from tapping the icon to the first picture and to playing, size of the bundle by part (`models`, `audio`, pictures), what is loaded late, what blocks a frame for more than 50 ms while building the world (the moment a building opens too). The bundle is 8.2 MB, 4.7 of it sound.
## 4. Old code out
What nothing calls any more in `src/models` (the front files in `src/models/*.js`, preview pages, `legacy` paths in `cars.js` and `cars/build.js`). List it with proof, take out what is certain, keep the names other files import.

## Rules
- One game tab at a time, closed after each measurement; two only for the direct old / new pictures, for seconds. `df -h` before each. At most 2 Node processes.
- Small commits, one idea each, the table's line before and after in the message.
- Checks after each block: `tools/asset-check/run.mjs` for the types you touched, `selftest.mjs`, `compare-old.mjs`, `gameplay-check --part 1/2` and `2/2` once at the end, build.
- No iPhone build: the lead does the device with the user. Prepare it: a page `?perf` or the dev tool's tab that shows the table's numbers on the phone and lets the user read off one line.
Report `../reports/perf.md`: table old / new before / new after, what was done, what others should do, what only a phone can tell.
