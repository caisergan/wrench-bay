STATUS: MERGE POINT (steps 1 and 2; step 3, shoppers, waits for the lead)

# G4c: golden wrenches and gulls

## 1. Golden wrenches
- **Sixteen places, all new positions.** Of the old ones, w13 lay inside the wreck rack and w15 behind the diner's wall once the town is built. Now each wrench lies on or against something that stands there in every state of the town: oil drums, the painter's table, the empty bicycle stand, crates, the club's hedge, the fountain's rim, a bench, a box of fish, a coil of rope, the grass by the tunnel, behind Quick-Fit, somebody's luggage, between the wrecks, the lid of the skip, the diner's terrace, a bush. 12 at the harbour, 4 on Main Street. The ids are the old ones.
- **It lies, it no longer hovers and turns** (real-world logic). A glint every 3 to 5 s, two soft notes within 5 m, the cat; nothing else.
- **The find**: he bends down, holds it up for 1.5 s, puts it away; a push of the stick ends it at once, full hands: into the pocket. Toast "Golden wrench 3/16", 3 gems, fame. Saved the moment he takes it.
- **The sixteenth**: confetti, 30 gems, his cap goes up and comes down golden. For good (`state.goldCap`), also on the ferry; it goes with the little fish and glints now and then, because from the game's height gold looks much like his mustard cap. The next town hides sixteen again.
## 2. Gulls
At most eight, on rail, piles, posts and a few roofs. Up one after the other, against the wind of the day; more gliding than flapping; the shadow stays below. One sits by the fisherman's bucket. `ctx.gulls.follow(object3d)` is ready for the ferry.
**Not as in the brief**: none sits on a boat, because the boats bob in the shader and it would float above them.

## Checked
| What | Result |
|---|---|
| findsPlaces, findsPlaces2: lies on something, reachable, seen by the camera, off roads, bays, pads, fishing, trial; six states | green |
| findsHour1 to 6: an hour of traffic | green; nearest car 0.6 m from the wrench behind the club's hedge, 1.1 m or more elsewhere |
| findsTake, findsRules, findsReload | green |
| gullsPerch, gullsHour1 to 4 (half an hour along the quay, **not a full one**), gullsScare | green; under 0.1 ms a frame in Node |
| fishLeave, fishBucket, trialReload, saves, guide; sound names; production build | green |
| catPlayer ("it sleeps on the warm bonnet") | **red by chance, before my work too**: seeds 5 to 10, 4 of 6 red with it and 4 of 6 without; seeds 1 to 4, 3 red with it, 2 without. Not repaired |
Seen in the page: all sixteen in the empty and in the built town, the find and the cap frame by frame, gulls sitting, rising, landing.

## Not checked
The whole suite and the street jobs (new random numbers may turn one red), a phone's frame rate, how the three new sounds are to the ear (made of existing pieces, tabs are silent), the toast and the row in the Fame panel by eye (the text is checked in Node only).

## Files outside my list
`models/world/town-props.js`, `models/critters.js`, `models/people/person.js` (`setHat`), `models/world/keep.js`, `harbour.js` (nothing keeps clear of wrenches any more; solid boxes unchanged), `core/state.js` (`goldCap`), `core/platform.js`, `audio/sounds.js`, `dev/actions.js`, `features.js`, one comment in `ui/panels-town.js`, `tools/sound/names.mjs`.

Picture `../pictures/g4c-wrenches.jpg`, film `/tmp/wb-assets/g4c.mp4` (26 s, silent, 1.8 MB; copy in `wb-assets-keep`).
