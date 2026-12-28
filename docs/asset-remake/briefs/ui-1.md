# Role `ui`, task 1: the visual system and a pilot of the new interface

Port 5215. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), then `src/ui/*` (all of it, `ui.css` included),
CONTRACTS.md on the UI, `docs/central-upgrades/`, `docs/pad-redesign/`, `docs/away-feedback/`.

**Why**: the user wants the interface remade to match the new toy world. Today every surface is the same cream card with a navy
outline, and the icons are small line drawings. This pilot sets the system; the user judges it before all panels follow.

**Session plan**: two sessions of work. Hand off after the two directions, the visual system and the HUD.

**You own**: `src/ui/*`. Read-only: everything else.

## Deliverables
1. **Direction first**: look at good mobile game interfaces for reference (the `design-resources` MCP tools have real
   screenshots; copy nothing, add no packages). Then build two clearly different directions for the same three pieces
   (HUD, one card, one button) on a page `docs/asset-remake/ui/index.html`, pick the better one, and say why in the report.
2. **Visual system** in a new `src/ui/theme.css` (tokens: colour roles, type scale, spacing, radii, depth, motion) and small
   shared parts: button with all states, hold-to-buy key, card, chip, progress bar, sheet, modal head, badge, counter.
3. **Pilot in the real game**: the HUD (cash, gems, goal card, fame, side buttons, status pills, streak), the Missions panel, the
   title screen with a new logo drawing, and the job bubble over cars. Everything else keeps working in the old style.
4. **Icons**: redraw the icons those pieces use as one family (same grid, weight, light). Propose how pictures of cars, parts,
   staff and buildings are rendered from the 3D models (offline into small images, or once at start) and prove it with one
   example (the new `sedan` and `sports` in `src/models/cars/types/` are finished, new people are on the way).

## Rules
Same information, same controls, same events and exported functions as today. Keep every decision listed in DESIGN.md section 6.
Labels are positioned every frame: never cause a layout per label (see `docs/performance.md`). Check the longest numbers and texts,
430x932 and 375x667, the browser view, safe areas, and that `document.fonts.check('700 16px Fredoka')` is true before judging a
screenshot. In the game use `?autoplay&save=ui`. Test: buying, claiming, pausing, panels on top of each other, Esc.
Save old and new side by side under `docs/asset-remake/img/ui-*.jpg`, 200 KB each at most.
