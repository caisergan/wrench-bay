# Role `sound`, step S4: diner, pumps, pit stop, street, fishing, time trial, cat

Port 5213. Read `docs/asset-remake/briefs/common.md`, `../DESIGN.md`, `../reports/sound-3.md`, `tools/sound/README.md`, the "sound" lines in `docs/gameplay-overhaul/reports/gameplay-4.md`, parts 3 and 4 of `docs/gameplay-overhaul/briefs/gameplay-4.md`, part C of `docs/gameplay-overhaul/ONLY-YOU.md`, `docs/asset-remake/reports/play-props.md` (what moves, and when).
This step makes **all sounds the game still needs**, before the play that calls them is finished: names and events below are fixed, the gameplay role uses the same list. The user has not listened yet: keep the style of S1 to S3.

The mood of these places is lighter than the garage's: a sunny diner, a tidy petrol station, a pit lane that shows off, a quiet quay, a cat. Everything still in D major pentatonic, everything with a cause you can see, everything small enough to hear fifty times.

| Name | Moment | Wish |
|---|---|---|
| `plate-up` | the cook puts a plate on the hatch | a bright counter bell, one "ting", soft, never twice within 0.4 s |
| `plate-take`, `plate-down` | plate on the tray, plate on the table | china on tin, china on wood; row in the event: a step higher per plate in one go |
| `tip` | coins of a guest in the hand | two small coins, not the cash register |
| `terrace-clap` | four plates without a mistake | six to eight people clap for 1.5 s, a happy "hey" in it |
| `lunch-open`, `lunch-table`, `lunch-done` | lid of the box, box on the crew table, one of the crew has eaten | tin latch; tin on wood; a contented "mmh" and a mug |
| `pump-nozzle` | nozzle taken from its rest or put back | metal hook, a short hose slap |
| `pump-flow` (loop) | fuel runs, event `x.fill` 0..1 | a round gurgle whose pitch climbs with the fill like a bottle; slower near the end |
| `pump-perfect` | stopped on the round number | "clack" and a two-note chime, in step with `perfect-turn` (row up to eight) |
| `pump-stop` | clicks off by itself or let go early | only the "clack" |
| `globe-on` | three round numbers in a row, the globe on the roof lights up | a warm swell with a neon tick |
| `pit-ready`, `pit-go` | mat lights up; stopwatch starts | two soft beeps; one bright one |
| `wheel-off`, `wheel-on`, `wheel-drop` | wheel pulled off the studs, pushed on, put on the floor | rubber and studs; a deeper one; a bounce and a half |
| `pit-gun` | impact gun at a wheel, 0.5 to 0.8 s | shorter and brighter than the garage's, it must feel fast |
| `pit-done` | time stops, event `x.band` 1..3 | bronze, silver, gold: one chord that gets wider; gold with a small cheer |
| `pit-record` | own record beaten | a flourish of four notes, once |
| `bus-stop`, `bus-go` | doors open with a hiss, doors close and it pulls away | air brake, folding door |
| `car-by` | an ordinary car passes on the street, nobody of ours | tyres on asphalt, very quiet, from its side; three kinds |
| `ferry-in` | the ferry docks | rope and fender creak, a low horn far away |
| `rod-cast`, `float-plop`, `float-dip`, `rod-strike` | swing, float lands, a bite, the pull | whip of air; small plop; two quick dips you can react to with your eyes shut; line gets tight |
| `reel` (loop) | reeling in, event `x.load` 0..1 | ratchet that slows and lowers under load |
| `fish-out`, `fish-away` | catch breaks the surface; it got away | splash with drops; a plop and a small sad slide of two notes |
| `catch-new`, `catch-gold`, `catch-odd` | new on the board; the golden one; a boot, a hubcap | a card flips and a chime; a shine; a comic bonk with water in it |
| `trial-light`, `trial-go` | the arch's three lights, green | three equal beeps and a longer one an octave up |
| `trial-lap`, `trial-medal`, `trial-record` | over the line; medal `x.band` 1..3; own best time | crossing "whoosh" and a stop click; as `pit-done` but metal; as `pit-record` |
| `ghost-by` | the ghost overtakes or is overtaken | airy, no engine |
| `cat-meow`, `cat-chirp`, `cat-purr` (loop), `cat-eat`, `cat-jump`, `cat-land`, `cat-coin`, `cat-yawn` | calls (at least five variants), greets you, stroked or asleep close to you, at the bowl, up, down, lays a coin at your feet, wakes up | a real small cat, warm, never shrill, never a cartoon; purr felt more than heard, also on a phone's speaker |

## Rules
- Limits go up for this step, the last one with new sounds: **4.9 MB in the app, 27 MB decoded**. Share pieces between names where the ear allows it (bands of `pit-done` and `trial-medal`, coins, claps, splashes).
- At most 16 at once and the rules of S3 stay. The diner at full level beside the garage must not push the player's own sounds out: check with `play.mjs garage` and a new scene `diner`.
- `src/audio/sounds.js` has one line of stand-ins for the diner from the gameplay role: replace it. Loops and places (`pump-flow`, `reel`, `cat-purr`, the diner's murmur, `car-by`) go through `src/game/soundscape.js`, written so that they stay silent while the thing they listen to does not exist yet. That file is the only one in `src/game` you may change; `gameplay-4-2` works in the others.
- Haptics as decided: only what the player does.

## Check
`check.mjs`, `names.mjs` (0 problems; names may be "never called" until their play is in), the listening page with a section "New in S4" on top, one minute of a full terrace and one of a pit stop as mixes, `gameplay-check` jobs `dinerHand lunchRun`, one build. One browser tab for the page, silent, closed after the look. Report `../reports/sound-4.md` with the list of names, events and sizes.
