# people, task 1: progress

Port 5212. New code in `src/models/people/` behind the facade `src/models/characters.js`; the old model code is deleted.

- [x] mesh kit (`mesher.js`), skeleton and proportions (`skeleton.js`)
- [x] body, head, hair, hats, clothes (`body.js head.js hair.js hats.js outfits.js geometry.js`)
- [x] rig (`rig.js`: pose array -> bones, IK legs, IK hands), gait (`gait.js`), clips, contact acts, tools, `person.js`
- [x] player: looks right, walks and runs with planted feet (slide < 1 cm/s on average), seen in the preview and in the game
- [x] kit for all looks (`looks.js`, legacy.js deleted); all within 1,500 triangles by the lead's asset-check; customers got builds, hoodies, jackets, dresses, glasses, beards
- [x] paint suit in preview and game; phone adapter in the preview only (not seen in a real rescue call)
- [x] measurements against 5209, pictures, report (`reports/people.md`)

Task 1 is done. Open: idle width 0.35-0.43 m, iPhone performance, car entry / rescue phone / dispatcher radio not seen in the game.

## Session rule (from the user)
Stay under 60 % of the context window. Before every new part and every 15 tool calls run
`python3 /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/docs/asset-remake/tools/context.py --here`.
From 50 %: no new part. At 55 %: commit, write the hand-off here, end with `STATUS: HANDOFF`.
Good hand-off points: player finished and walking well; kit covers all looks.
