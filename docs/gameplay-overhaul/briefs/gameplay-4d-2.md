# Role `gameplay`, G4d second part: setting sail

A fresh session (`gameplay-sail`), port 5217, receiver 5317, worktree `mc-agent-gameplay-1564524633482209`. Part 1 (the ferry comes and goes) is merged (92e9c4f) and looks very good. Read `docs/asset-remake/briefs/common.md`, **`gameplay-4d.md` part 2 (the task, the rules, the checks)**, `../progress/gameplay-4d.md` (files, decisions, "For part 2", traps), `../reports/gameplay-4d.md`, TOWN.md 4.15, then `src/game/ferry.js`, `town.js` (ticket, `sail`, `refreshBoarding`), the ferry's window in `src/ui`, `nextShop()` in `core/state.js`.
**You own** `ferry*.js`, the ferry's lines in `town.js`, `config.town.js`, `ui`, the models of ship and terminal, `checks/ferry*.mjs`. **Not yours**: `traffic.js`, `passing.js`, `cars.js`, `crossing.js`, `room.js`, `dispatcher.js`, `specials.js` (agent `gameplay-street`), `gas.js`, `cat*.js`, `towing.js`, `vehicles.js` (agent on port 5214): one line at most, named in the report.

## First, three small things the lead saw in the film of part 1
1. The two cars in the lane are the same model in the same colour, in the film as well: never two alike side by side (another type, else another colour).
2. While the ship turns before the quay, it leaves the picture for some seconds when the player is at the ticket window (x about 55 to 57), just when it is finest. Lead the camera over so that its stern stays in the picture, or let it turn farther east.
3. The deck of the ship is empty between the turns' two cars and the wheelhouse is seen from above all the time: if it costs nothing, some life on it (the helmsman at his wheel, a deckhand with the rope at the bollard).
## Then part 2 of `gameplay-4d.md`: setting sail
It is the moment the player worked three hours for. Take the time to make it fine: plan the 10 to 14 seconds as shots on paper first (`../progress/gameplay-4d.md`), then build, then look at every second of it in the page at 430x932 and at 1280x800.
- What it has to say without words: *this is all mine, and now something bigger.* He stands at the stern beside his truck (and the cat, if he has it), the town he built gets smaller, the places he bought light up one after the other, people wave.
- And the arrival: the same ship comes in at the next town, ramp down, he drives or walks off, the name of the town, "x3". The new town begins with the garage alone (the harbour is closed there at the start): find an honest way for that (for example he drives off the ferry and the picture goes with him to his new, empty garage).
- Everything skippable, nothing lost when the app is closed in the middle, no frame over 50 ms on this Mac while it runs.
## End
`STATUS: MERGE POINT` with a film of the sailing (`/tmp/wb-assets/g4d-sail.mp4`, silent, under 8 MB, copy to `wb-assets-keep/wb-assets/`) and a sheet `../pictures/g4d-sail.jpg`. Checks: `ferry*`, `saves`, `town`, `guide`, `leaks`, one tour through two towns; the whole suite runs at the lead's. Two processes at most with `nice -n 10`, one silent tab, closed after each look. Hand off at 55 %. Never push.
