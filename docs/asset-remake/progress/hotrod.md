# Progress `hotrod`

Done: `../briefs/hotrod.md` and `../briefs/hotrod-2.md`. Report: `../reports/hotrod.md` (second session at the end). Nothing half-done.

Traps: no backticks in shader comments (they end the template string). Editing a file reloads the page and loses the bot's run. `rod-film.js`, `rod-sheet.js` and `rod-fire.js` need a receiver
(`tools/gameplay-check/browser/shots.mjs <folder> <port>`). Effects hang under `chassis`: `tow` holds only the chassis and the four wheels (the checks count its children).
Flames are numbered by slot in the shader, not by pipe: `feed` in `kit-fire.js` sorts them before every picture. Licks lie 4 mm apart in layers (coplanar check); a lick wider than the curve of a fender lets the skin poke through.
After `ps.hold()` wait 0.2 s before the first `ps.frame()`, or the picture is black. "Script error" in Search's console comes from its own script tool, not from the game.
Open wishes: licks on the door with more zigzag, fewer triangles for the painted light on the car (about 350).
