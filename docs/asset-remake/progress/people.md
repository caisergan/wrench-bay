# people, task 1: progress

Port 5212. New code in `src/models/people/`; the facade `src/models/characters.js` still points at `people/legacy.js` until
the new factory is ready.

- [x] mesh kit (`mesher.js`), skeleton and proportions (`skeleton.js`)
- [ ] body, head, plain walker
- [ ] player
- [ ] kit for all looks
- [ ] all poses, paint suit, phone / radio adapter
- [ ] measurements against 5209, pictures, report

## Session rule (from the user)
Stay under 60 % of the context window. Before every new part and every 15 tool calls run
`python3 /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/docs/asset-remake/tools/context.py --here`.
From 50 %: no new part. At 55 %: commit, write the hand-off here, end with `STATUS: HANDOFF`.
Good hand-off points: player finished and walking well; kit covers all looks.
