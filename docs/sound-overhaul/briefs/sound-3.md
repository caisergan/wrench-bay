# Role `sound`, step S3: test drive, star customer, perfect turn, Flame Rod, Platinum Club

Port 5213. Read `docs/asset-remake/briefs/common.md`, `../DESIGN.md`, `../reports/sound-2.md`, `tools/sound/README.md` if there is one, then the sound tables in `docs/gameplay-overhaul/reports/gameplay-5b.md` (13 names: moment and wish of each) and "When it burns" in `docs/asset-remake/reports/hotrod.md`. The user has not listened yet: keep the
language of S1 and S2 (warm, wooden, F# pentatonic), add nothing that would have to be decided first.

## Make
1. **G5b, all 13 names** `names.mjs` lists as silent: `perfect-turn`, `drive-go`, `gate-pass`, `cone`, `tyre-squeal`, `coffee-spill`, `coffee-drip`, `drive-done`, `drive-perfect`, `star-arrives`, `step-done`, `photo`, `star-done`. `perfect-turn` is heard most of all, often 20 times in five minutes: short, bright, never tiring, one step
   higher for each hit in a row (the event has the row). `gate-pass` climbs the scale from gate to gate, so that a clean ride plays a little tune.
2. **Flame Rod**: `flame-rev` (the engine blips and the pipes roar, 0.8 s, with the car's own engine sound underneath) and `flame-pop` (one or two dry pops when the gas is lifted). While driving nothing calls `flame-pop` yet: the car reports `model.onFlame((e) => ...)` with `'burst'` or `'pop'`; wire it where project cars and customers' cars
   get their engine sound (a line or two in `src/audio/*` or, if it must be, `src/game/project-car.js`). Fire far away is quiet, `ctx.sfxAt` does that.
3. **Platinum Club**: the gameplay is being built right now (`gameplay-3`), it calls these names: `club-arrive` (a fine car rolls to the carpet, a soft two-note greeting), `club-flash` (camera and a tiny whine of the flash), `star-fill` (one of three stars is won: three steps of one chord, the event has n = 1..3), `star-crack` (a bump: dull thud and a
   small glassy crack, a pity and not a punishment), `polish-wipe` (cloth on lacquer, soft, repeats while polishing: no squeak that annoys), `polish-side` (one side is mirror: short shine), `polish-sweep` (all four in one round: a wide shine), `club-goodbye` (a car leaves with three stars: warm, a little proud, 1.2 s), loop `club-room`
   (a quiet grand room: distant glasses, low voices, by the number of guests; related to the lounge murmur). `polish` and `polish-side` of the project cars exist: reuse if they fit.
4. **Room**: the limit is now **4.2 MB and 24 MB decoded** for the whole game (change it in `check.mjs` and DESIGN.md). Layer from notes that are baked already wherever you can; say what the new ones cost. The busiest garage cut off about 27 short sounds a minute: look whether priorities can halve that.

**You own**: `src/audio/*`, `tools/sound/*`, `docs/sound-overhaul/*`, the bridge `src/ui/audio.js`. In `src/game` only the lines of point 2 (another agent works there: small, own commit).

## Check
`check.mjs`, `names.mjs` (0 problems; the club's names may be "never called" until G3 is in), the listening page with all new sounds in a section "New in S3" at the top (old | new only where an old one exists), a test drive and a star customer of one minute each as mixes, `tools/gameplay-check/run.mjs projectHotrod driveRules starShops`, one build.
Never play anything aloud: tabs silent as always, look at spectrograms and numbers.
