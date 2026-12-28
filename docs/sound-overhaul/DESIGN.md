# Sound overhaul: design (by the lead, 2026-12-24)

The user on 2026-12-24: the game's sounds should be overhauled and designed again from scratch, by an agent.

## Today
43 one-shot sounds in `src/ui/audio.js`, each a few oscillators and filtered noise made at the moment of playing. No engine that runs while a car drives, no footsteps, no ambience, no
music. All five repairs sound the same, all cars start and honk the same, nothing has variations, and the chimes are in different keys, so a busy garage is a heap of beeps.

## Direction: "a toy garage on a wooden table"
Things sound like what the new models are made of, a little closer and warmer than in life.

| What | Made of | Sounds like |
|---|---|---|
| Cars | die-cast metal, rubber tyres | small but heavy: solid clicks, a rolling hum, a friendly engine with a body |
| People | vinyl | soft taps, cloth, short wordless voices ("hm!", "oh!", "yay") only for owners' moods |
| Garage | wood, tin, springs, air hoses | ratchets, an impact gun, a compressor, clunks with a short warm room |
| Interface | cardboard, stickers, moulded keys | card slides, sticker peels, a key with a down click and an up click |
| Rewards | a small glockenspiel, marimba and kalimba | clear notes, always in the same key |

## Rules
1. **One key.** Everything with a pitch is in D major pentatonic (D E F# A B), music included. Two sounds at once never clash.
2. **Often heard = small.** What plays many times a minute (paying, picking up, steps, wrenching) is short, soft and has 5 or more variations that never repeat back to back.
   Big sounds belong to rare moments (new place, fame level, garage complete).
3. **You hear what you do.** Every repair has its own sound: impact gun and wheel nuts (tire), a glugging pour (oil), clamps and a spark (battery), ratchet and a clunk (engine), spray and
   rattle can (paint). With closed eyes you know what is going on.
4. **It grows with the player.** Picking up a pile climbs the scale. Each car in a streak ends one note higher, up to 10. Filling a ring rises to its end.
5. **Real-world logic.** Every sound has a visible cause in the right place. A diesel van is not a sports car. An electric winch is not an engine. Nothing loops on when its cause has stopped.
6. **Phone speakers.** An iPhone speaker plays almost nothing below about 250 Hz: every sound must work without its bass, the bass is a bonus for headphones.
7. **Calm.** Limits on how many play at once, the same sound never piles up, ambience steps back when something big happens. Ten minutes in the busiest garage must not tire anyone.

**Kept from before** (the user decided these): sounds in the world fade past the edge of the screen (`ctx.sfxAt`, `ctx.hearing`); only what the player does vibrates the phone; the "a place needs you"
call stays recognisable; nothing announces what businesses earned while away; the iPhone's silent switch and the player's own music are respected.

## Layers
| Layer | Contents | Level |
|---|---|---|
| Interface and rewards | keys, panels, buying, claims, fame | in front |
| The player | steps, parts, wrenching, the car they drive | in front |
| World | other cars, staff, lifts, stations, machines | placed, fades with distance |
| Ambience | garage room, street, harbour with gulls and water, day and night | far back |
| Music | an idea to judge first: a small radio in the garage, soft and slow, quieter as you walk away; its own switch | behind everything, **only after the user says yes** |

## How it is made
- **Baked, not live.** Sounds are written as code (layers, struck-object modes, noise shaping, a short room) and rendered to files once by a Node tool, like the pictures of the interface. So they can be rich
  without costing the phone anything while playing. All of our own making: no downloaded sounds, no licences.
- Loops that must react (engine, tyres, spray, water) are baked in layers and mixed live by speed and load.
- Budget: at most 4.9 MB in the app, at most 27 MB decoded (raised for S3 to 4.2 and 24, for S4 to this; S2 ended at 3.35 and 19.6), at most 16 sounds at once, no dropped frame when the sounds load, first sound within 50 ms of its cause.

## Who judges
Agents cannot hear. They check what can be measured (loudness, clicks, key, what is left on a phone speaker, repeat rate) and look at spectrograms. **Only the user's ears decide**, on a listening page
with old and new next to each other. First a pilot of the most heard sounds, then the rest.

| Step | Contents | Status |
|---|---|---|
| S1 | engine for playback, bake tool, pilot set, running engines, garage ambience, listening page, two music sketches | **done**, integrated (af8a183). Report `reports/sound.md`, commands `tools/sound/README.md` |
| checkpoint | the user listens at http://127.0.0.1:5210/docs/sound-overhaul/listen.html: style, engines, music yes or no | asked 2026-12-24; S2 does not wait for it |
| S2 | everything else in town: wash, spray booth, tow truck, patio, ferry, harbour, night, owners' voices, sounds for the new gameplay (G2 to G5) | **done**, integrated. Report `reports/sound-2.md`. 3.35 of 3.5 MB and 19.6 of 20 MB decoded are used: more sounds (G3, G4, G5b, G5c) need a higher limit or shorter files |
| S3 | test drive, star customer, perfect turn, Flame Rod, Platinum Club | **done**, integrated (2026-12-25). Report `reports/sound-3.md`. 3.68 of 4.2 MB and 21.5 of 24 MB decoded are used |
| S4 | diner, pumps, pit stop, street, fishing, time trial, cat (limit 4.9 MB, 27 MB decoded) | **done**, integrated (78fe97d, 2026-12-25). Report `reports/sound-4.md`. 4.73 MB and 26.9 MB decoded: full, no more new sounds without taking something out |
| S5 | mix on a real iPhone together with `finish` | last |
