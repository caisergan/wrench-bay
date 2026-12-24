# Role `ui`, task 2: every other panel, board and label

Port 5225. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), `../progress/ui.md` (hand-off: order, decisions, traps) and `../reports/ui.md`, then the `ui.css` rules and the JS of the piece you are working on. Pages: `docs/asset-remake/ui/parts.html`, `icons.html`.

**The user approved the style** (HUD, Missions, title, job bubble) and said about the Upgrades board: "is this the new interface? Fix the ticks, apart from that it is good". So: **its layout stays**, it gets the new material.

**You own**: `src/ui/*` except `audio.js`. Read-only: everything else. Another agent works on `src/game` (salvage yard, showroom) and may add a line or two in `panels-town.js`: keep function names and class names other code reads.

## Order (one commit each)
1. **Upgrades board** (`board.js`): cardbacks, hold keys, chips; plan strip, Build and Boosts tabs; "can afford", locked, bought; the big moment after a purchase stays big.
2. **Pay dock, pad tags** (`.wl-tag`), **labels** (`station`, `till`, `timer`, `stars`, `call`, `emote`, `max`, `info`, float texts, cash toast), banners ("Grand Lounge!", fame level).
3. **Map**: a printed town map as it comes folded in the box: streets, plots, pins, guide, the states yours / for sale / locked / "Soon"; list below. **Fame** with the collection wall (six classics, outline until restored) and what the next levels bring.
4. **Shop, Pause** (sound, vibration, view), **Pro Gear, Academy**, welcome back, garage complete, ferry, "New in town".
5. **Icons**: the old line drawings still in `icons.js` that anything uses, in the family of `icons-toy.js`; delete what nobody uses.
6. **Pictures** (`src/ui/pics/`): bake again with the new models that exist now (lift, all six cars, mechanic, valet, stations) and use them where a picture says more than an icon. Buildings follow when the world agents are done: keep it one command, and an icon until then.
7. Clean-up: `ui.css` keeps nothing of the old look.

## Rules
Same information, same controls, same events. Every decision in DESIGN.md section 6 and in `progress/ui.md` stays: hold to buy, still pictures in cards, names on tags only up close, one meaning per colour, big feedback for purchases, no interface for earnings made while away. Touch targets 44 px, one thumb, safe
areas. Text that a player must read quickly is at least 13 px, everything at least 11 px. No layout read per frame in labels.

## Check
Each piece at 430x932, 375x667 and 1280x800, with the longest numbers and texts; `centre-check.js` for everything you touch, and look at ticks and badges enlarged. In the game: buy on the board and at a pad, buy a Pro Gear level, hire a manager, set a guide on the map, claim fame, panels on top of each other, Esc. Script and layout cost
of 10 bubbles and 12 tags against before. `node tools/gameplay-check/run.mjs places goals missions` and a build. Pictures old | new per piece, `../img/ui2-*.jpg`, 200 KB at most. Hand off after 3 if the context asks for it.
