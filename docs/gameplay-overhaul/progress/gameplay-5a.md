# Progress: gameplay, step G5a (special jobs only the player can do)

Port 5217, save slots `g5a-*`. Brief `../briefs/gameplay-5a.md`.

- [x] config `SPECIALS`, `BY_HAND`, `LAYOUT.bossSpot`; save fields `byHand`, `specials`
- [x] `src/game/specials.js` (offer, car, driver, rules), `special-express.js`, `special-mystery.js`, `honours.js`
- [x] props in `src/models/special/`
- [x] bot that plays with the stick: `tools/gameplay-check/lib/bot.mjs`
- [x] looked at in the browser at 430x932, fixed what looks wrong
- [x] jobs in tools/gameplay-check, income of three bots
- [x] TOWN.md 4.18, video, report

Decisions so far:
- Boss spot at (4.2, 0.45), between the ways of lifts 1 and 3 at the hall front. West strip = tow drop zone, south strip = shut in by a full lane.
- Pay = average car of the garage x 4..11 (express) / 3..9 (mystery), shown as a sum on the bubble. x4 / x3 gave only 1.2 x idle income.
- Pause 85 to 125 s, so an offer comes every 2 to 3 minutes (120 to 180 s made it 3.5).
- A mystery car may hide one of its signs (60 %): otherwise the tail alone always gave the answer.
- Express time from the real way at the player's level x 1.7 x 1.35, 18 to 45 s: the brief's 45 s minimum was 4 x what is needed.

Done (2026-12-24), see `../reports/gameplay-5a.md`. Next: G5b (test drive, perfect turn, star customer): `registerSpecial` contract at the top of `specials.js`.

Traps:
- `presetSave()` copies the running state: reset `state.byHand` in a check that counts.
- `sfxAt('fault-...')` is called on every beat of a clue, up to 9 times a second.
- In the page: `tools/gameplay-check/browser/page-bot.mjs` (`ready()`, `mystery('oil')`, `at('tail')`, `express('police')`, `play(true)`).
