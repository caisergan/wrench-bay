STATUS: MERGE POINT (part 1: speed, the voyage, the start, long play)

# finish-1, part 1

Branch `mc/agent-gameplay-1564524633482209`, not pushed. Chrome at 430 x 932, ratio 3 (the game draws at 2), production build only for the start. "Phone" below means that window, not a real phone.

| Aim | Result |
|---|---|
| No view dearer than the old game's dearest (641 draw calls) | met: 36 to 202 in all 14 views |
| Ferry square under 200 | met: 184 at most with the ship coming, unloading and loading |
| Voyage under 350 draw calls | met: 338 (was 539). Wide view 641 (was 814), measured before the last small changes |
| Voyage: nothing over 33 ms on this Mac | Chrome: met, 28.8 ms at worst. **WebKit: not proven**, see "Open" |
| The town's change | 19 ms in Chrome, 21 in WebKit (was 44 to 51), now spread over two frames |
| Nothing grows for good | two leaks found and closed; what still rises is a cache of car shapes that levels off |
| Start (2.5 times slowed down) | first picture after 2.1 s (perf report: 2.6 to 2.7) |

## New scenes (draw calls usual / most)
Quay 152 / 184, pier with fishing 90 / 106, time trial 84 / 158, Pump & Go with drivers and shoppers 77 / 85.

## What I changed
1. **Voyage**: things under 7 pixels in radius are left out from far away; the shadow map stands still from second 7.8, when the sun is low (cars driving just then have no shadow from there on); no new customers set out. Pixel comparison of the first two alone: at most 0.35 % differ. Picture `../img/finish-voyage.jpg` (above before, below after).
2. **While he waits for the ferry**: shaders, pictures, the lamps' places and the truck's shape are prepared in small steps, no longer several at once.
3. **Leaks**: every voyage left about 45 textures behind (people's bones, painted boards and floor marks). Textures now stay at 102 to 108 over three voyages; before 102 -> 235. Each car with a flat tyre left that tyre's shape behind.
4. **Hitch at the first car of a type** (50 to 90 ms in WebKit): the warm-up ran only behind the title screen, and in the app a returning player never sees that. The shapes are now worked out in steps while he plays. All 50 fingerprints of the models are unchanged.
5. The yard sets up its three wrecks after the first second, one after the other.
6. Small guard: "Set sail!" in a ferry window without a ticket does nothing (only a script could get there).

## Long play
| Run | Result |
|---|---|
| Three voyages, town built up again each time | textures 102 -> 108; shapes 486, 733, 874, 972: smaller steps each time |
| Two hours of late game | textures, shaders, listeners, page elements flat; shapes +884 in the second ten minutes, about +40 in the last; JavaScript 228 MB |
| 32 laps, 55 fish, every panel 20 times | the same shapes cache; nothing else grows |

The two hours ran before the change in point 4; the three towns ran after it.

## Open
- **WebKit, voyage**: four runs in real time had 92, 66, 90 and no frame over 24 ms as their worst before the change of town. The systems I timed point to the first car or truck of a type and to garbage collection. Point 4 aims at the first; **I have not measured the voyage in WebKit since**.
- After the first picture one block of 474 ms (slowed down) remains: the street gets its first cars in the same frame as the garage (`streets.js` fill, `traffic.js`, `cars.js`; partly not my files). One car a frame would spread it.
- Nothing measured on a real phone or in the simulator (part 2).

## Checks
- `gameplay-check`: 275 ok, 0 failed (saves, places, projectRules, guideTown, the five ferrySail jobs, ferryBlocked, ferryReload, ferryTurns1); catReload and findsReload green before the last changes. The whole suite was not run.
- `selftest` passed. `same.mjs`: 30 moments on the phone and 16 wide, all the same (before point 4).
- `asset-check`: everything clean except **13 failures "activity case"**: the hand is 3.4 cm from the suitcase, limit 3. Not from my work, I did not touch the people.
- `compare-old`: 1 difference, the ferry terminal, which I did not touch either.

New tools in `tools/perf/`: `voyage.mjs`, `scenes.mjs`, `long.mjs`; manual in their first lines, summary in `docs/performance.md`.
