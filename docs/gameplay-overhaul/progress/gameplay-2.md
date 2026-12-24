# Progress: gameplay, step G2 (Rust & Gold Salvage, project cars, Bay Classics)

**DONE.** Report with everything measured and seen: `../reports/gameplay-2.md`. How it works: TOWN.md 4.11. Port 5217, save slots `g2-*`.

- [x] session 1: the whole way in code, checks, sale values
- [x] session 2, points 1 to 6: every moment looked at frame by frame and reworked, thumb probes, pace to the ferry, dev card, film, pictures, report

## Next, for whoever comes after
1. Look at the new classics in the game (`page-strip.mjs`): tarp, dull against mirror, the door when a buyer gets in.
2. Sounds (table in the report). 3. A person on a phone: pushing, the lay-by, polishing.

## Decisions
- Marked place = lay-by at (-0.6, 9.65) between two flower beds; the yard's truck passes at z 9.27. All other places on the lot are somebody's way.
- The wreck waits on the kerb in front of the yard: with the nose at the back wall no truck gets in front of it.
- Towing uses the rescue's own hook-up (`addHaul`). MY CAR is the default of the sign: nobody sells a car by accident.
- Waiting drivers make room only while the player really pushes north against them (`updateWay`), and close up again behind the wreck.
- Close-ups (`sys.closeUp`) end at once when the player walks away or gets into something: the camera never holds anybody.

## Traps
- `player.teleport` only works on foot. In a synchronous `G.step` no microtask runs. `rec.at` is only written by `keep()`.
- One game per process: a second `bootGame` keeps the first one running on the same save.
- `__game.timeScale` knows whole numbers only; use `page-strip.mjs` for slow motion. One browser call at a time in a held page: two at once broke the tab.
- `player.face` and `player.drift` are wishes for one frame: set them every frame.
