# Menu pictures

Cars, people, parts and buildings in the menus are photographs of the game's own 3D models, taken before the build.

- `shots.js`: the list. One line per picture: which model, how to look at it, how big the menus show it.
- `studio.html` + `studio.js`: renders the list in a browser. Open it on the dev server to look at the pictures.
- `bake.mjs`: `node src/ui/pics/bake.mjs http://127.0.0.1:<port>` prints a link; open it once and every picture is saved here as a
  transparent WebP at twice its size on screen. Add ids to bake only some: `... http://127.0.0.1:5173 sedan,vip`. Needs `cwebp`.
- `cut: [minX, maxX, minZ, maxZ]` in a line of `shots.js`: only this part of the model is in the picture. The halls are wide and flat; the
  part under the sign, with a car in it, is what one knows again at 84 px. The studio paints the cut faces in one colour.
- `wait: '<task>'`: no picture yet, because the model is still to be made. A normal bake leaves it out and the menus show the icon.
  No line has it now. `studio.html?only=all` shows those too.
- A close look: `studio.html?only=b-vip,b-paint&scale=7`. A fixed port for the receiver: `PORT=5326 node src/ui/pics/bake.mjs ...`.
- `index.js`: `picOf(info)` finds the picture of something for sale: by the name on its card, by the icon of a place (`crown` = the club), or by its icon; `pic(id)` gives the `<img>`, or `''` if there is none yet, so a menu falls back to the icon.

**Bake again whenever a model changes.** Nothing checks that by itself.

Why before the build and not when the game starts: a picture takes 10 to 60 ms on a Mac, mostly to build the model, so 60 of them
would hold up the start of the game for seconds on a phone and need a second render target. Baked they cost about 12 KB each
(60 pictures = 0.5 MB), can be rendered at four times the size for clean edges, and load like any image.
