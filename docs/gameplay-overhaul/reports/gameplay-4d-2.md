STATUS: MERGE POINT (part 2: setting sail)

# G4d: the ferry, part 2: setting sail

He says "Set sail!", the ferry comes for him, his own people bring his truck (the cat on it) and his dearest classic onto the deck and line up along the quay. He walks up the ramp or drives aboard. Then 14 s in one picture without a cut: past him, truck and cat at the stern to the waving crew; the ship turns, the sun sets, the places he bought light up one after the other, each a note higher, the garage last; the town gets small; mist. In the mist the next town is built. Morning, its name, "Everything pays x3", down the ramp in his truck, into the corner beside the garage, tarpaulin over it, and the stick is his. How it works: TOWN.md 4.15.

**First the three small things**: never two cars of one kind side by side; the stern stays in the picture through the whole turn (player at x 56.6); a deckhand with the ropes. No helmsman: from above the roof hides him.

## Decisions for the lead to look at
- **The truck comes along** and waits under the tarpaulin that covers a truck beside every new garage already. No price and no rule changed: the first tow purchase there still says "Tow Truck", costs the same and starts at level 1, also for somebody who arrives with the heavy wrecker. If that jars, call it "Tow Shed" from the second town on.
- One classic is on the deck (the dearest in the showroom); the others follow as before, unseen.
- The day passes during the voyage, so the change of town is a night at sea.
- The sign on the new garage still says "Wrench Bay": it is part of the model.
- The window opens 1.5 s after the payment, after the confetti.

## Checked
| What | Result |
|---|---|
| new: ferrySail (two towns), ferrySailTruck, Leave, Reload (ten moments), Skip | 89 ok |
| ferryTurns1 to 4, ferryBlocked, ferryReload, ferryWay | 111 ok |
| saves, goals, guide, guideTown, places, paintAndFerry (adapted: the town no longer changes at once), dispatcher, streets1, trafficTow, gullsHour1, catReload, findsReload, projectRules, specialRules, starReload | green |
| sound names, production build, asset-check `--type ferry` | no problem; its part "leaks" says "not run" |
| voyage and arrival on this Mac, 430 x 932 | 3.5 ms a frame on average, 523 draw calls at most |
| the frame in which the town changes | 44 to 51 ms (four runs) |
| other frames of the voyage over 50 ms | none to two a run (50 to 69 ms), at another second each time, nothing new on the graphics card in most of them |

Most of the ferryTurns / Blocked / Way runs, saves and goals were made before the last changes (lens in the wide view, confetti, a truck parked in view); the five new jobs were run again after them. The whole suite was not run: it runs at the lead's.
In the page: the whole way at 430 x 932 and at 1280 x 800, title, hint and window as well.

## Not checked, open
- **A real phone.** 523 draw calls at most (wide view: 798) against about 200 in the garage. If it is too much: fewer lamps, or no shadows after sunset.
- **The goal "no frame over 50 ms" is not quite met** (see the table). While he waits for the ferry single frames took up to 110 ms: the pictures of the voyage are loaded onto the graphics card then. In that test the rest of the town had never been drawn; for somebody who walked there it should be less, not measured.
- Truck parked at Quick-Fit with its nose to the west: nobody fetches it (it would block the visitors), he sails without it on the deck. Nose east, and both ways on the ferry square: tried by script, not looked at.
- Sounds: levels measured, not heard (test tabs are silent). Three new names: `sail-light`, `sail-home`, `sail-town`.
- Driving aboard himself: checked by script, not looked at in the page.

## Lines in files that are not mine
`core/engine.js` (`setCameraShot`, `gamePose`), `audio/sounds.js` (three names), `models/world/water.js` (one line: open sea beyond the cliffs, it was white there), `models/world/town-kit.js` (`cellOf`), `models/index.js`. None in the files of `gameplay-street` or the agent on 5214.

Film `/tmp/wb-assets/g4d-sail.mp4` (43 s, silent, 4.4 MB; also in `wb-assets-keep/wb-assets/`; made before the last change to trucks parked in view), picture `../pictures/g4d-sail.jpg`.
