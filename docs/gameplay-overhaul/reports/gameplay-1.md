STATUS: DONE

# G1: nothing is sold that does not work

Branch `mc/agent-gameplay-1564524633482209`, work up to commit `03fad16` (this report is the commit after it). Not pushed.

The six empty places are no longer for sale, the dead upgrades work, and every mission can be finished. I checked each finding in the code first: all of them were true.
I also found one more case of paying for nothing, and fixed it: whoever bought the $2M ferry ticket and tapped "Not yet" could never sail.

## What changed
1. **Opening soon.** `soon: true` on `vip`, `junkyard`, `diner`, `showroom`, `gas`, `quickfit`. No pay pad, a sign on the plot, "Soon" without a price on the map. Not a goal, not
   counted (now x/10 instead of x/28), not needed for the ferry, not announced by fame levels, no club manager, no missions. Deleting the flag brings it all back. Dev builds warn when flag and code disagree.
2. **Old saves.** Owners keep these places and their levels ("Yours, opening soon"). The Platinum Club has no building model yet, so its lot stays green with the sign.
3. **Dead upgrades made real.**
   - Deep shelves: +1 part on every shelf and paint tank. More than 5 parts stand in two columns.
   - Crew training: all staff work and walk 10 % faster per level.
   - Lounge tips: 8 % of the bill, 15 % in the Grand Lounge, left on the tip tray.
   - Floor managers (garage and Spray Bay): they carry the cash from every bay to a safe. The safe's cash is saved.
   - The texts on these cards now say exactly this.
4. **Missions** (`src/core/missions.js`). "Buy 2 new things" counts every purchase made with cash. "Earn" asks for 7 minutes of measured income ($500 for a new player, $49K mid town, $200K maxed).
   Impossible missions are swapped and the others keep their progress. Two new ones fill the gaps: "Finish 30 repair jobs" and "Wash 10 cars".
5. **Ferry ticket.** A free "Set sail" pad stays at the pier, also after a reload.
6. **Fame panel.** The classics wall and the golden wrenches are hidden while nobody can earn them.

## Everything for sale, measured
All 48 entries have an effect. The full list is in `gameplay-1-effects.md`; these are the ones that did nothing before, or only part of what they promised:

| For sale | Before buying -> after |
|---|---|
| Deep shelves, level 6 | a full shelf holds 4 -> 10 parts, a paint tank 4 -> 10 |
| Crew training, level 6 | mechanic walks 3.1 -> 4.96 m/s and works 1.52 -> 2.43; valet 3.4 -> 5.44 m/s; painter works 1.52 -> 2.43 |
| Harbor Lounge | $1,493 in tips from $19,591 of bills (7.6 %) |
| Grand Lounge | $2,596 in tips from $17,684 of bills (14.7 %) |
| Garage manager | $0 -> $16,874 of $18,231 in the safe after 2 minutes |
| Spray Bay manager | $0 -> $25,104 of $29,581 in the safe after 2 minutes; the town's offline income $2,884 -> $3,445 a minute |

## Checks
- `node tools/gameplay-check/run.mjs`: **465 ok, 0 failed, about 10 s**. It runs the real game in Node. It covers the rules, the ferry, the missions and the saves of all six presets (with and without the
  six places, also in older formats, before and after the flags go). It fails when something new is sold without a measured effect. With Deep shelves switched off on purpose, it failed as it should.
- Production build works.
- Browser, own save slots, sound off: new game up to the tow truck bought at its pad (sped up with the dev tool), `town`, `late` and `max`, map, missions, claiming, tips on the tray ($1,733 collected),
  both safes, the ferry with "Not yet", reload and sailing. The port 5209 map is in `pictures/map-before.jpg`, the new one in `map-after.jpg`.

## Decisions and assumptions
- No prices changed, but tips are new income: 8 to 15 % on top of the garage's bills.
- Numbers I chose because none existed: manager walks 2.6 m/s, 7 minutes for "Earn", 30 repair jobs, 10 washes.
- A customer whose car is done before they reach the lounge leaves no tip.
- Offline earnings and gem-shop cash no longer count for "Earn".
- Outside my list, only small edits: `src/dev/actions.js` and `src/dev/tabs-game.js` (presets, missions, "opens soon" label).

## Not done or not verified
- Not tried on a phone, and no long play session by hand.
- "New day" was tested in Node and with fresh presets, not by waiting for midnight.
- Not built, and not promised on any card: vending coins, the barista and arcade, the extra fame of the Grand Lounge, town events, golden wrenches.
- Truck tuning only helps when the player drives, not the hired tow driver. The card says so now.
- `?uitest&open=missions` shows the real missions, no longer sample data.

## Needed from others
- **User:** should the garage earn only half offline without its manager? TOWN.md 4.17 says so, the game pays it in full. I left it, because it would lower everyone's income.
- **Models:** a `setState('soon')` for `createForSaleSign()`. Until then `src/game/soon-sign.js` puts its own board on that sign; "OPENING" is small from the game camera, "SOON" reads well.
- **G2 to G4:** to open a place, register its system, delete its `soon` flag and add its effect to the check.
