STATUS: DONE

# Role `sound`, step S3: test drive, star customer, perfect turn, Flame Rod, Platinum Club

Code complete at ef8834a on `mc/agent-sound-2792774610211050` (this report is the commit after it). All four parts of the brief are in.
**Nobody has heard any of it**: everything below is measured, logged from the running game or seen in a spectrogram.

**Listening page**: `npx vite --host 127.0.0.1 --port 5213 --strictPort`, then `http://127.0.0.1:5213/docs/sound-overhaul/listen.html`. "Yeni eklenenler (S3)" is the first section. My server is stopped.
Picture: `../img/s3-new.jpg`.

## Built
- **Test drive and star customer (all 13 names).** `perfect-turn`: a latch snaps home and two bright notes follow, 0.44 s, one step higher for each hit in a row, up to eight. If the hit also finishes the car, the chord of "done" waits 0.17 s for it.
  `gate-pass` climbs from D to a high A over the whole course, whatever its number of gates; a missed gate leaves a hole, and `drive-perfect` plays the tune again and brings it home to D.
- **Flame Rod.** `flame-rev` is only the burning air, with the car's own V8 underneath, also on the turntable. `flame-pop` sounds once for every pipe that pops. Both are wired in `src/game/soundscape.js`, where every car gets its engine.
- **Platinum Club.** All names and the loop `club-room`. `polish-side` is reused. When the last wipe wins the third star, the wide shine answers 0.3 s later.
- **`tools/sound/play.mjs` (new).** Plays a place of the real game in Node with the real sound code, without a browser: what is heard, cut off or missing. A minute of play takes 2 to 6 s.

| New files | Size | Decoded |
|---|---|---|
| 13 sounds; every tune is layered from notes that were already baked | 0.33 MB | 1.8 MB |
| Whole game now, limits 4.2 and 24 MB | **3.68 MB** | **21.5 MB** |

## Sounds cut off in the busiest garage
Mean of four different minutes, old rules against new ones in the same harness, a minute:

| | Before | Now |
|---|---|---|
| cut with more than a third still to come | 30 | **12.5** |
| not played at all | 11 | **2.5** |
| all cuts, tails included | 43 | 57 |

The cuts that can be heard are more than halved; the total went **up**, because tails that have nearly rung out now go first. Most of what is left is one coin replacing another. The price: three engines at once instead of four.

## Checks (final code unless noted)
| Check | Result |
|---|---|
| `check.mjs` | 126 sounds, 0 problems, a second bake gives the same bytes; self-test 12 of 12 |
| `names.mjs` | 97 names, 0 problems; self-test 5 of 5 |
| Level over everything else, as a phone plays it | gates 4 to 7 dB above, to the end of the tune; perfect turn level with the whole busy garage (0 to -2 dB), not counting that the garage steps back 5 dB for it |
| Flame Rod, wreck to buyer, in Node | revs, pops and engine at the right moments, also while it drives out of town |
| Real game, headless Chrome, before the last small changes | 126 loaded, all 23 names of the brief play, no error, 99 % of frames at 16.8 ms |
| Listening page | 123 buttons play and stop, nothing runs on; fits 430 wide |
| `gameplay-check projectHotrod driveRules starShops` | 27 ok, 0 failed |
| `vite build` | works |
| With `gameplay-3`'s code of today, in a throw-away copy | all club names called and heard; stars 1, 2, 3; a bumped car cracks; no conflict in `soundscape.js` |

## Decisions
- `special-won` is silent after a test drive and for the star customer: they have an ending of their own.
- `star-arrives` whispers 0.45 s late, after the car's own horn.
- A Flame Rod finished without paint has no fire, so no sound either (that is how the car works).
- `names.mjs` now also lists names that exist and are never called. Without G3 these are the club's, plus the old `horn` and `bell`.

## Not verified, not finished
- By ear: everything. The biggest risks are the whispers, the fire and `perfect-turn` after the twentieth time.
- No iPhone, and Safari was not tried in this step.
- The garage, wash, booth and harbour recordings on the page are still those of S2.
- One "Script error" without a source appeared in a Search tab with the game; headless Chrome showed none.

## Needs from others
- **`gameplay-3`: guests of the club never sit down**, they stand in front of the sofas. `src/game/owners.js:163` copies the seats without `sit`. Until that is fixed `club-room` stays silent, because it counts seated guests. With one guest set to sitting it plays.
- Lead: `TOWN.md` lacks the new names.
