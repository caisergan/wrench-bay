STATUS: DONE

# Role `sound`, step S1: sound system and pilot set

Code complete at 20f49d9 on `mc/agent-sound-2792774610211050` (this report is the commit after it). **Nobody has heard any of it yet**: everything below is measured or seen in a spectrogram, not judged by ear.

**Listening page**: start a dev server in this checkout (`npx vite --host 127.0.0.1 --port 5213 --strictPort`), open `http://127.0.0.1:5213/docs/sound-overhaul/listen.html`. My server is stopped.

## Built
- **Bake tool** `tools/sound/` (its README has all commands): 53 sounds from code, 2 s for all of them. Struck metal, wood, tin and rubber, bubbles, engine firing through a pipe, a small room.
- **Files**: FLAC, because it starts on the first sample in Safari and Chromium alike, so loops close exactly.
- **Player** `src/audio/`: buses and limiter, no variation twice in a row, 16 sounds at once with priorities, ducking, running loops. `src/ui/audio.js` is a thin front with the same exports.
- **Soundscape** `src/game/soundscape.js`: engines, the five repairs, steps from the feet of the figure, garage air. It also works out the cause of each one-shot (which part, which car, the streak), so no call site changed.
- **Pilot set**: everything in the brief, plus `vip`, which always plays on top of `done` and clashed with it.
- **Listening page** in Turkish, two **music sketches**: A calm (kalimba, electric piano), B nostalgic (tremolo guitar, organ, 6/8).

## Checks (final code unless noted)
| Check | Result |
|---|---|
| `check.mjs` | 53 sounds, 0 problems; a second bake gives the same bytes |
| Checker self-test | 12 of 12 broken files caught |
| Size | 1.68 MB of 2.5; 11.2 MB decoded of 15; `vite build` contains all 53 |
| Safari engine (Search) and Chrome 159 | all load, no loop seam in either |
| New garage, 3 min; late garage, 3 min (each 2 x 90 s) | no sound without a cause, no loop left behind; at most 11 and 16 at once |
| Pause panel, background, world rebuild | silent, comes back, no old loop alive |
| Steps | 5.4 to 6.2 a second, the walk maths says 5.8 |
| Frames, late garage, sound on / off | 95 % and 99 % at 19 ms both ways; no slow frame while loading |
| Listening page | 57 sound buttons, 4 engines, 4 recordings: right file, state changes, stops; fits 430 wide |

The two long runs came just before the last small change (sports engine, crew repairs); a 32 s late run after it was clean. "Another tab" was tested through the page's hide and show events, not by really switching tabs.

## A minute, late garage
steps 136, money landing 49, parts into cars 25, repairs finished 17, engine starts 16, lifts 15, honks 10, cars done 7, cash 6, pick-ups 5.

## Decisions
- The new mix measures 5 dB louder than the old one (-28.6 against -33.4 LUFS). The page raises the old side (8 dB for single sounds, 4.5 dB for the recording) so loudness does not decide.
- Other people's engines are 6.5 dB under yours and rev lower: the first mix was a carpet of engines.
- A car waiting in the lane turns its engine off after 0.8 s; the starter plays only if the engine was off.
- `?soundtest` ends in a stream nobody hears, because Safari has no `sinkId`. The build does not contain it.

## Not verified, not finished
- No iPhone: silent switch, phone calls, real delay and the app's own loading of the files are untested.
- 25 old sounds still play as before, in their old keys: wrench, trash, spray, cure, wash, polish, winch, radio, fame, build, gate, thud, boothShut, boothOpen, suitUp, suitOff, slideDoor, horn, bell, gull, coins, perfect, call, homecoming, ferry. In the garage `wrench` is replaced by the repair loops.
- Street traffic that is not a customer has no engine sound.
- **S2 has only 0.8 MB and 3.8 MB decoded left.** It will need shorter engine loops or a higher limit.

## Needs from others
- `CONTRACTS.md` (sfx list, "no files") and `TOWN.md` (sfx "synthesised") are out of date.
- `src/game/cars.js:191`: `ui.sfx('honk')` should be `this.ctx.sfxAt('honk', this.pos)`. I guess the car now, and that honk is not placed.
