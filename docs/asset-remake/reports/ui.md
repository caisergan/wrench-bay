STATUS: DONE

# Role `ui`, task 1: the visual system and the pilot of the new interface

Branch `mc/agent-ui-5916746169524296`, code up to commit `1b6e3ba`, then this report. Two sessions. Pictures old | new: `docs/asset-remake/img/ui-hud.jpg`, `ui-hud-close.jpg`,
`ui-missions.jpg`, `ui-title.jpg`, `ui-job.jpg`.

## Built
Session 1: two directions (`docs/asset-remake/ui/index.html`), the chosen one ("the box the toys come in") as a visual system
(`src/ui/theme.css`, `kit.js`), HUD, Missions panel, 38 icons, menu pictures rendered from the 3D models (`src/ui/pics/`).

Session 2:
- **Title screen** (`title.js`, `title.css`): the world in the window, the logo as a sticker on it, a printed card below with the car, the
  words, the view picker and a teal PLAY key. The world tags are hidden behind it.
- **Logo** (`logo.js`): drawn from scratch as SVG, no font. The Y of BAY is an open-end wrench. Sheet at four sizes: `docs/asset-remake/ui/logo.html`.
- **Job bubble** (`label-job.js`, `job.css`): a repair-shop work tag. Navy strip with face and patience bar, one tile per part, a tip with an
  eyelet; gold card for VIP. All old setters work as before.
- **Two special looks**, with 12 new icons (`icons-job.js`). `null` takes either off again:
  - `label.setMystery(['tick', 'fine', ...])`: parts still needed show "?", next to them up to four signs. Names: `fine tick knock click wobble sag
    blueSmoke blackSmoke flicker drips`. `[]` = only the "?". The game keeps the real part in `setJobs`; it shows once its state is `ready` or `done`.
  - `label.setExpress(timeLeft 0..1, '#colour')`: beacon strip in that colour (red without one), the bar is the time left. It covers the patience until `null`.
  - Samples: `/?nogame&uitest=job&save=<slot>&view=mobile`, then PLAY.
- **Optical centring**: a tool that measures the real ink of texts and icons in their boxes (`docs/asset-remake/ui/centre-check.js`). 22 icons and
  several labels sat 0.5 to 1.5 px off and were moved to the middle.

## Checked in the browser
| What | Result |
|---|---|
| Board: 80 ms tap, 300 ms hold, full hold | $0, $0, $420 spent and Lift 3 built |
| Board: a boost, full hold | $95 spent, Move speed 1 -> 2 |
| Pay on a pad (Harbor Lounge) | 251,456 -> 226,456, level 1 -> 2, "Bought!" then the dock leaves |
| Missions over the open board, Esc, Esc, Esc | closes Missions, opens Pause (game paused), resumes |
| Title | PLAY by click, by Enter; arrow key and tap switch the view; CONTINUE for a returning player |
| Sizes | title, HUD and board at 430x932, 375x667 and 1280x800; job bubbles in the game at 430x932 and 1280x800 |
| Reused bubble | after mystery, express, VIP and ribbon it comes back plain |
| Centring | board: nothing more than 0.6 px off. HUD: what is left is raised on purpose (icons above a name plate, flame, star), plus the cash toast (0.8 px high). Plan ticks looked at 2.6 times enlarged: centred |
| Cost of 10 job bubbles, all changing every frame, on the Mac | best run 0.26 ms new, 0.24 ms old. Medians were 0.84 and 0.59 ms, but both jumped by more than that between runs |
| Production build | passes; one warning about `hireManager` in `townstate.js`, older than the remake |

The console showed "Script error." twice in the browser view, without a source. The project notes know it as noise; I did not trace it.

## Not verified
- Nothing on an iPhone: no frame time, no notch, no touch feel. The cost above leaves out painting.
- Buying was done with scripted pointer events, not a finger. Claiming a mission was tested in session 1 only.
- No game code calls the mystery and express looks yet; I saw them only in the samples.
- The last two nudges ("FULL" on the shelves, the text in the pay dock, 0.7 and 0.8 px low before) were not measured again.
- After the last centring fixes the Shop, Fame and Map panels were not measured again. In Fame a few texts are still 0.7 to 1.7 px low (old panel, comes with task 2).

## Decisions
- PLAY is teal, not coral: in the new system teal means "do it".
- A checked spot where nothing was wrong keeps a small teal tick (`fine`), so the player sees it was looked at.
- "Soon" places are not in this branch yet, so there was nothing to restyle.

## Needed from others
- **Lead**: `CONTRACTS.md` section 5 needs `setMystery` and `setExpress` (I may not edit it). Please look at the logo and the title before they go further.
- **gameplay**: call the two setters from step G5a. No sound wishes from this task.
- **world**: when the new lift is in, bake its picture again (`src/ui/pics/README.md`).

## Next: task 2
The remaining panels, the Upgrades board (keep its layout), pay dock, pad tags, other labels and banners still have the old material.
