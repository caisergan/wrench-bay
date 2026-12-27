STATUS: BLOCKED (built and checked without a picture; nobody has seen it in the game yet: a game tab needs 2.5 GB of free disk, there are 2.16)

# G5c, third session: fishing closed, the time trial

Branch `mc/agent-world-2971029662677688`, not pushed. Part 1 (cat, fishing) is merged (ea426c3), its report: `gameplay-5c-2.md`. How the time trial works: TOWN.md 4.21.

## What is there
- **The start** on Main Street beside the showroom: arch, painted box, board. Stop in the box with the tow truck or a finished classic: three lamps, green. Driving through never holds anybody.
- **One lap round the four streets**, 258 m; the next begins at once. Best time, medal and ghost for every vehicle, a small prize for the best medal of the day.
- **What one learns is pace.** Every clean gate lets the car run 0.4 m/s faster (five steps, the notes rise); a cone, a missed gate or a bump costs a step. Pushing the stick with the green light is a quick start.
- **Harbor Street has no gates.** The first version had four there, and customers' cars, which use both lanes, were often in them. Now overtaking a car there without touching it counts like a gate.
- **No text**: the lamps run and the box glows when somebody comes near with the right vehicle; the first three starts show the white stick.

## Measured
Thumbs of a script with the game's own handling, not people. First truck (8.6 m/s), without traffic, middle of 12 drives (`trialRules`):

| | first lap | later laps | clean gates of 13 | medal |
|---|---|---|---|---|
| knows the way | 25.3 s | 24.5 s | 11 | gold (25.8) |
| newcomer, sees 13 m ahead, 0.26 s late | 27.0 s | 26.4 s | 8 | silver (28.9) |
| does not care for the gates | 29.1 s | 29.1 s | 4 | bronze (32.8) |
| sleepy | 32.4 s | 32.2 s | 4 | bronze |

- In the real town, second truck: 19.8, 19.7 and 19.1 s (silver, silver, gold), restored classic 23.7 and 23.4 s (gold).
- The medal times fit all four speeds tried (both trucks, the fully tuned truck, a classic).
- Worked out for a phone (`trialSeen`): the car never leaves the picture; a gate is seen 1.1 to 3.0 s before one is there.
- The ghost is at most 0.56 m from where the car was; all seven together stay under 3.7 KB.
- Jobs green: `trialRules`, `trialLap`, `trialLeave`, `trialReload`, `trialSeen`; the middle three also with seeds 1 to 3, before the last tuning. Of the old ones only these were run: `openings`, `specialRules`, `driveRules`, `passHook`, `passHook2`, `dispatcher`, `projectGt`, `fishLeave`, `catComes`, `saves`: green. The build works.
- `folk1` was red on one of four sets here (seed 0) and on one of four in `asset-remake` without this work (seed 2).

## Not seen, not done: what has to be looked at in the game
Tool: `tools/gameplay-check/browser/page-trial.mjs` (never run yet). 430 x 932, `?autoplay&save=trial`, port 5214.
1. The start: does the arch stand right, is its post off the people's way, are lamps, box and line readable, does the board stand on its posts and clear of the academy?
2. The camera: it draws back to 1.4 to 1.62 (ordinary driving 1.15). Is the car too small, is the swing into the bends calm?
3. Gates: are they readable at speed, do cones on the kerb look right, does a knocked cone fly the right way?
4. The ghost: does it hide the road (opacity 0.55), does it come out of the player's car cleanly, does it lie right in the bends?
5. The time over the roof, its medal colours, the white stick to the left, confetti at the arch, the dust.
6. Flicker: line, box and gate lines lie 3 to 4 cm above the road.
7. **Is it a joy?** Twenty laps by hand in three vehicles. Medal times and pace come from a script's thumb and will need a person's.
8. Draw calls and frame time with the wider picture; sound order (tabs are silent).
Then the film `/tmp/wb-assets/g5c-trial.mp4` and the pictures `../pictures/g5c-trial-*.jpg`: neither exists.

## Decisions to know
- **A lap is shorter than the brief's 35 to 45 s**: about 25 s in the first truck, 19 to 20 s in the second. The ring is no longer than that at these speeds. If it is too short, more way has to be found (the back lane), not slower cars.
- The clock runs from line to line and laps follow each other, so a second lap has a flying start.
- No `rightOfWay` here: it makes a car in front brake for whoever comes from behind. Instead people wait at the kerb; `trial.js` puts its question before `ctx.walkers.clear` while a lap runs. No file of the other agent was changed.
- Lines outside my files: `specials.js` one condition, `features.js` one import, `state.js` one entry, `ui.css` the stick and the lap time.
- The lap stays on x -50 to 50 and off the ferry's square; the bend at the ferry is taken on its inside. Where the waiting lane will lie I do not know.
