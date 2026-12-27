# Role `finish`, last part: balance once more, icon and launch screen, the start

A fresh session (`finish-3`), port 5217, receiver 5317, worktree `mc-agent-gameplay-1564524633482209`. Read `common.md`, `docs/gameplay-overhaul/reports/balance.md`, `docs/asset-remake/reports/finish-2.md` (icon: "Part 3", `../img/finish-icon-splash.jpg`).
**Not yours** (two agents finish there): `src/game/` cars, traffic, crossing, room, dispatcher, specials, towing, vehicles, project-car, player.

## 1. Icon and launch screen (first, short)
The lead has decided: the launch screen with the new logo goes in as proposed (`proposal-splash.png`). The icon needs a better picture first; faults of the proposal: his hand is cut off at the left edge, a third of the square below is empty, at 60 points one sees a small man beside a small car.
- One strong thing that is read at 60 points: big, close, slightly from below or at eye level, filling the square with a hand's breadth of air; the new models (the coral car or the red tow truck, the mechanic with the mustard cap, a wrench). Try four compositions, look at them at 180, 120, 60 and 40 px beside each other on a light and a dark ground, choose one yourself and say why. Calm ground in the game's teal, a real shadow on the ground, no text, no gold gradient, no rounded corners (iOS cuts them).
- Put both in: `resources/`, `npx capacitor-assets generate --ios`, the web icons / `apple-touch-icon` if `index.html` names any. The changed files under `ios/App/App/Assets.xcassets` are committed, `ios/App/CapApp-SPM/Package.swift` never. Picture of the four and the chosen one: `../img/finish-icon.jpg`.
## 2. Balance once more
After `balance` (2026-12-25) came: fishing (bottles, gems), time trial (cash prizes, ghost), golden wrenches (3 gems, 5 fame each, 30 for all), faster staff at Pump & Go (40 to 46 cars in 8 minutes at level 5 instead of 34 to 35), a garage that never stands still any more, the second town with x3 and the truck that comes along.
- `tools/balance/curve.mjs` for the three players (add the new things where they are missing: a normal player fishes, races and finds wrenches now and then, he does not farm). Aim as before: complete garage at about 0:31, all places at about 2:15, ferry at about 3:10 for the normal one (busy 2:50, idle 4:10), always something to buy until shortly before the ferry, the player's own hands worth 1.6 to 2 times standing still.
- No toy may be the best way to earn: money a minute of fishing and of laps, done without a pause by a good player, below what the same minute in the garage brings; gems likewise (what do 60 minutes of it buy?).
- **`SPECIALS.minutes` 2.1**: a player with perfect hands has the ferry's money 40 minutes before the fame. Look at it again with the present game and propose or change it.
- **The second town**: play the first hour of it with the curve (x3 prices and pay, no truck to buy but its shed): the same rhythm as the first, not slower and not three times as fast? Nothing new happens there: say in the report what is missing from a player's view, do not build it.
- Change numbers only where the curve is off by more than ten minutes or a toy beats the garage; one table before / after.
## 3. The start
474 ms block right after the first picture (slowed down 2.5 times): the street gets its first cars in the same frame as the garage. Prepare it in the files that are yours (`world.js`, `streets.js`, `index.js`): one car a frame. **Only after my word** that `gameplay-street` is merged.
## Checks and end
`goals`, `missions`, `saves`, `places`, `fish*`, `trialRules`, `finds*`, `gasLevels`, production build. Two processes at most with `nice -n 10`, one silent tab at a time, closed after each look, no simulators. Commit after each part; `STATUS: MERGE POINT` after 1 and 2. Report `../reports/finish-3.md`. Hand off at 55 %. Never push.
