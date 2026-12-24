# Role `ui`, task 1: progress and hand-off

Session 1 ended here as planned (brief: hand off after the directions, the visual system and the HUD), at about 35 % of the context.
Branch `mc/agent-ui-5916746169524296`.

## Done
- **Directions**: `docs/asset-remake/ui/index.html` (A dashboard, B the box the toys come in). **B is chosen**, the reasons are on the page.
- **Visual system**: `src/ui/theme.css` (tokens; sticker, key, hold key, bar, chip, badge, counter, card, blister, panel with hang tab, sheet)
  and `src/ui/kit.js` (`TAB`, `keyHtml`, `makeKey`, `barHtml`, `setBar`, `counter`). All parts in all states: `docs/asset-remake/ui/parts.html`.
- **HUD**: `src/ui/hud.css`, `hud.js`. Cash, gems, goal bar with fame star and map, side stickers, boosts that drain, streak, hint, status
  chips, toast. Edge pointers only got the cream rim. Cash and gems roll to the new value.
- **Missions panel**: `src/ui/panels.css`, `panels.js`, `modal.js` (`makeModal({ tone, sub })` = new cardback; without `tone` = old panel).
  Rows are updated in place now, so a tap on Claim is no longer lost when numbers change.
- **Icons**: `src/ui/icons-toy.js`, 38 icons, rules at the top of the file. Mixed into `ICON` under the old names; the 38 old drawings are
  gone from `icons.js`. Sheet: `docs/asset-remake/ui/icons.html`. One-colour signs take their colour from `--ico`.
- **Pictures**: `src/ui/pics/` (README there). Baked before the build, about 12 KB each; `pic('sedan')` or `''`. There are sedan, sports,
  vip, lift, hero. `hero` is meant for the title screen.
- Old HUD, toast and mission rules are deleted from `ui.css`, which now imports the new files at its top.
- Fixed on the way: panels taller than the screen could not scroll (backdrop grid row); a closing panel swallowed the next tap for 0.2 s.
- Pictures old | new: `docs/asset-remake/img/ui-hud.jpg`, `ui-hud-close.jpg`, `ui-missions.jpg`.

## Verified in the real game
HUD at 430x932 (early, town), 375x667 (late save, 888B cash, 889K gems, streak of 28, two chips and a two-line hint) and 1280x800 browser view.
Boost start, running and cooldown. Mission claim with a real tap (400 -> 410 gems, stamp, toast), Esc closes a panel, Esc pauses, Esc resumes.
Shop, Fame, Map, Pause and all label kinds (`?uitest`) still work in the old style with the new icons. Fredoka loaded.

## Not verified
- No measurement of frame time or paint cost, on the Mac or an iPhone. Safe areas only by reading the CSS (no notch in the browser).
- The upgrade board and the pay dock were not opened after the icon change. Nothing was bought in this session.

## Next, in order
1. **Title screen** (`title.js`; its CSS is still in `ui.css`, move it to a new `title.css`): new logo drawing, `picUrl('hero')` as the car,
   play key, view picker, how-to line. Must keep: PLAY / CONTINUE, Enter / Space, arrow keys, `picking` layout, short windows.
2. **Job bubble** (`labels.js` case 'job', CSS `.wl-job`, `.jb`, `.ribbon`, `.mood` in `ui.css`, move to `job.css`). Idea: a repair-shop work tag:
   navy head strip with face and patience bar, cream part tiles below, gold for VIP. No navy outline. Keep every setter and the class
   names the JS sets (`urgent`, `vip`, `working`, `gold`, data-s, data-b). Never read layout per frame. Compare at 10 bubbles with `?uitest`.
3. Test buying on the board and paying on a pad, panels on top of each other, 375x667, browser view, `finish` check of the two docs pages.
4. Pictures `ui-title.jpg`, `ui-job.jpg` (old | new), then `reports/ui.md` and `STATUS: DONE`.

## Decisions
- Colours have one meaning each: teal = do it, claim, progress; coral = needs you, spend, close; gold = reward, fame, VIP, can afford.
  So Claim keys turned from coral to teal and the goal bar from coral to teal. Coral and teal on keys are deeper than in the world, for contrast.
- A mission you can not claim yet shows its reward as plain text, not as a grey button. "Resets every day" became "New every day" (fits 375).
- Icons for ideas (cash, streak), pictures for things (cars, lift). `lift` still shows the old lift model: bake again after `world`.
- Class names that other code reads stayed: `.hud-top .cash-pill .card .fame-badge .map-btn .stack .col-left .col-right`.

## Traps
- **Sound (user rule): tabs make no sound.** localStorage `wrench-bay-sound` = `off` is set for 127.0.0.1:5225 and 127.0.0.1:5209. On another port set
  it there first (open `/package.json`), and never switch it on. Close tabs when done.
- **Port 5215 is taken** by the `world` agent's picture receiver (`/tmp/world-tools/recv.mjs`). I used **5225**.
- Test saves on both ports: `ui-early`, `ui-garage`, `ui-town`, `ui-late`, `ui-max` (`/?autoplay&save=ui-town&view=mobile`). A welcome-back panel opens first; the
  first `.backdrop.open .btn` closes it. `?uitest` spawns its labels only after a real PLAY press: `/?nogame&uitest&save=ui-title&view=mobile`.
- `src/models/index.js` starts the engine (through `fx.js`), so the studio imports the model files one by one.
- Old class names can hit new markup (`.claim` did): grep `ui.css` before using a short name.

## Reading list
`theme.css`, `kit.js`, `hud.css`, this file; `title.js`; `labels.js` lines 50-65 and `addJobApi`; `ui.css`: search `job bubble` and `title`.
Skip: `panels-town.js`, `board.js`, `paydock.js`, `audio.js`, the rest of `ui.css`.

## From the lead, 2026-12-24
- The user approved the style. They looked at the Upgrades board and liked its layout: **keep that layout**, only give it the new material (cards, keys, chips), and keep everything about buying.
- Their one complaint: the ticks in the plan strip sat too low. Fixed (`.pl-t.own::after` in `ui.css`: a centred picture). Check every tick, icon and number for optical centring, zoomed in, before you hand over.
- The job bubble needs two more looks for the special jobs (`docs/gameplay-overhaul/ONLY-YOU.md` 1 and 2, `briefs/gameplay-5a.md`): **mystery** (one "?" tile; up to four small signs of what was seen, next to it) and **express** (a beacon-coloured
  head, the bar is the time left for the job). Add setters for them and samples in `?uitest`; the gameplay agent calls them later.
- New since your session: places can be "Soon" (`soon: true`, step G1). Look how the map and lists show it and give it the new material when you get to the panels.
- `src/ui/audio.js` belongs to the `sound` agent now. Keep calling `sfx(name)`; wishes for new sounds go into your report.
- This session: points 1 to 4 of "Next", then `STATUS: DONE`. All other panels, boards and labels come after that as task 2 in a fresh session.
