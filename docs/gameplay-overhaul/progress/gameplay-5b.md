# Progress: gameplay, step G5b (perfect turn, test drive, star customer)

Port 5217, save slots `g5b-early|garage|town|late` (presets of the dev tool). Brief `../briefs/gameplay-5b.md`.

Rules from the lead while working (they replace older ones): at most TWO Node check processes at a time (`WORKERS=2`), one browser tab, closed after each look,
no build before the very end, `df -h /System/Volumes/Data` before a full check run; under 1.5 GB free: commit and end with `STATUS: BLOCKED`.
The agent `guide` owns `src/game/guide*.js`, `src/game/pointers.js`, `src/ui/guidance.js`, `makeArrow` in `src/game/util.js`, the free-lift marker in `lifts.js`, the arrow in
`project.js`. No arrows of our own: the next gate only through `ctx.pointers` and `ctx.town.setGuide`.

- [x] 1. perfect turn: `src/game/turn.js`, `src/models/special/turn.js`, `TURN` in config.js, checks `perfectTurn`, `perfectPay`. Looked at in the browser
- [ ] 2. test drive `special-drive.js`
- [ ] 3. star customer `special-star.js`
- [ ] 4. rest from `wiring`
- [ ] checks, income, film `/tmp/wb-assets/g5b.mp4`, pictures, TOWN.md, report

Decisions so far:
- Time saved is worth 1 % of income only, so every hit pays a tip (0.3 average car, 0.6 after three in a row). 70 % hits: early +7.6 %, finished garage +2.5 %, late +0.4 % in tips.
- Share of the player's jobs with a ring: early 90 %, finished garage 35 %, late 6 to 13 % (jobs under 0.9 s). Proposal for the report: one ring for all parts lying at the car.
- Perfect turn counts from the moment the player sets off (the work stops then), not at the mat's edge.
- The job had no ring, only a tile that fills up: the new ring stands round the player and the bubble moves up, so the player shows while working.
