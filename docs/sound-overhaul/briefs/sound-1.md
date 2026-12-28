# Role `sound`, step S1: the sound system and a pilot of the new sounds

Port 5213. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/sound-overhaul/`), then `../DESIGN.md` (all of it, it is the design you build),
`src/ui/audio.js`, `src/core/platform.js` (haptics), `src/game/world.js` lines 40-75 (`sfxAt`, `hearing`), CONTRACTS.md and TOWN.md where they mention sfx (`grep -n sfx`). Find every call:
`grep -rnE "sfx(At)?\(" src`.

**Why**: the user wants all sounds of the game designed again from scratch. This pilot sets the style; the user listens to it before the rest is made.

**You own**: `src/audio/*` (new), `src/ui/audio.js` (keep its exports, make it a thin front), `src/game/soundscape.js` (new, plus one import line in `src/game/features.js`), `tools/sound/*` (new),
`docs/sound-overhaul/*` except `DESIGN.md`. Everything else is read-only: other agents are changing `src/game/*`, `src/models/*` and `src/ui/*` right now. If a call site needs to say more (which part, which car),
read it from `ctx` or existing events where possible; otherwise list the exact change under "needs from others".

## You cannot hear, and you must stay silent
- **Never play a sound out loud**, not for a test either. Render in Node, or in the browser with `OfflineAudioContext`. To test the running game use an audio context without an output
  (`new AudioContext({ sinkId: { type: 'none' } })` behind a dev-only switch, e.g. `?soundtest`), with a log of what plays, how loud and why. The mute setting stays off-limits.
- So prove quality with numbers and pictures, and be honest: "measured" is not "sounds good". Write `tools/sound/check.mjs` (under a minute) for every baked file: peak and loudness against its class, no DC,
  no click at start or end, no jump at a loop seam (compare the seam with the rest of the loop), attack time, share of energy above 250 Hz (what a phone speaker keeps), pitch within 10 cents of the D major pentatonic,
  variations really different, total size and decoded memory. Give it a self-test with broken files that it must catch. Look at spectrograms (`ffmpeg showspectrumpic`, ffmpeg is installed) next to each other, one sheet for each group.
- Use what is known about the real sound: an impact gun is a train of hits at 15 to 25 per second with a metal ring; a struck object has modes at fixed ratios that die at different speeds, high ones first; an
  engine is firing pulses through a pipe, 2 per turn in a four-cylinder. A sine with a gliding pitch is what we are getting away from.

## Deliverables
1. **Bake tool** `tools/sound/bake.mjs`: recipes as code, one file per family, with shared parts (modal strike, noise bursts, pour, engine pulses, small room, soft saturation). The same input gives the same bytes. Baking everything
   takes under a minute, `--only <id>` a second or two. Baked files are committed; find a format that `decodeAudioData` reads in iOS WKWebView and Chromium alike, without gaps in loops, and say why you chose it.
2. **Player** `src/audio/`: loads and decodes in the background after the first tap, buses (interface, player, world, ambience, music) with a limiter at the end, variations without back-to-back repeats, priorities and a limit of
   voices, a gap per sound as today, ducking for big moments, running loops with `set({ speed, load, vol, pan })` and clean ends. Suspend, resume, silent switch and mute as today. While the bank is not loaded: silence, never an error.
   All old names of `ui.sfx()` keep working. A sound that is not made again yet falls back to the old one.
3. **Pilot set**: `click` (down and up), `pickup`, `drop`, `pay`, `charge`, `cash` and `coin` (climbing the scale over a pile), `upgrade`, `unlock`, `error`; the five repairs as their own running sounds and `fix`; `done` rising with the
   streak; `lift` up and down; `honk` for 4 kinds of car; `engine` start and a **running engine** for compact, sedan, van and sports while cars drive, idle and leave (player's car in front, others placed, at most 4 at once); steps of the
   player on concrete and asphalt, matched to the walk animation; the garage ambience.
4. **Listening page** `docs/sound-overhaul/listen.html`, for the user, nice and simple, in Turkish: old | new side by side for each sound with one tap each; a slider that revs each engine; "1 minute in a busy garage" old and new as one
   mixed recording (rendered offline from a real log of the game's sounds); a small field to note what they do not like. Nothing plays before a tap; the page ignores the game's mute setting (it is for listening). Works at 430 wide.
5. **Two music sketches**, 30 to 40 s each, only on that page, not in the game: "radio in the garage" as in the design, clearly different from each other. Say in one line what each is like.

## Check
Bake twice, same bytes. `check.mjs` clean. In the game with `?autoplay&save=sound&soundtest`: a new garage and a late one (dev tool), 3 minutes each: from the log, no sound without a cause, no loop left running after its car is gone,
the pause panel, the background, another tab, the world rebuild (ferry); how many at once, how many a minute for each sound; frame time with sound against none. Then the listening page: every button changes state and starts the right file
(test with an audio context without output). `npx vite build` contains the files, and their size.

**Session plan**: this may be two sessions. A good place to hand off is after the player, the bake tool and the first ten sounds.
