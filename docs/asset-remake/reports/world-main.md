STATUS: DONE

# world-main: salvage yard, showroom, diner, gas station, quick-fit, ferry terminal, filler houses

Branch `mc/agent-world-2971029662677688`, seven commits, not pushed. Pictures (old and new side by side): `docs/asset-remake/img/world-main-{junkyard,showroom,diner,gas,quickfit,ferry,fillers}.jpg`; diner, gas and quick-fit show
levels 1, 3, 5 with the old ones on top. `src/models/buildings-main.js` is only a front now, the models are in `src/models/world/`. Depot and academy were done before (`reports/world-home.md`).

## Built
| Piece | The big idea from above | Triangles old / new | Draw calls | Shadow triangles |
|---|---|---|---|---|
| Salvage yard | gantry crane as wide as the yard, its magnet moves a car body between two stacks | 7,278 / 10,620 | 22 / 9 | 6,832 / 1,586 |
| Showroom | the face of a giant classic car, the name in its grille | 6,628 / 6,424 | 30 / 19 | 2,580 / 540 |
| Diner, 1 to 5 | chrome railway diner with a giant steaming cup | 1.07x to 1.42x | 6 to 11 / 6 to 7 | less at every level |
| Gas station, 1 to 5 | fuel pump as big as a car on the kiosk | 1.21x to 1.31x | 8 / 6 | less |
| Quick-fit, 1 to 5 | winged tyre on the roof | 1.07x to 1.22x | 9 to 15 / 6 to 10 | less |
| Ferry terminal | lighthouse with the station clock | 1,046 / 1,238 | 10 / 9 | 968 / 670 |
| Four filler blocks | six shops, each with its trade as a giant thing on the roof; four family houses | 13,276 / 11,866 | 2 meshes a block | 12,136 / 11,738 |

- **Yard**: everything tall stands north of z = -35.4 or on a fence line. The gaps between the stands, the pusher's place and the gate are free. The stands are paint now: the old ones were 10 cm high and swallowed the wheels.
- **Showroom**: no ropes, nothing across the door, nothing on the floor but the desk. The six collection pictures are one canvas, each classic with its own shape.
- **Levels**. Diner: terrace; DINER sign and flashing pole sign; second car with a milkshake; roof terrace. Gas: second pump; third pump, wash bay; lamps, chargers; market. Quick-fit: second bay; tyre tower, bench; glass roof;
  crew floor. Hatch, tills, doors, bays and pads sit where the config puts them.
- `SignSheet` packs its cells better; `glassRoof` is new in `home-kit.js`; `snap.js` can show all levels of a place in the running game.

## Fixed on the way
The ferry's barrier swung 3.5 m into the ground when it opened (old game too). It goes up now.

## Checks
- `run.mjs main`: 24 assets, 0 failures (11 warnings about single normals). `run.mjs home` and `props`: 0 failures. `compare-old.mjs`: all identical. Production build works.
- Town views without cars and people, same save (businesses at level 3), 430 x 932, one measurement each: draw calls, triangles of the picture; then of the shadow pass.

  | View | Old | New |
  |---|---|---|
  | yard | 58, 81,240; 53, 110,780 | 74, 70,072; 74, 73,882 |
  | showroom | 63, 53,780; 31, 75,492 | 52, 44,648; 31, 66,197 |
  | diner | 53, 51,062; 82, 130,816 | 56, 70,296; 104, 76,419 |
  | gas | 49, 70,612; 51, 96,784 | 58, 60,599; 60, 64,020 |
  | quick-fit | 61, 53,764; 35, 62,408 | 69, 48,819; 36, 55,226 |
  | ferry | 63, 45,112; 38, 59,972 | 67, 43,451; 34, 49,405 |

  **Five of six views have more draw calls than the old game**, although every building has the same number or fewer. In the yard view the game's own tarps and boards are new; for the rest I did not look which objects it is.
  The filler blocks add two calls each, because they were part of the merged street mesh before.

## Seen in the running game
- A wreck bought at the yard: tarp off, pushed out from behind, through the gate to the kerb. Nothing was touched.
- A finback sold in the showroom: the buyer walked round it, got in, the money lay at the desk. I did not see the car drive out through the door.
- Diner, gas station and quick-fit at all five levels, placed in the running game. Quick-fit's lift with a sedan on it and the sparks: driven by my script, because the gameplay does not exist yet.

## Not verified
- Nothing on an iPhone. No purchase or level-up of these places on the building site. No visitor's car driven along `VISITS`: I checked the posts against the path by calculation only.
- The ferry's barrier was checked by numbers, not watched. The avenue houses on the east side are not in the picture.

## Needed from others
1. **Gameplay (businesses)**: gas station and quick-fit have no solids in `town.js`, so the player would walk through them. `gasSolids(level)` and `quickfitSolids(level)` return the boxes. A car on a quick-fit lift stands at `LIFT_DECK + liftHeight(i)`.
2. The old canopies carried the names a second time (PUMP & GO, QUICK-FIT). The new rims are thin so that they hide no car, so the name is only on the building and the price tower.
3. **Role for streets**: the row of houses north of Rope Walk (`buildBackdrop` in `env-town.js`) is still old and now stands right behind the new ones.
