# Role `gameplay`, G4d: the ferry

A fresh session (`gameplay-ferry`). Port 5217, receiver 5317, worktree `mc-agent-gameplay-1564524633482209`. Read `docs/asset-remake/briefs/common.md`, the rules at the end of `gameplay-4b.md`, the machine part of `gameplay-4b-2.md`, the traps in `../progress/gameplay-town.md`, TOWN.md 4.10, 4.15 and the ferry's rows, `src/models/vehicles/ferry.js` (head: local frame, `FERRY_DOCK`, `setRamp`), `src/models/world/ferry-terminal.js` (`setOpen` = the barrier's arm), in `src/game/town.js` the parts "the ticket is bought" / `sail` / `refreshBoarding`, then `src/game/traffic.js` (how a car lives on the street).

**Why**: the ferry is the goal of the whole game ($4M, about three hours). Today it is not in the harbour at all (`createFerry` has no caller) and buying the ticket opens a window. It has to be the finest thing in the harbour, seen every few minutes from the first minute the harbour is open, so that a player wants to be on it. And the moment he sails has to be worth three hours.

**You own** `src/game/ferry.js` (new), the ferry's lines in `town.js`, `traffic.js`, `pedestrians.js`, `config.town.js`, the models of ferry and terminal where something is missing, the ferry's window in `src/ui`, TOWN.md 4.15, `checks/ferry*.mjs`. Another agent (`gameplay-finds`, port 5214) owns `wrenches.js`, `gulls.js`, the shoppers with their bags: do not touch these.

## 1. The ferry that comes and goes (first commit, first merge point)
- A turn of about four minutes: about 100 s at the quay, the rest away. The real order of things: horn far off; it comes from the open water, slows down, turns, backs in stern first, wake and foam at the stern, touches softly (`ferry-in`); ramp down; barrier up; **first off, then on**: two cars and three or four people come off and go into the town by their own ways, then the ones who wait go aboard; barrier down, ramp up, horn, out, faster, gone. The station's board and clock may show the next one.
- Cars that go aboard come out of the street traffic and wait in a lane on the ferry square, one behind the other, nose to the barrier. Cars that come off join the street with the traffic's own giving way. People wait at the rail with luggage (one of them always a little early).
- What must hold: nobody on the ramp while it moves; no car through the barrier; nobody walks or drives on water; whoever is aboard moves with the ship, also when it rocks; a car that goes aboard is on the ship when it leaves and gone when it is out of sight. The player cannot fall between quay and ship, cannot be carried off by accident and cannot block it for ever: if he stands on the ramp, everything waits for him, politely (short horn after a while), and goes on when he leaves. The same for the tow truck, a classic, a customer's car.
- The square must stay free for: the ticket pad (`PROPERTIES.ferry.pad`), the terminal, golden wrench `w12` with the luggage it leans on (60.2, 23.1), the time trial's lap (Harbor Street x -50 to 50), fishing water (x -0.5 to 5, z 24.5 to 31), moorings, boats and buoys (look at `harbour.js`: move a boat if the way in needs it).
- Gull: `gulls.follow(object3d)` exists or will exist soon (`gameplay-finds`): call it behind `?.`.
- Cost: draw calls and milliseconds as TOWN.md 4.10 allows; nothing is computed when it is out of sight and nobody is near; no new model on the way in (build it with the harbour, or in idle steps).

## 2. Setting sail (second merge point)
- Ticket bought: big moment (as for every large purchase). The next ferry comes soon (at most 20 s), the window says plainly what comes along and what stays behind (it exists: keep its facts, look at its words and picture). "Not yet" keeps the ticket, the teal pad stays: as built.
- "Set sail": the player goes aboard **himself**, on foot or at the wheel of his own truck, together with what comes along (the cat with its bowl if he has it, the project car / showroom's classics on the deck if there are any: a few that fit, never cars inside each other). Barrier down, ramp up, horn. He may walk about on the deck.
- The way out, about 10 to 14 s, a touch skips it after 2 s: the camera lets the ship go and shows the town he has built, place by place with lights, people waving from the quay. Then a soft change to the next town: name of the town, "x3", and he steps off or stands in front of his new garage. No black hole longer than half a second, no loading stop (measure the longest frame).
- Closing the app in the middle never loses the ticket or the town: either he is still in the old town with the ticket or he is in the new one. Check with a reload at every stage.
- Real world: a small ship. It must not carry a whole town; the camera must never look through walls or at the edge of the world (look where the terrain ends).

## Checks and pictures
`checks/ferry*.mjs`: ten turns with traffic, tow truck and time trial; four sets of random numbers; player on the ramp, in the lane, behind the barrier, at the wheel; reload at every stage; the ticket; no overlap of any two things of more than 0.1 m; nobody on water. Then the street jobs (`streets1`, `streets2`, `streetsParks`, `folk1`, `folk2`, `passJams`, `passStops`, `trialLap`, `flowLate1..4`) as before.
In the page: look at every step yourself from the game's own camera, on a phone's size. Two films with captions (one whole turn; setting sail) in `/tmp/wb-assets/`, two pictures in `../pictures/g4d-*.jpg`.

## Order and end
Part 1 → commit → `STATUS: MERGE POINT`; then part 2. Progress file `../progress/gameplay-4d.md`, report `../reports/gameplay-4d.md`. Hand off at 55 % (`STATUS: HANDOFF`). `WORKERS=2` at most, one game tab at a time, closed after each look, silent (`wrench-bay-sound` = `off`). No simulators. Never push.
