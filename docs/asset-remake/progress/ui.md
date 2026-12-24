# Role `ui`: progress and hand-off

Tasks 1 and 2 are done: `../reports/ui.md`, `../reports/ui2.md`. Nothing is half-done.

## What is left (small, each waits for another task)
1. **Pictures** when models change: `node src/ui/pics/bake.mjs http://127.0.0.1:<port>`, open the printed link once. Needed after `cars-town`, `cars-club`,
   `cars-classics` (Fame panel, collection wall, "New in town"), `world2` (battery, engine and paint shelves, coffee cart, billboard).
2. **Buildings**: 13 lines in `src/ui/pics/shots.js` carry `wait: '<task>'` (12 places on the map and the spray booth). When the model is in: take the
   word away, look at it in `studio.html?only=all`, bake. The map's card and the Fame panel then use `b-<place>` by themselves.
3. `src/dev/dev.css` still uses the old look and the old colour names; `ui.css` keeps those names, `.ph-icon`, `.x-btn`, `.pips` and `pulse` for it.

## Where things are (`src/ui`)
| File | What |
|---|---|
| `theme.css`, `kit.js` | the system: tokens, sticker, key, hold key, bar, card, blister, panel; `paintHold`, `bindHold`, `burst`, `popWord`, `confettiHtml` |
| `board.css`, `board.js` | Upgrades board; `.bst` rows, `.bc` cards and `.bd-head` are shared with the sheets |
| `labels.css`, `job.css` | world labels; the job bubble |
| `dock.css` | pay dock |
| `moments.css` | banner, fame level, Perfect!, confetti |
| `map.css`, `fame.css`, `menus.css`, `panels.css` | town map; Fame; shop, pause, welcome, complete, ferry, Pro Gear, Academy; Missions |
| `icons-toy.js`, `icons-things.js`, `icons-job.js` | the icon family; `icons.js` puts them together and centres them (`LOW`) |
| `ui.css` | page, joystick, backdrop, stacking, edge pointers |

## Decisions
- One meaning per colour: teal = do it, claim, progress; coral = needs you, spend, close; gold = reward, fame, VIP, can afford.
- Cream rim on a world label = something for you to do there; no rim = information.
- **Every purchase in a menu is a hold** (board, Pro Gear, Academy, Shop, "Double" in welcome back). Free keys stay taps.
- Card or tag turns gold = you can pay it now. Pictures in cards never move.
- Icons for ideas and small sizes, photographs for things (crew, shelves, cars). Buildings are icons until their models are new.

## Tools
`docs/asset-remake/ui/drive.js`, in the page: `const d = await import('/docs/asset-remake/ui/drive.js')`, then `d.show('map')` (build boost spray map fame shop pause
pro academy welcome ferry gdone missions level perfect), `d.hold(key)`, `d.cash(n)`, `d.labels()` (all world labels in all states), `d.dock('buy' | 'up' |
'broke' | 'lock' | 'pic')`, `d.overflow()` (cut-off text), `d.cost()`. Centring: `centre-check.js`, `report({ root })`.

## Traps
- **Sound (user rule): tabs make no sound.** `wrench-bay-sound` = `off` is set on 127.0.0.1:5225 and :5209.
- "Script error." in the console comes from the browser tool itself, whenever its script uses `await`, also on a page without the game.
- The Upgrades board only opens under a walking player: `d.show('build')` walks there.
- A panel that is drawn again under a finger breaks a hold: build rows once, then only paint them.
- Never write into `src/` while the picture studio is open: Vite loads the page again (`bake.mjs` therefore saves everything at the end).
- Short class names clash: grep all css files first.
