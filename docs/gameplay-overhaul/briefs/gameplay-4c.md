# Role `gameplay`, G4c: golden wrenches, gulls, shoppers

Port 5214, receiver 5314. A part of town life (`gameplay-4b.md`) that can be built while another agent (port 5217) finishes the standstill fix and then builds the **ferry**. Read `docs/asset-remake/briefs/common.md`, TOWN.md 4.10 (golden wrenches), 4.19 to 4.21 (cat, fishing, time trial: they are your neighbours), "Traps" in `../progress/gameplay-town.md` and `../progress/gameplay-5c.md`.
**You own** new files `src/game/wrenches.js`, `src/game/gulls.js`, `checks/finds.mjs`, `checks/gulls.mjs`, your blocks in the configs, `src/game/fishing.js`, `trial*.js`, `cat*.js`; from step 3 on `src/game/gas.js` and the people of Pump & Go. **Not yours now**: `cars.js`, `traffic.js`, `passing.js`, `player.js`, `vehicles.js`, `pedestrians.js`, `walker.js`, `room.js`, `dispatcher.js` (one line at most, named in the report).

## 1. Sixteen golden wrenches
Nothing hands them out today. What exists: `TOWN.wrenches` (places `w01` to `w16`, `d` = district that has to be open), `M.createGoldenWrench`, `state.town.wrenches`, the row in `ui/panels-town.js`, `playerLook({ goldCap: true })`, `cat.tell` (the cat looks towards the nearest one), `wrench:found { count, total }`, sounds in `docs/sound-overhaul/briefs/sound-4.md`.
- **The places were chosen before the town was rebuilt.** Test every one: can the player walk there, does something stand in it, is it seen from the game's camera when he is near (never behind a wall or under a roof for good), is it off the ways of cars and queues, off the lap of the time trial, off the fishing? Move those that fail. Hidden means: not on a way he walks anyway, but one who looks around sees a glint. Spread them, and let every district have one that is easy and one that makes him smile (the end of the pier, between the wrecks, behind the club's hedge, on the diner's terrace).
- Never a pin, an arrow or a list of places. A glint every few seconds, a soft sound when near. The cat stays the only hint.
- **Finding one is a moment**: he picks it up, holds it up, short, not in the way when a car is on the lift; toast "Golden wrench 3/16", gems and fame as in the config. The sixteenth: the golden cap for good, bigger moment. Cap and the little fish of the fishing (4.20) go together.
- Saved at once; an old save with some of them keeps them; the ferry to the next town: read what 4.10 and `state.js` say, keep it.
## 2. Gulls
`M.createSeagull` (`src/models/critters.js`), join the meshes with `crowd()` (`src/models/crowd.js`).
- They sit on the quay rail, bollards, boats, a few roofs; look about, hop aside, preen. Take off when somebody comes near, honks or drives by fast, circle, land somewhere free again. Never two in one place, never on something that moves away under them, never through a wall or a roof.
- Real: they rise against the wind of the day, one after the other, not as one; glide more than they flap; the shadow stays on the ground below.
- One likes the fisherman's bucket and sits on a post nearby as long as fish are in it. It takes nothing.
- The other agent's ferry comes later: offer `gulls.follow(object3d)` for one that sails along behind it.
- Cheap: at most 8 in all, only near the picture, one shared mesh; 0.1 ms a frame.
## 3. Pump & Go, after the lead says that the standstill fix is merged
Shoppers at the fruit stand (level 5) and the driver who strolls to the kiosk and comes back with a bag: `../progress/gameplay-town.md`, "Next, in this order", number 1. The wash bay only if it costs less than an hour.
## Check
Wrenches: every place reachable on foot with the real obstacles, seen from the camera, not in a car's way (heat map of an hour of traffic), found once, saved, reloaded in every state, all sixteen. Gulls: an hour without one inside anything, take-off and landing, none in the fishing water while somebody fishes. Compare the street jobs with 31824c3 only if one goes red: new `Math.random()` changes the dice. Look at all sixteen places in the game at 430x932: a sheet of 16 pictures `../pictures/g4c-wrenches.jpg`; the lead looks at each one. Film `/tmp/wb-assets/g4c.mp4` (silent, under 6 MB), copy to `wrench-bay-worktrees/wb-assets-keep/wb-assets/`.
The whole suite runs on the merged state by the lead. Two processes with `nice -n 10`, one silent tab; wait under 3 GB of free disk, stop under 1.5 GB. Report `../reports/gameplay-4c.md`, end with `STATUS: MERGE POINT` after steps 1 and 2.
