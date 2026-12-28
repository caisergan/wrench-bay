STATUS: DONE

# Role `ui`, task 2: every other panel, board and label

Branch `mc/agent-ui-5916746169524296`, one session. Pictures old | new: `docs/asset-remake/img/ui2-board.jpg`, `ui2-labels.jpg` (tags, labels, pay dock), `ui2-moments.jpg`,
`ui2-moments2.jpg` (garage complete, ferry), `ui2-map.jpg`, `ui2-fame.jpg`, `ui2-menus.jpg` (shop, pause, welcome back), `ui2-sheets.jpg` (Pro Gear, Academy), `ui2-icons.jpg`.

## Built
- **Upgrades board**: same layout, new material. Tabs are index tabs of the paper, cards are cardbacks with a picture in a blister, the keys are the moulded hold keys. After a purchase the
  card turns green and gets a big stamp, with more confetti than before.
- **Pay dock**: the amount left stands above the bar instead of on it, so it can be read at any fill. Paid: a big "Bought!" stamp.
- **World labels**: pad tags are price tags (gold rim = you can pay it), tills, stopwatch timers, stars, rescue call, faces, stock, notes. Banner as printed tape, fame level and "Perfect!" as big stickers.
- **Town map**: a printed sheet with creases, streets, plots by state, pins, guide flag and compass; an index of all places below.
- **Fame**: the level in the head, a road of the next levels with pictures, the collection wall with the six classics (dark outline until restored).
- **Shop, Pause, Pro Gear, Academy, welcome back, garage complete, ferry**.
- **Icons**: the 42 old line drawings that something uses are redrawn in the toy family; two that nobody used (`boat`, `heart`) are gone.
- **Pictures**: 34 baked from today's models (380 KB): cars, classics, crew, managers, shelves, coffee cart, billboard. Used on the board, in the pay dock, Fame, Academy, welcome back and "New in town".
- `ui.css` went from 854 to about 140 lines; every piece has its own file.

## Changed behaviour (please check that you agree)
- **Pro Gear, Academy, Shop and "Double" in welcome back are now bought with a hold**, like the board; before they were taps. The brief says "same controls", but the user's own rule is that menu purchases are a hold and never a tap. I followed the user's rule.
- On the map, an upgrade you can pay now also moves to the top of the list. Before only new buildings did.
- The map is drawn 1.26 times taller than to scale, so the pins have room.

## Checked in the browser
| What | Result |
|---|---|
| Board: 80 ms tap, 300 ms, full hold | $0, $0, $650 spent and the engine shelf built; the next card slides in |
| Pad: Car Wash level 3 | locked dock at fame 8, then 115,405 -> 85,405 and level 3 |
| Pro Gear: 120 ms, full hold | $0, then $24,000 and level 2 -> 3 |
| Academy: full hold | $40,000, Spray Bay manager hired |
| Shop: 80 ms, full hold, second pack | 406, 391, 381 gems; the income boost runs |
| Map guide, Missions over the open board, claim, Esc three times | flag on the pin and pointer in the world; 10 gems; closes Missions, opens Pause, resumes |
| 12 panels at 375x667 and 1280x800 | all fit, no text cut off, nothing below 11 px. At 430x932 looked at one by one |
| Centring | map 0 of 99 off, board rows 0.7 px at most. Raised on purpose: text above a bar, HUD icons above their name plate. Plan ticks looked at 2 times enlarged: centred |
| Cost of 10 bubbles and 12 tags, all changing every step, on the Mac | best 0.43 to 0.45 ms, median 0.45 to 0.48; before 0.42 and 0.44 to 0.46. Same within the noise |
| `gameplay-check` places, goals, missions | 295 ok, 0 failed |
| Production build | passes; the old warning about `hireManager` is fixed |
| Developer tool | opens and looks as before |

"Script error." in the console comes from the browser tool (also on a page without the game). No page error in any of the 12 panels.

## Not verified
- Nothing on an iPhone: no notch, no touch feel, no frame time. The cost above leaves out painting. All holds were scripted pointer events.
- The boards were seen for Wrench Bay and the Spray Bay. The Platinum Club has none yet.
- The collection wall was seen with classics put into the save by hand, not with a real restoration.
- After the last changes to the pointers (colours, text size) and the mission picture size I looked at them once at 430x932 only.

## Needed from others
- **Lead**: bake the pictures again after `cars-town`, `cars-classics` and `world2` (one command, `src/ui/pics/README.md`). Town cars, classics, three shelves, coffee cart and billboard are photographs of the **old** models, because those are what the game shows today.
- **world-home, world-main, vehicles**: when a building is new, take `wait` out of its line in `src/ui/pics/shots.js` and bake. Until then the map shows its icon.
- **gameplay (salvage yard, showroom)**: the collection wall reads `state.town.classics` and shows itself once `PROPERTIES.junkyard.soon` is gone or one classic is owned. It redraws on `project:changed`. `openFame`, `T.classics()` and all class names of the HUD are unchanged.
