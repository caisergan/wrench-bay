STATUS: HANDOFF

# G2: Rust & Gold Salvage, project cars, Bay Classics

Branch `mc/agent-gameplay-1564524633482209`, not pushed. The whole way of the brief works, from the tarp to the sale. What is missing is the closer look in the browser, the ferry pace and the video.

## What is new
- **Yard**: three wrecks under tarps that show the real outline, price and star. Paid: the tarp flies off, the board shows the name, the yard man rolls the wreck out to the kerb.
- **Home**: the rescue's own hook and towing. It is put down in a marked lay-by on the lot. Without a truck, or while the hired driver is out with it, the yard's truck brings it.
- **By hand**: you push it onto a lift, repair six parts, and it coughs, bangs and runs. Drive it anywhere, spray it in the colour of your first can, polish the four sides.
- **Sell or keep**: base price at the yard's kerb, 1.6 x from a buyer in the showroom. The sign says MY CAR until you stand at it.
- A chip, a pointer and one arrow always show the next step. Every step is saved.

## Numbers
Sale values changed because of the measurement, prices did not. The person's time is the bot's x 1.8, an estimate.

| Car | Price | Value old -> new | One project | Together with the crew's work, against an active player |
|---|---|---|---|---|
| Bubble 58 | $2K | $9K -> $20K | 5.8 min | 1.29 x (old value: 0.93) |
| Woody Wagon | $6K | $26K -> $34K | 5.3 min | 1.81 x |
| Surf Bus | $15K | $62K, as it was | 4.8 min | 1.61 x |
| Flame Rod | $40K | $160K -> $85K | 4.7 min | 2.20 x |
| Finback Eight | $100K | $390K -> $145K | 5.0 min | 2.35 x |
| Gran Corsa | $250K | $950K -> $215K | 5.0 min | 2.41 x |

The last three count the showroom's price. A restored car never sells for less than 1.15 x its wreck.

## Checks
- `node tools/gameplay-check/run.mjs`: **695 ok, 0 failed, 62 s**. New: all six classics the whole way with the stick, in five mixes of truck, Spray Bay, crew and showroom (not every car with every mix); 14 reloads in one
  project; no lift or booth stays blocked; crew, buyer, truck and ferry rules.
- Production build works.
- Browser at 430x932, sound off, played by the bot: tarp, roll-out, tow, drop, push, lift, first start, booth, polishing, three cars in the showroom.

## Who waits for whom
A truck has one thing on the hook, and no new call comes while it is a wreck. The hired driver leaves the truck alone for the first minute a wreck waits. Special jobs only come while the player is on foot on the lot.
On a lift customers come first; a wreck nobody touches for 60 s while cars wait is finished by the crew. In a booth without a colour it is parked outside.

## Found and fixed on the way
- The yard's invisible fence stood 4 m east of the visible one and shut in the yard's own parking bay.
- The mission "Restore a classic car" is given now that it can be done.

## Not done or not verified
- No person has played it and it was not on a phone. Pushing and polishing may need tuning.
- Not looked at in the browser: the finished car's moment, polishing on the lot, the buyer, the sign turning over, the sale at the kerb, the yard's truck. They only ran in the headless check. The exhaust puffs were too small in
  the one look I took; I made them bigger and have not looked again.
- Time from garage complete to the ferry, before and after: not measured. The ferry now needs two more places ($98K together).
- No video, no pictures, no card in the dev tool yet.

## Needed from others
- **`sound`** (all through `ctx.sfxAt`, silent until they exist):

  | Name | Moment | Wish |
  |---|---|---|
  | `tarp` | the tarp flies off | big cloth flap |
  | `classic-crank`, `classic-bang`, `classic-runs` | two tries; the bang; it runs | tired starter; soft backfire; old engine catching |
  | `polish`, `polish-side` | every 0.28 s while polishing; one side done | cloth squeak; small shine |
  | `classic-done`, `classic-sold` | finished; sold | proud little fanfare; till and handshake |
  | `sign-flip` | the sale sign turns over | wooden clack |

- **`people`**: a `push` activity. The code uses it as soon as it exists; until then the player pushes with the carrying arms.
- **`world`** (new yard and showroom): the red rope across the front of the showroom runs over the cars' way in.
