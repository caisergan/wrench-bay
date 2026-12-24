# Role `ui`: progress and hand-off

Task 1 is done (two sessions): see `../reports/ui.md` for what was built, checked and left open. Next is task 2, in a fresh session.

## Task 2, in order
1. Upgrades board (`board.js`, rules in `ui.css`): **the user likes its layout, keep it**; only new material (cards, hold keys, chips) and everything about buying stays.
2. Pay dock, pad tags (`.wl-tag`) and the other labels (`.wl-station`, `.wl-till`, `.wl-timer`, `.wl-stars`, `.wl-call`, `.wl-emote`), banners ("Grand Lounge!").
3. Shop, Fame, Map, Pause, Pro Gear, Academy, welcome back, garage complete. "Soon" places (`soon: true`, gameplay step G1) when they are merged.
4. The old line icons left in `icons.js`; bake more pictures when `world` and `people` are in.

## Where things are
`theme.css` tokens and parts, `kit.js` helpers, `hud.css`, `panels.css` (Missions), `title.css`, `job.css`; `icons-toy.js` family, `icons-job.js` special jobs, `logo.js`.
`ui.css` holds only old material now, plus shared keyframes (`urgent`, `facePulse`, `bubblePop`).

## Decisions
- One meaning per colour: teal = do it, claim, progress; coral = needs you, spend, close; gold = reward, fame, VIP, can afford.
- Icons for ideas (cash, streak), pictures for things (cars, lift). A mission you can not claim yet shows its reward as plain text.
- Class names other code reads stay: `.hud-top .cash-pill .card .fame-badge .map-btn .stack .col-left .col-right`, `.title .play`.

## Traps
- **Sound (user rule): tabs make no sound.** `wrench-bay-sound` = `off` is set on 127.0.0.1:5225 and :5209. Set it first on any other port, close tabs when done.
- Port 5225 is mine, 5215 is taken. Another session or the user may close your tab: open a new one, never use theirs.
- Test saves on 5225: `ui-b1` (early garage, $59K), `ui-b2` (town), `ui-b3` (late, 888B). The first `.backdrop.open .btn` closes the welcome-back panel.
- `?uitest` and `?uitest=job` spawn labels only after a real PLAY press, so use a new save slot and no `autoplay`.
- Editing a file reloads the page: wait a second before you navigate, or the reload wins.
- Centring: `const { check } = await import('/docs/asset-remake/ui/centre-check.js'); await check()`. It can not see `::before` / `::after` pictures; look at those enlarged.
- New icons that sit off-centre: add them to `LOW` in `icons.js`.
- `src/models/index.js` starts the engine, so the picture studio imports the model files one by one.
- Short class names clash with old rules: grep `ui.css` first.
