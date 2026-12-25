# Role `balance`: the money of the whole game

No port, no browser: everything here is Node. Read `docs/asset-remake/briefs/common.md`, `../FINDINGS.md` (what the user's review found), `../PLAN.md` (step `balance`), the money tables in `../reports/gameplay-1-effects.md`, `-2.md`, `-3.md`, `-4b.md`, `-5a.md`, `-5b.md`, TOWN.md 2, `src/config.js`, `src/config.town.js`, `tools/gameplay-check/README.md` and its `*income*.mjs`.

**Why**: every place was balanced for itself, by different sessions, against saves made by hand. Nobody has seen the whole curve. The review's complaint was: strong first 20 minutes, then nothing to do and nothing to look forward to. Now there is a lot to do. This step makes sure there is always **something near to buy, something far to dream of, and that one's own hands are always worth it**.

**You own**: numbers (not structure) in `src/config.js` and `src/config.town.js`: prices, incomes, fame, gems, multipliers, times; `tools/gameplay-check/*income*`, a new `tools/balance/`. In `src/game` nothing: if a number sits in code, write it down for the lead. `gameplay-town` works in `src/game` and on `TRAFFIC` / `PEDESTRIANS` in the config at the same time: keep your edits to single lines.

## 1. See the curve: `tools/balance/curve.mjs`
Plays the real game in Node from an empty save to the ferry, by three players: **busy** (always does the best thing near, takes every special job and toy), **normal** (half of the time idle or walking, 1.5 x slower hands), **idle** (buys, otherwise stands). Not second by second all the way: play a few minutes of each stage for real, take the rates, step on to the next purchase; say how good that is against one stretch played in full.
Out comes one table and one picture (SVG or PNG) per player: time of every purchase, income by source (garage, tips, special jobs, project cars, paint, club, three side businesses, by hand), fame, gems, cash in hand. The whole run in about a minute, split into parts that run side by side.
## 2. Judge it by these rules
1. **A purchase in reach** never further than 4 minutes away in the first half hour, 8 in the second, 12 later, for the normal player. No stretch with money piling up and nothing to buy before the ferry.
2. **Always two or three things to choose from** at different prices, and the choice matters: a different order gives a noticeably different half hour.
3. **Hands**: busy : idle between 1.3 and 1.7 in every stage. No single toy or job more than 1.5 x better than the others of its stage, none useless.
4. **No place is dead weight**: each pays back within 10 to 40 minutes or gives something one can see and wants (say which). The known odd ones: club 55 minutes; before its host is hired it pays twice what special jobs do; levels 2 of Pump & Go and Quick-Fit cost less than buying them; all levels of the three side businesses only $719K.
5. **Garage complete to ferry 2.5 to 3.5 hours** for the normal player, the last hour not slower than the one before. Money and fame both matter there: today fame alone sets the pace. The ferry is the big goal ($2M): it must feel earned and near enough.
6. **Gems**: enough for something small every 20 minutes, never so many that they mean nothing (club 5 a minute today).
7. **Coming back** after 1, 8 and 24 hours: a nice amount, never enough to skip a stage.
8. The first 20 minutes were praised: change nothing there unless a rule above is broken, then as little as possible.
## 3. Change and prove
Few numbers, each with its reason and the curve before and after. Old saves must not lose anything they own; whoever has paid more keeps the level. Look at the missions and achievements that name amounts.
## Check
`gameplay-check --part 1/2`, `2/2` (numbers in the "what is sold" table), `curve.mjs` for three seeds. Report `../reports/balance.md`: the two curves, the table of the whole town (place, level, price, income, pay-back, by staff and by hand), every changed number, what only people can tell, what the lead should decide.
