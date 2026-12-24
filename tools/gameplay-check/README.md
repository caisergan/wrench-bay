# Gameplay check

`node tools/gameplay-check/run.mjs` proves that nothing is sold that does not work. It runs the real game (state, world, staff, cars, models) in
plain Node, with stand-ins only for the renderer, the interface and the joystick (`lib/`). About 45 seconds, four processes.

| Job | What it checks |
|---|---|
| places | `soon` flags match the code (`auditPlaces`), such a place has a sign but no pad, price or manager; the dev tool can still give it |
| goals | the top card's goals never lead to a "soon" place, the ferry is the last goal and can be bought, removing the flags brings all 28 levels back |
| missions | only missions that can be finished, every kind of purchase counts, impossible ones are swapped, "Earn" follows the income, old saves keep progress |
| saves | every dev preset, with and without the six places, new and older formats: loads into a running world with and without the flags, loses nothing |
| garage, paint, upgrades, wash, lounge, dispatcher, managers, paintAndFerry | the measured effect of everything that is for sale |
| offersCrew, offersGarage, offersTown (2), offersLate (2) | 200 special jobs, 50 at each of four stages, played well, slowly, wrongly, ignored, left alone, left for town: every one ends, no lift is blocked, the garage never stops |
| specialRules | when an offer may come, what ignoring one costs (nothing), the lift the valet keeps free, saves in the middle of every phase, old saves |
| specialJobs | the clues never lie and always solve the fault, every check spot can be reached between full lifts, the express time against a real way, honours |

`lib/bot.mjs` is a player that steers the real joystick (repairs, drives, takes special jobs). `browser/page-bot.mjs` lets it play in the page.
`node tools/gameplay-check/income.mjs [runs] [stage | player ...]` compares what four kinds of players earn and how fast they complete the garage.

A new entry in a shop table (`UNLOCKS`, `PAINT_UNLOCKS`, `VIP_UNLOCKS`, `UPGRADES`, `PRO_UPGRADES`, `MANAGERS`, `BOOSTS`, `PROPERTIES`) fails the check until a job
measures its effect with `t.row('TABLE.id', promise, measured, pass)`. `--table` prints that table, job names as arguments run only those.
