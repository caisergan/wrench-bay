# Role `guide`: how the game shows the player the way

Port 5225. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), TOWN.md 4.16 and 6a.8, then `src/game/guide.js`, `pointers.js`, `src/ui/guidance.js`, `makeArrow` in `src/game/util.js` and everybody who calls them (`lifts.js`, `project.js`, `town.js`, `rescue.js`, `away.js`).

**Why**: the user sent a picture of the yellow arrow (`../img/guide-before.jpg`, blue frame) and wants it "more smooth and beautiful". What is wrong with it today:
- It is three flat boxes with an outline: a double tip, a hole in the middle, no light. Everything else in the garage is a soft toy.
- It is drawn over everything, floats without a shadow, and hides the mat behind it. What it points at is a guess: here the cash half a metre further down.
- It slides across the hall when the target changes, bobs like a metronome, appears and disappears from one frame to the next.
- It says "here", never "what". And it is one of four arrows: this one, a green one on every free lift, one for the project car, the chips at the screen edge. They do not look related.

## The design: one guide, three parts, one look
**1. The pin** hangs over the target. A plump drop with its tip down: mustard, thick cream rim, soft baked shading, and on it a round cream face with a **picture of what to do there** (cash, steering wheel, the part that is missing, wrench, upgrade arrow, tow truck, paint, flag for a place on the map; from the game's own icon family). A soft
round shadow on the floor under it. About 50 px tall at 430x932, picture at least 22 px. It turns to the camera, but is a body, not a card.
- *Comes*: grows out of the floor with a small overshoot, 0.35 s. *Hangs*: breathes slowly (10 cm, about 1.6 s, eased); every 2.5 s one soft hop with a little squash, and a ripple runs over the floor. *Goes*: you arrive, it dips, pops into a few sparkles, 0.2 s. *New target*: the old one sinks while the new one grows.
  **It never slides over the floor.**
- It never covers what it points at, a job bubble, a price or the player's head: find a place above or beside it; its tip always points at the exact spot.

**2. The zone** at the target lights up: the thing's own outline (mat, pad, bay, a ring round the cash, the car's door), a soft pulse in step with the hop. If the thing has its own mat or ring, that one glows; never two rings.

**3. The trail**: small rounded chevrons painted on the floor flow from the player's feet to the target, along the way one can really walk (round lift posts, stations and cars, through the gate), with soft corners; driving: along the way the car takes. Bright in the middle, faded out over the first and last metre. It lies on the floor: people and cars
stand on it, it hides nothing. In the town only the next 10 m or so are drawn.
- It is there when it helps: at once for the first two times of each kind of step, later only after 1.5 s of standing still or walking the wrong way. Walking the right way, it fades to a third. A change of target cross-fades.

**At the edge of the screen** the pin itself becomes the pointer: when the target leaves the picture, the pin glides to the edge and turns its tip outwards, and back again. The other pointers (`rescue`, `vehicle`, `cash`, `alert` ...) get the same drop shape in their own colours, so everything that shows the way is one family. Rules of who shows and the
cap of three stay.

**Free lifts while driving**: no more arrow on each. The free bays glow quietly in green; the guide (pin with the lift's picture, trail) leads to the nearest one. Taken bays stay dark. If the player steers to another free one, the guide follows within half a second without flicker.

## Which target
- One guide at a time. `ctx.guide.show(id, { pos, icon, zone?, up?, rank? })` / `hide(id)`: rescue and special jobs before the project car, before the first steps, before a place chosen on the map. `project.js`, `lifts.js`, `town.js` use this instead of arrows of their own. Tell in TOWN.md 6a.8 how it works.
- **Calm**: the *nearest* sensible target (today it is the first pile in the list, however far), kept until it is done or another one is clearly better for half a second. Never two changes within a second, except when a step is done.
- When the first steps are over stays as today (`unlocks < 3`).

## Two more things in the picture that disturb the way
- Five red "FULL" labels shout about places where there is nothing to do. Full is good news: make it the quietest state of that label (small, calm, no red). Low stock may be loud.
- The streak chip lies on the middle station's label. If that happens on a phone (430x932, 375x667, safe areas) too, find it a better place or let it make way.

## Cost
Whole guide: 3 draw calls or fewer, 1,500 triangles, nothing allocated per frame, moved in the shader. The way is searched only when the target changes or the player has left it, at most 2 times a second, under 1 ms (coarse grid of the area or the paths in `roads.js`; reuse `collision.js`, no new package). If no way is found in time: no trail, the pin is enough.
`prefers-reduced-motion`: no hop, no flow.

**You own**: `src/game/guide.js`, new `src/game/guide-*.js`, `src/game/pointers.js`, `src/ui/guidance.js` and its CSS, `makeArrow` in `util.js` (delete it when nobody needs it), the marker lines in `lifts.js`, the arrow lines in `project.js`, the guide lines in `town.js`, new `src/models/world/guide-*.js`, the station label and the streak chip in `src/ui/labels.js`,
`hud.js` and CSS. `gameplay-5b` works in the rest of `src/game` at the same time (`specials.js`, `repair.js`, `cars.js`, `lifts.js`): small, separate commits in shared files.

## Order and check
Look first: put pin, zone and trail on one page (`src/models/lab.html` board `guide`), judge them at the real camera height next to the garage, and try at least three shapes and two trail patterns; keep a sheet of them (`../img/guide-variants.jpg`). Then the behaviour, then the edge pointers, then lifts and project, then the two labels.
- `tools/gameplay-check`: new job `guide`: a fresh save played by a bot to the third purchase that only follows the guide and gets there; targets never change more often than allowed; the trail never crosses a solid (all targets from 200 starting points, garage and town); times of the search.
- In the game at 430x932, silent, from a **fresh save**: the first three purchases by hand, one map target across the town, one rescue, one project step, driving with 4, 1 and 0 free lifts. Is every target clear without a word of text? Is it ever in the way?
- Film: 25 to 40 s, silent, old beside new, under 5 MB, `/tmp/wb-assets/guide.mp4`, not in the repo. Pictures `../img/guide-*.jpg`.
