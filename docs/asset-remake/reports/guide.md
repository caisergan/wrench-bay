# Report: `guide`

Branch `mc/agent-ui-5916746169524296`, last code commit `7a73a53`. Two sessions; the first one built the guide (see `../progress/guide.md`), this one made it smooth and finished it.

## What is there
One guide instead of four arrows: the navy pin with a picture of what to do, the outline of the target lit up, a teal trail on the floor along the way one can really go. At the edge of the
screen the pin becomes a sign, and the other pointers are its small sisters. How it works: `TOWN.md` 6a.8. Looks B, C and D are deleted.

## This session, point by point
| Asked | Result |
|---|---|
| `driveRough`, `driveSmooth` | **It was the check, not the guide.** With the guide switched off the ride hangs at the same place. The bot pushed itself between the wall and customers' cars that stop at the pick-up point; it now sees cars and walls and plans again when it is lost. `driveSmooth`: the stick stayed pushed after a ride, so the player walked on into a waiting car. No limit changed (still 90 s). Last version on 17 seeds, ten of them picked because they had been slow or stuck: all end properly, longest ride 79 s (111 s before on 24 seeds) |
| Trail too faint | It was 3 chevrons of 8 px, at a quarter of their strength near the feet. Now larger, closer, clear from the feet on, with a fine cream edge for dark asphalt. The third time it comes up after 1.5 s of standing still. At the wheel it keeps 60 % instead of a third |
| Pin over a shelf | Four settings compared on four shelves. Higher covered more. Chosen: 14 % smaller and 4 px **lower**; the parts stay in view |
| Steering wheel | 12 drawings compared at game size: two hands in yellow gloves on an open wheel, no red dot |
| The feel | Measured frame by frame, not only looked at. Found and fixed: a jump of up to 19 px when it arrived in the middle of a hop, up to 10 px when a bubble below it moved, a hop that snapped from crouched to stretched, a tip that spun round at the screen edge, a picture that came a moment after its pin. The largest change of speed left is about 4 px from one frame to the next: taking off and touching down |

Found on the way and fixed: the pin hid behind the keys at the side, the top card and the chips (small phones above all); after one failed search the trail never came back for that target.

## Checks
- `node tools/gameplay-check/run.mjs --two`: **838 of 838** (171 s on a busy Mac). `node tools/asset-check/run.mjs`: no failures. One production build: fine (thrown away again).
- In the running game: 2 draw calls, 0.05 ms a frame on average.
- Looked at, 430x932, silent: first steps from a fresh save (played by a bot), a place on the map, a rescue up to the hook, a test drive with its gates, driving with 3, 1 and 0 free lifts, four steps of the Woody project, reduced motion.
  375x667: driving to a lift.

## Film and pictures
`/tmp/wb-assets/guide.mp4` (27.5 s, 3.4 MB, no sound, 60 pictures a second): old beside new, the garage from a fresh save, then a place chosen on the map. It shows the 3D picture only, not the
interface; so in the second part the old game's edge pointer is missing in the first seconds. `../img/guide-before-after.jpg`, `guide-street.jpg`, `guide-arrive.jpg`.

## Not checked, or not perfect
- Not on a real iPhone, and not with a notch: 375x667 has no safe areas and I did not simulate any. No person has played it; a bot steered every run.
- Driving with 4 free lifts was not looked at: the test save has 3 built lifts. The drop zone of a rescue was not looked at either.
- On 375x667 the first steps ran, but the title lay over them in my pictures; only the drive to a lift was seen there.
- In a test drive the trail runs along the kerb in some places, not in the middle of the lane.

## For others
- With no free lift the yellow hint still says "Drive to a free lift!" (`hud.js`, the default hint).
- The very first particle effect of a game takes about 12 ms once (`world/effects.js` builds its sheet then). Building it while loading would hide that.
