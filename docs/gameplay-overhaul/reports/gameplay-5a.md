STATUS: DONE

# G5a: special jobs only the player can do

Branch `mc/agent-gameplay-1564524633482209`, with `asset-remake` merged twice (job bubble, service cars). Not pushed. The work is up to the commit before this report.

Every 2 to 3 minutes a car pulls up at a painted star in front of lifts 3 and 4, and only the player can do its job. A player who takes these jobs earns
about 1.5 times what an idle one does. Ignoring them costs nothing.

## What is new
- **Offer** (`src/game/specials.js`): the driver waves beside the car for 40 s. Walk up, stand still, you are in. Nobody comes: a shrug, and it drives off.
- **Express job**: ambulance, fire chief, police or race car, 2 or 3 parts, a big ring on the floor that runs out. In time: the sum on the bubble, a salute, lights
  and siren on the way out. Late: a normal car.
- **Mystery fault**: "?" on the bubble and four check spots. All nine clues are there. For the wheel the lift lets the car down until it just turns, for the tail onto its
  wheels: that is what a mechanic does, and it makes the wobble and the lean visible from the game camera.
- **Board** beside the roof sign: one row per part, a drawing for each symptom solved.
- **By your own hand**: golden wrench (15), sparkling boots (25), gold frame (40), applause (60 and every 20). Count and record are saved.
- **Dev tool**, Play tab: buttons for every service car and fault, and the count by hand.
- TOWN.md 4.18 describes it all. Another kind of job (G5b) is one file plus `registerSpecial`.

## Numbers I changed, and why
| Brief | Now | Why |
|---|---|---|
| pay x4 / x3 | 4 to 11 / 3 to 9 average cars, growing until the garage is complete; the bubble shows the sum | the first version reached only 1.2 to 1.3 x idle; one part x3 paid less than a normal car |
| next offer after 120 to 180 s | 85 to 125 s | with the job itself that is one every 2 to 3 minutes, as the design asks; before it was about 3.5 |
| express 45 to 70 s | 18 to 45 s | the shortest way takes 6 to 12 s: 45 s would have had no tension. The very first one gets half as much again |
| every fault always shows all its signs | in 60 % of the cars one sign keeps quiet | the tail alone always gave the answer. Nothing ever lies: "fine" means nothing to see there today |

## Checks
- `node tools/gameplay-check/run.mjs`: **563 ok, 0 failed, 53 s**. New: 200 offers at four stages, played well, slowly, wrongly, ignored, left alone and left for town. Every one ended, no lift
  stayed blocked, the garage never stopped, the crew never touched one. Also the forbidden moments, a save in the middle of every phase, old saves, all check spots between full lifts.
- Income over 20 minutes, `tools/gameplay-check/income.mjs`:

  | Finished garage | Idle | Active, no specials | Active with specials |
  |---|---|---|---|
  | `garage` preset, 3 runs | $67K | $81K (1.21) | $103K (**1.54**) |
  | `late` preset, 2 runs | $192K | $223K (1.16) | $281K (**1.46**) |

- Second mechanic to garage complete: 6.2 min before, 6.3 min when every offer is ignored (16 runs each, inside the noise). About 3.2 min for an active player, with or without specials.
- Browser at 430x932, sound off: express in time and late, mystery right and wrong, one ignored, one left alone (handed over after 45 s), all four honours, every clue. The ring reads well. The bubble moves up while
  you look at the nose, so it hides no clue. The bot steered most of this through the game's joystick.
- Production build works.
- Videos, no sound: `/tmp/wb-assets/g5a-express.mp4` (2.2 MB), `/tmp/wb-assets/g5a-mystery.mp4` (3.4 MB). Pictures: `pictures/g5a-*.jpg`.

## Found on the way
- **Fixed: the scrap bin threw away parts during a delivery on lift 4.** Its reach covers part of that work mat. It now only takes parts from somebody who stops beside it, off the mat.
- **Not fixed, not mine: about 1 in 20 cold loads started without the game.** The town and the menus show, but nothing moves (`initGame failed: Failed to fetch dynamically imported module`). I saw it only in headless Chrome
  under load, also in a production build, and just as often in the build from before this step (2 of 24, now 1 of 24). I do not know whether an iPhone can hit it. Suggestion for `src/main.js`: try that import again once or twice.

## Decisions and assumptions
- The car never goes through the car wash, and its driver does not sit in the lounge: they watch beside the lift and get in there.
- A late express job does not reset the count by hand. The brief left it open, and nothing here should punish.
- The count only looks at the main garage, not at the Spray Bay.
- Outside my list: `wipeLeaks()` in `src/models/leak.js` (old oil stains under a mystery car would have been a false clue) and the card in `src/dev/tabs-game.js`. `src/ui` is untouched.

## Not verified
- No person has played it, and it was not tried on a phone. That people need 1.7 times the shortest way is my estimate. If express feels too easy or too tight, change `SPECIALS.express.human`.
- In 20 minutes the bot lost at most one or two jobs. People will lose more and earn a little less than 1.5 times.

## Needed from others
- **`sound`**: these names are called and silent until they exist. All go through `ctx.sfxAt`.

  | Name | Moment | Wish |
  |---|---|---|
  | `offer`, `offer-bye` | car stops at the star; driver gives up | friendly double honk; a soft "never mind", not sad |
  | `siren` | every 1.6 s while an express car arrives, and when it leaves in time | one short, soft whoop |
  | `express-go`, `express-beat` | ring starts; last 30 % of the time, one beat a second, then two | starting bell; light tick |
  | `express-late`, `special-won` | time over; job won | gentle, no buzzer; short fanfare |
  | `check-found`, `check-fine` | a check spot shows something; nothing there | "aha"; small ok |
  | `fault-tick`, `fault-knock`, `fault-click`, `fault-wobble` | on every beat of the clue (5, about 2, about 1 and 9 a second) | light metal tick; deep knock; dead starter relay; loose rubber with a hiss |
  | `fault-sag`, `fault-blueSmoke`, `fault-blackSmoke`, `fault-flicker`, `fault-drips`, `fault-fine` | the same (5, 6, 1.6, 9 and 2.6 a second; `fine` once) | air; soft putter; rough cough; electric crackle; drop; nothing |
  | `mystery-right`, `mystery-wrong` | the part fits; it hops back | click and chime; rubbery "nope" |
  | `honour`, `applause` | an honour is reached; crew claps for 2.4 s | sparkle; five people clapping |

- **`people`**: `salute`, `clap` and `foldArms` are registered from `src/models/special/people.js`. They could move into `clips.js`.
