STATUS: DONE

# G2: Rust & Gold Salvage, project cars, Bay Classics

Branch `mc/agent-gameplay-1564524633482209`, not pushed. Points 1 to 6 of the hand-off are done. Session 1 built the way of a project car; session 2 looked at every moment frame by frame at 430x932 and rebuilt what was weak.
Film of one whole project (73 s, silent, 6.8 MB): `/tmp/wb-assets/g2-project.mp4`. Pictures: `../pictures/g2-*.jpg`.

## What changed in how it looks and feels

| Moment | Before | Now |
|---|---|---|
| Tarp | flew off by itself | the yard man comes to the stand you look at and pulls it off with both hands; it is a real cloth and ends as a heap |
| Roll-out | cut through the next stand's sign, could wait for ever for somebody standing in the way | goes straight first; "Mind your back!", then it moves you aside gently |
| Yard's truck | drove over the flower beds | keeps off them |
| Pushing | carrying arms | a `push` movement: palms on the car, leaning in, legs working |
| First start | a small shake, you were in the car at once | idle mechanics come over, two tries, a bang, black cloud, the car jumps, it runs, cheers; smokes a little until it is painted |
| Polishing | cloth in the air, hardly any difference between dull and done | you step up to the panel, a glint runs along each finished side, starts from fully dull |
| Finished | turned next to you | you step back, the camera comes closer, it turns, you cheer |
| Buyer | walked round, vanished into the car | crouches at a wheel, looks at the other side, nods, is delighted, gets in by the door |
| Sale sign | hidden by your own head, price hard to read | you stand a step further back, dark price on cream; right way up |
| Sale at the yard | the car drove off empty | the yard man waits in the gate, gets in, drives it away and walks back |

## Under a thumb
The bot hid two real problems. Two new probes use a clumsy stick: late and a few degrees off.
- **Pushing with a full drop-off lane**: 19 to 24 s before, **5.5 s now**, because the waiting drivers back up and let you through. 12 of 12 runs.
- **Putting the wreck down**: **0 of 12 before, 12 of 12 on the first try now**, in about 5 s. The window is longer, the truck goes slower over it, and it works from both ends.
- Polishing now starts 1.4 m from the car (1.05 m before: standing a natural step away did nothing).

## Pace and money
- "Garage complete" to the ferry: **3 h 12 min before, 3 h 03 to 3 h 14 min now**, depending on how much time goes into projects. Worked out from measured income and fame per minute, not played.
- A project together with the crew's work earns 1.5 to 2.5 times what an active player earns (target 1.3 to 2.5). Prices and values are unchanged this session.

## Checks
- `node tools/gameplay-check/run.mjs`: **695 ok, 0 failed** (full run). After it I added three checks (the lay-by from both ends, waiting drivers make room and close up again, the wreck waits for the truck); their job `projectRules` passes, 15 of 15.
- `asset-check people`: 187 people, 0 failures. Production build works.
- `people-test/moves.mjs`: feet, work, seat and walk are fine. **`cuts` fails once**: a hand jumps 24.2 cm (limit 22.7) after `polish > pick > holdUp > bow`. `push` is not in that chain; the new name only shifts the test's
  random order. The unchanged code passes with the test's own seed (7) and fails with all three others I tried (8, 9, 10). For whoever owns `people`.
- The cloth costs 0.6 ms a step on this Mac, for the 3 s it falls.

## Also new
- Dev tool, Play tab: a "Project car" card (any classic at any step).
- `browser/page-strip.mjs`: frame-by-frame sheets and silent films. `__game.timeScale` cannot slow the game down, it only knows whole numbers.
- Fixed: loading another save while a wreck stood on the lot could write that wreck into the new save.

## Not verified
- No person has played it and it was not on a phone. The probes stand in for a thumb.
- Judged with the old classics: their doors do not open and dull against mirror is still faint on them. Look at both again once the new ones are in.
- Only silent: none of the sounds below exist yet.
- The film shows the game's picture with its own captions, not the interface. It has two cuts: after the drop and at the sale sign.

## Needed from others
- **`sound`** (through `ctx.sfxAt`, silent until they exist):

  | Name | Moment | Wish |
  |---|---|---|
  | `tarp` | he starts to pull, 1.2 s long | big cloth flap |
  | `classic-crank` | twice, 0.75 and 0.95 s | tired starter |
  | `classic-bang`, then `classic-runs` 0.55 s later | | soft backfire; old engine catching |
  | `polish`, `polish-side` | every 0.28 s; one side done | cloth squeak; small shine |
  | `classic-done`, `classic-sold` | finished; sold | proud little fanfare; till |
  | `sign-flip` | the sale sign turns over | wooden clack |

- **`cars` (classics)**: `tarpShape` is not used. The yard drapes its own cloth over any model, because it has to move.
- **`world`** (new yard and showroom): keep the gaps between the stands free (x -39.4 and -34.4, z -30.4 to -33: the yard man works there); the red rope runs over the cars' way into the showroom; the scrap pile
  reaches into the place behind the first stand where he pushes.
