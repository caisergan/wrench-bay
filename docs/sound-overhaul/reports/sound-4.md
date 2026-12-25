STATUS: DONE

# Role `sound`, step S4: diner, pumps, pit stop, street, fishing, time trial, cat

Branch `mc/agent-sound-2792774610211050`; the code is complete in the commit that brings this report. All 49 names of the brief are in.
**Nobody has heard any of it**: everything below is measured, logged from the running game, or seen in a spectrogram.

**Listening page**: `npx vite --host 127.0.0.1 --port 5213 --strictPort`, then `http://127.0.0.1:5213/docs/sound-overhaul/listen.html`. "Yeni eklenenler (S4)" is the first section; a full terrace and a pit stop are the first two recordings. My server is stopped. Picture: `../img/s4-new.jpg`.

## Size
| | In the app | Decoded |
|---|---|---|
| New: 42 files | 1.05 MB | 5.3 MB |
| Whole game | **4.73 of 4.9 MB** | **26.9 of 27 MB** |

Decoded memory is full: any further sound needs a higher limit or something shorter.

## For the gameplay role: names and events
Call `ctx.sfxAt(name, pos, mine, extra)`. `extra` is `{ band: 3 }`; `{ x: { band: 3 } }` works too.

| Names | Extra | Files (KB) |
|---|---|---|
| `plate-up`, `plate-take`, `plate-down`, `tip`, `terrace-clap` | none; the plates in one go are counted in the soundscape (`row` overrides it) | ting 21, plate_tin 20, plate_wood 19, clapping 40, hey 19 |
| `lunch-open`, `lunch-table`, `lunch-done` | none | tin_latch 24, tin_wood 16, mmh 24 |
| **`pump-flow`** (loop) | `fill` 0..1, **every frame** | pump_flow 29, glug 15 |
| `pump-nozzle`, `pump-perfect`, `pump-stop`, `globe-on` | `pump-perfect`: `row` 1, 2, 3 ... | nozzle 23, clack 20, globe 22 |
| `pit-ready`, `pit-go`, `pit-gun`, `wheel-off`, `wheel-on`, `wheel-drop` | none. `wheel-off` at `touch`, `wheel-on` at `release` of the movement | beep 14, pit_gun 43, wheel_off 21, wheel_on 16, wheel_drop 32 |
| `pit-done`, `pit-record` | `band` 1..3. Call both at the same moment: the record waits for the chord | none, baked notes |
| `bus-stop`, `bus-go`, `ferry-in` | none. `bus-go` has its engine in it, `ferry-in` its horn | bus_stop 30, bus_go 29, dock 26 |
| `car-by` | **do not call**: it follows every moving car in `ctx.traffic.cars` | car_by_small, _mid, _big 80 |
| `rod-cast`, `float-plop`, `float-dip`, `rod-strike` | `float-dip`: `shy: true` = it only nibbles (one soft dip); without it the real bite. `float-plop` 0.75 s after the cast | rod_cast 33, plop 16, dip 11, strike 26 |
| **`reel`** (loop) | `load` 0..1, **every frame** | reel 24 |
| `fish-out`, `fish-away`, `catch-new`, `catch-gold`, `catch-odd` | none | splash 40, bonk 19 |
| `trial-light`, `trial-go`, `trial-lap`, `trial-medal`, `trial-record`, `ghost-by` | `trial-medal`: `band` 1..3 | beep_long 13, whoosh 26, ghost 22 |
| `cat-meow`, `cat-chirp`, `cat-eat`, `cat-jump`, `cat-land`, `cat-coin`, `cat-yawn` | none. `cat-eat` about every 0.4 s | meow 45, chirp 22, munch 29, cat_up 24, cat_down 15, yawn 35 |
| **`cat-purr`** (loop) | none, **every frame** | purr 29 |

- The three loops end 0.2 s after the last call. `pump-perfect` and `pump-stop` end the fuel at once, `fish-out` and `fish-away` the reel.
- Heard by themselves: the terrace (as many voices as seated guests; file `terrace`, 38 KB) and the engines of cars that visit the pumps or the tyre shop.
- **Vibration is not set**: that table is in `src/core/platform.js`, which is yours. My suggestion: `plate-take`, `plate-down`, `pump-stop`, `wheel-on`, `rod-strike` light; `pump-perfect`, `pit-go` medium; `terrace-clap`, `pit-done`, `trial-medal`, `catch-new`, `catch-gold` success. Nothing for cat, bus or ferry.

## Checks
| Check | Result |
|---|---|
| `check.mjs` | 168 sounds, 0 problems, a second bake gives the same bytes; self-test 12 of 12 |
| `names.mjs` | 143 names measured, 0 problems; self-test 5 of 5 |
| Garage beside the diner at full level, six seeds, old code and new | mean of a minute: 70 -> 60 cut off, 14.0 -> 12.3 with more than a third to come, 3.8 -> 2.0 not played |
| New scenes in `play.mjs`: diner, pit, pumps | at most 12 at once, nothing cut, nothing missing |
| fishing, trial, cat (beside the garage) | nothing missing or dropped; 10 to 52 cuts a minute, mostly the garage's coins |
| Real game, headless Chrome (before `shy` was added) | 168 loaded, the 45 single names play, the 3 loops start and end; 99 % of frames within 16.8 ms |
| Player's sounds over everything else, as a phone plays it | middle values: plates 9 to 13 dB, pit gun 5, round number 15, bite 7. A few plates that fall on a louder moment lie under it |
| Listening page | 232 buttons play and stop, nothing runs on; fits 430 wide |
| `gameplay-check dinerHand lunchRun dinerLeave` | 45 ok, 0 failed |
| `vite build` | works |

The pull at the rod was only 0 to 2 dB over the garage's noise; I made it 3 dB louder and it now pushes the rest back. That and the bite (1 dB louder) were not measured again.

## Decisions
- The cook's bell is always the same note, because it is one bell. Further than 22 m from the player it is silent, and so are the waitresses' plates: the garage does not hear the diner.
- Only the player's plates have notes.
- The gulps of the fuel are single sounds over a stream, so they can get higher and slower at once.
- The cat never goes above E5.
- Visitors' cars have an engine and a starter, not only tyres: a car that leaves the pump beside you in silence would be wrong. They rank behind the garage's customers when engines are short.
- Changed outside the recipes: `src/audio/index.js` passes on what a caller knows, new `src/audio/live.js`, and the sound tools read files in batches, because one ffmpeg ran out of threads at 168.

## Not verified, not finished
- By ear: everything. The biggest risks are the cat's voice, "hey" and "mmh", and the purr on a phone.
- Pit stop, pumps, fishing, trial and cat were played from a written list (`tools/sound/lib/plays.mjs`), so their timing is my guess until the play exists. The pit stop recording is made that way too.
- Real street traffic does not exist yet; I tested passing cars with seven that I sent through the harbour road.
- No iPhone, no Safari.

## Needs from others
- Gameplay: call the three loops every frame, and set the vibration table.
- Lead: `DESIGN.md` still states the old limits (4.2 and 24 MB), and `TOWN.md` lacks the new names.
