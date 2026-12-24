STATUS: DONE

# Role `sound`, step S2: the rest of the town

Code complete at 3b498be on `mc/agent-sound-2792774610211050` (this report is the commit after it). All seven parts of the brief are in, except two things that have no cause in the game: **night and street traffic**.
**Nobody has heard any of it**: everything below is measured or seen in a spectrogram.

**Listening page**: `npx vite --host 127.0.0.1 --port 5213 --strictPort`, then `http://127.0.0.1:5213/docs/sound-overhaul/listen.html`. My server is stopped.

## Built
- **The 25 old sounds** are made again. `call` keeps its two bell notes, a third apart, 0.24 s, now F# and D instead of E and C, so it fits the key. `old.js` left the game; the listening page still needs it and has it in `docs/sound-overhaul/`.
- **Special jobs**: every name of the G5a table. On a phone speaker the middle of the tick lies at 3.1 to 3.4 kHz, of the knock at 410 to 430 Hz.
- **Project cars**: every name of the G2 table. First start: two tired cranks, a backfire, it stumbles, then its own engine keeps idling on the lift until somebody moves it.
- **Engines**: two new ones (air-cooled boxer, lazy V8) and a layer of valve noise. With tuning and tone that makes 29 car types, no two alike, among them the six classics and the tow truck.
- **Places**: wash water, brushes and blower while a car is under them; booth fan and spray gun; lounge murmur by the number of people seated; espresso machine; quay; park fountain; a trace of wind outside.
- **Owners**: six voices (hm, oh, yay, and a tongue click), tied to the person, never two at once.
- **Listening page**: 96 rows, 20 engines with a pedal, one minute each of garage, wash, booth and harbour, old and new. The music sketches are unchanged.

## Checks (final code unless noted)
| Check | Result |
|---|---|
| `check.mjs` | 113 sounds, 0 problems; a second bake gives the same bytes; self-test 12 of 12 |
| `names.mjs` (new) | 75 names measured as the game plays them, 0 problems, nothing louder than `unlock`; self-test 5 of 5 |
| Size | **3.35 MB of 3.5, 19.6 MB decoded of 20** |
| Safari engine and Chrome | 113 loaded, 0 failed, 35 loops without a seam, in both |
| Late town, 3 min each | garage, wash, booth, harbour, project car: no loop without a cause, no name missing, never more than 16 at once |
| Clues, special jobs, lounge | 50 s each, the same result |
| Pause, background, world rebuilt | silent, comes back, no old loop alive |
| Frames, late garage, sound on / off | 99 % at 16.8 ms both ways, headless Chrome |
| Listening page | 171 buttons play the right side and stop; fits 430 wide |
| `gameplay-check places projectRules` | 33 ok, 0 failed |
| `vite build` | works |

Wash, booth and harbour ran just before the last small change (a wreck that has just started plays in front); garage, project car, clues and lounge ran after it.

**Loudness**: the garage minute is 4.2 dB above the old mix; the pilot was 4.8 dB above.

## Decisions
- Fanfares (fame, honour, classic done ...) are layered from notes that were already baked: no file, always in the key.
- Inside the hall the town outside is about half as loud and gets one loop at most. Before that, the full garage ran out of voices.
- `spray` and `wrench` are now always loops, so those two calls are silent on purpose.
- Hatch, SUV, pickup, limo, muscle car and a few more sound different from the pilot, because they got their own tuning.
- Baking and checking use one ffmpeg per worker: the check takes about 4 s with twice as many sounds.

## Not verified, not finished
- By ear: everything. The voices are the biggest risk, then the murmur and the V8.
- No iPhone. Safari frame times were not measured: its tab was in the background and Safari slows those down.
- In the busiest garage about 27 short sounds a minute are cut off early to make room.
- **Gulls have no visible bird.** They call softly and rarely near the quay. The far horn comes from out at sea.
- **No room left**: any new sound needs a higher limit or a shorter old one.

## Needs from others
- `world`: gulls at the quay. `createSeagull` in `src/models/critters.js` exists, nothing uses it.
- `gameplay`: no call site has to change. Optional: remove `ui.sfx('wrench')` (`src/game/lifts.js:224`) and `sfxAt('spray')` (`src/game/paint.js:425`). After merging the salvage yard run `node tools/sound/names.mjs`: it lists every name that is called and not made.
- Lead: `CONTRACTS.md:267` still says that names not baked yet use the old sounds; `TOWN.md:641` lacks the new names.
