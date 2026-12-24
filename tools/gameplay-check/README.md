# Gameplay check

`node tools/gameplay-check/run.mjs` proves that nothing is sold that does not work. It runs the real game (state, world, staff, cars, models) in
plain Node, with stand-ins only for the renderer, the interface and the joystick (`lib/`). About 15 seconds, four processes.

| Job | What it checks |
|---|---|
| places | `soon` flags match the code (`auditPlaces`), such a place has a sign but no pad, price or manager; the dev tool can still give it |
| goals | the top card's goals never lead to a "soon" place, the ferry is the last goal and can be bought, removing the flags brings all 28 levels back |
| missions | only missions that can be finished, every kind of purchase counts, impossible ones are swapped, "Earn" follows the income, old saves keep progress |
| saves | every dev preset, with and without the six places, new and older formats: loads into a running world with and without the flags, loses nothing |
| garage, paint, upgrades, wash, lounge, dispatcher, managers, paintAndFerry | the measured effect of everything that is for sale |

A new entry in a shop table (`UNLOCKS`, `PAINT_UNLOCKS`, `VIP_UNLOCKS`, `UPGRADES`, `PRO_UPGRADES`, `MANAGERS`, `BOOSTS`, `PROPERTIES`) fails the check until a job
measures its effect with `t.row('TABLE.id', promise, measured, pass)`. `--table` prints that table, job names as arguments run only those.
