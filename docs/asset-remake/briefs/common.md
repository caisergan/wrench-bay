# Common rules for every agent of the asset remake

You are building part of a full remake of the vehicles, people and animations of Wrench Bay, a three.js + Vite mobile game
(portrait iPhone, Capacitor). You work alone in your own git worktree and branch. Nobody can answer questions: when something
is unclear, take the reading that best serves `docs/asset-remake/DESIGN.md`, write the assumption in your report, go on.

**Read first**: `docs/asset-remake/DESIGN.md` (all of it: art direction, budgets, API contracts), then the files your brief
names. `CONTRACTS.md` section 3 onwards has the conventions of the code base.

**Set-up** (your worktree has no node_modules):
```
cp /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/pnpm-lock.yaml .
pnpm install --frozen-lockfile --prefer-offline          # never symlink node_modules, never add packages
npx vite --host 127.0.0.1 --port <your port> --strictPort # in the background; stop it when you finish
```
The old game (before the remake) runs at http://127.0.0.1:5209 for comparison. Do not touch ports 5209 and 5210.

**Looking at your work**: use the `search` MCP browser tools (load them with ToolSearch, open your own tab, close it at the
end; other agents use the same browser, so never touch tabs you did not open). Look at screenshots often, close up and at the
real game camera in portrait (430x932): fix what looks wrong before you go on. In the game use `?autoplay&save=<your role>`
so you never touch the user's save. A page that renders without errors is not proof that it looks good.

**Test bench** (in the repo since `lab`): `tools/asset-check/README.md`. `node tools/asset-check/run.mjs --type <ids>` checks the
assets you work on, without an argument it checks all 219 (about 20 s). Old models fail many checks: only your own must be clean.
Page: `/src/models/lab.html` (`ab=1` = old | new). Do not weaken a check; if one is wrong, prove it in your report.

**Time**: keep commands fast. Run independent checks side by side in one call (at most 4 worker processes in total, other agents
share this Mac), check only the ids you changed while you work and everything once at the end. A script you write should finish
in about a minute, unless a reliable answer needs longer. Never skip a check to save time.

**No sound (the user's rule)**: tabs you open must be silent. Search has no mute tool, so the game's own sound setting is switched off on
`127.0.0.1` ports 5209-5214, 5216-5219 and 5225 (`localhost` too for the ones in use). Never switch it on. On any other port, or in a private
tab, first open `/package.json` there and run `localStorage.setItem('wrench-bay-sound', 'off')`, then load the game. On other websites run
`document.querySelectorAll('video,audio').forEach((m) => { m.muted = true; m.pause(); })`. Close tabs as soon as you are done with them.

**Do not**: build or open the iOS app, start or create simulators, push, open PRs, touch other worktrees or branches, edit
files outside your ownership list. The disk is nearly full (about 7 GB free): no big files, no video dumps in the repo.

**Save as you go**: commit on your branch after every working step (small commits, plain English messages). Keep
`docs/asset-remake/progress/<role>.md` current (done / verified / next), so the work can be resumed if you are cut off. Write
one part at a time, never one giant file in a single write.

**Context limit (the user's rule): your session must stay under 60 % of its context window.** Check it from your worktree
root before every new part, and at least every 15 tool calls:
```
python3 /Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-remake/docs/asset-remake/tools/context.py --here
```
- From 50 %: start no new part; finish and commit the one you are in.
- At 55 %, whatever you are doing: commit, write the hand-off into `progress/<role>.md` (done, verified, half-done and where, next
  steps in order, decisions, traps you found, which files to read and which can be skipped), commit again, and end your turn with
  a message whose first line is `STATUS: HANDOFF`. A fresh session continues in your worktree from that file.
- Save context: read only the line ranges you need, never print a whole big file twice, let scripts print failures and totals only,
  cut long output with `head`, take screenshots at scale 0.5 and only when you will act on them, batch browser steps.

**When done**: write `docs/asset-remake/reports/<role>.md`, commit, and end with that report as your last message. First line
`STATUS: DONE` or `STATUS: BLOCKED`, then: commit SHA, what you built, the checks you ran with their real results, what you saw
in the browser, decisions and assumptions, what is unfinished or unverified, what you need from others. Say plainly what
does not work.
