# Role `gameplay`, step G1: nothing is sold that does not work

Port 5217. Read `docs/asset-remake/briefs/common.md` (its rules apply; progress, report and pictures go to `docs/gameplay-overhaul/`), `../FINDINGS.md`, `../PLAN.md`, then TOWN.md
sections 4.3, 4.7, 4.13, 4.15, 4.16 and 6a, `src/core/state.js`, `src/config.town.js`, `src/game/town.js`, `registry.js`, `lounge.js`, `src/ui/townstate.js`, `src/ui/panels-town.js`.

**Why**: six places cost $738K together and do nothing, three upgrades have no effect, two missions cannot be finished. The player pays and gets nothing. The user wants this fixed first.

**You own**: `src/game/*`, `src/core/state.js`, `src/config.js`, `src/config.town.js`, TOWN.md. In `src/ui/*` only the small additions this needs: the interface is being redesigned, use the parts of
`src/ui/kit.js` and `theme.css`. Not yours: `src/models/*`.

## Deliverables
1. **"Opening soon"** for `vip`, `junkyard`, `diner`, `showroom`, `gas`, `quickfit`: one flag per property in the config (`soon: true`). Such a place cannot be bought; its plot has no pay pad, a sign says it
   opens soon; map and lists show it as "Soon" without a price; it is not the next goal, not counted in "6/28", and not needed for the ferry; its unlock chain, manager, missions, events and hints
   stay away too. Removing the flag brings everything back: that is how the later steps open a place. The dev tool still can give them.
   In dev builds warn in the console when a place without the flag has no system or facility, or one with it has.
2. **Old saves**: whoever owns such a place keeps it (never delete anything from a save). It shows as "Yours, opening soon" and starts working once the flag goes. No crash, no lost level, no negative counts.
3. **Make the dead upgrades real**, as TOWN.md 4.13 describes them, instead of hiding them: "Deep shelves" (`stock`), "Crew training" (`crew`), the garage manager. Lounge **tips** (4.7) with the existing tip
   tray model. The numbers are in the config; if one is missing choose a modest one and list it. Cards must say exactly what the upgrade does. If one of them turns out to be more than about 150 lines, mark it "soon" instead and say so.
4. **Search for more of the same**: every `PRO_UPGRADES`, `MANAGERS`, `UPGRADES`, `UNLOCKS`, `PAINT_UNLOCKS` entry, every property level and every boost: does the promised effect happen? Prove each with a
   number from a test, in a table in the report. Fix the small ones, report the big ones.
5. **Missions**: "Unlock 2 things" counts every kind of purchase that exists and is not given when too little is left to buy; "Give 2 VIPs a perfect service" only once the club works; "Earn $500" grows
   with what the player really earns (about 5 to 10 minutes of income). A mission that was already given and has become impossible is replaced, without losing progress on the others.

**Not now**: building the six places, new prices, a new pace, new rules for risk or streaks. Ideas go into the report.

## Check
Write `tools/gameplay-check/run.mjs`, plain Node where possible, finished in under a minute: every item for sale has an effect, no goal or mission points at a "soon" place, the ferry can be reached, saves of all presets in
`src/dev/actions.js` load before and after (use copies with owned "soon" places). Then in the browser with separate save slots (`?save=g1-...`): a new game up to the first town purchase (use the dev tool to speed up),
the `town`, `late` and `max` presets, the map, the missions on a new day, tips landing on the tray. Compare the old game on port 5209. Never touch the user's own save or port 5190.
