# G4 diner, gas station, Quick-Fit: progress

**Both sessions done.** Reports: `../reports/gameplay-4.md` (diner, lunch), `../reports/gameplay-4b.md` (Pump & Go, Quick-Fit, economy). Design as built: TOWN.md 4.12.
Nothing is half-done. What is open stands at the end of the second report.

## Traps
- Editing any file reloads the game tab (Vite). Write a save only from `/package.json`, and check `location.href` first: the old game page saves once more when it is left, and a navigation inside a browser batch may not have happened yet.
- `queueMicrotask` helpers (`__game.gas`, `__game.quickfit`) need an `await 0` after `bootGame`.
- Checks that send visitors with `ctx.traffic.visit` themselves must first set `G.C.GAS.live = G.C.QUICKFIT.live = -1`, or the two places send theirs as well.
- A bot that starts beside the pumps may walk into the gap between two cars and stay there; start it at the island (`x -56, z 7.6`).
- `crowd.js`: a table is a solid box; whoever sits down or gets up may be inside it, its middle stays closed. Boxes over 2 m2 are never opened.
