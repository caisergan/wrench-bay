# world-streets: progress

## Baseline (world alone, 430 x 932, `snap.js cost()`: calls, triangles, shadow calls, shadow triangles)
Save A = `jump('garage', {}, {districts:['harbor','main']})` (every lot empty), views `STREETS` in `world/tools/snap.js`. Pictures: /tmp/ws-shots/{old,before}-<view>.jpg (port 5209 / this branch before the work).

| view | old game (5209) | before this work |
|---|---|---|
| paintlot | 42, 49578, 55, 80216 | 42, 37806, 50, 66629 |
| quay | 92, 51674, 91, 103944 | 97, 85979, 80, 72363 |
| viplot | 48, 50798, 61, 72304 | 44, 39236, 53, 58504 |
| east | 57, 49054, 37, 54404 | 56, 43374, 34, 51602 |
| park | 60, 72174, 93, 105596 | 60, 79895, 84, 77259 |
| junklot | 48, 70538, 39, 77380 | 49, 60019, 38, 70301 |
| showlot | 48, 58358, 51, 84824 | 47, 47450, 47, 72984 |
| academy | 46, 38010, 61, 94068 | 43, 34756, 54, 66931 |
| west | 50, 50152, 28, 52048 | 49, 44526, 28, 50398 |
| nw | 34, 39798, 18, 51052 | 37, 37970, 20, 51308 |
| ne | 30, 30156, 21, 52996 | 32, 28690, 21, 49143 |
| sw | 49, 42698, 24, 49512 | 48, 37732, 22, 39034 |
| se | 61, 46484, 29, 51340 | 58, 41436, 26, 46718 |
| lane | 123, 77162, 92, 110008 | 121, 108966, 83, 74310 |
| lanew | 48, 70706, 60, 86484 | 50, 59697, 56, 72821 |
| dinerlot | 68, 57086, 84, 109312 | 63, 77740, 76, 80927 |
| pier | 69, 43948, 83, 97768 | 77, 75190, 77, 68434 |

Save B = `jump('late', {tow:2,wash:2,lounge:2,paint:1,vip:1,junkyard:1,showroom:1,diner:3,gas:3,quickfit:3})`

| view | old game | before |
|---|---|---|
| paintlot | 153, 110748, 128, 156452 | 143, 88002, 158, 109443 |
| quay | 93, 55110, 121, 156092 | 107, 93315, 137, 101174 |
| viplot | 38, 50726, 58, 78664 | 49, 49393, 62, 61236 |
| east | 54, 43302, 33, 60728 | 63, 45793, 38, 53436 |
| park | 91, 71642, 90, 135244 | 78, 91411, 109, 85846 |
| junklot | 141, 124676, 117, 149160 | 152, 113577, 143, 109750 |
| showlot | 67, 54834, 50, 91912 | 56, 50768, 60, 76048 |
| academy | 45, 36530, 62, 106732 | 48, 37476, 69, 73124 |
| yard | 59, 81264, 97, 138960 | 75, 70646, 129, 99409 |
| showroom | 63, 53780, 28, 75480 | 53, 45222, 31, 66650 |
| diner | 53, 51062, 85, 135260 | 56, 70868, 115, 80561 |
| gas | 49, 70612, 100, 128132 | 58, 61171, 116, 89843 |
| quickfit | 58, 49224, 33, 62808 | 69, 49391, 37, 56192 |
| ferry | 60, 40572, 29, 57348 | 67, 44023, 33, 49775 |
| pier | 72, 47388, 110, 146264 | 85, 82090, 125, 93524 |
| lane | 124, 76682, 142, 183816 | 147, 116410, 187, 119723 |

Finding: about 30 calls of every view are the static world (8 textured ground kinds, 15 flat paint / terrain / glow chunks, 7 casting chunks).

## State (second session, 2026-12-25): all parts done, see `../reports/world-streets.md`
Order of files: `world/town-kit.js` (material, builder), `streets.js`, `keep.js`, `street-props.js`, `street-life.js`, `terrain.js`, `boats.js`, `water.js`, `harbour.js`, `backdrop.js`, `lots.js`; checks in `lab/ground.js`.

Possible next steps: triangles at quay and pier (1.63x and 1.68x of the old game), costs with every place bought (save B), a look at the wide browser view, fillers into the shared layers.

Traps
- A shape lands in the square of its ORIGIN. Long things given in world coordinates (kerbs, lines, walls) must be cut or moved to their middle, or one mesh spans the town and is never culled.
- Hidden casters in S must lie 4 mm inside and may not bridge gaps: they show up as black blocks.
- Any source edit reloads the running game: do not edit while a script drives.
- `snap.js`: `look(tag, views)` = pictures and costs, `cost(keys)`, `calls(view)`, `census(view)`. The bridge gives up after 30 s: start long drives in the background and poll a log.
- The tow truck only hooks when it comes from behind and stops ahead of the car with its heading (yaw 1.57 on the quay).
