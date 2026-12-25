# Progress `hotrod` (branch mc/agent-cars2-6750244530198184, port 5211, picture receiver 5326)

Brief: `../briefs/hotrod.md`. Order: shape (stage 3) -> fire -> stages 0 to 2 -> game calls -> checks, pictures, film.

## Done
- Shape: `types/hotrod.js` rewritten, engine / pipes / grille / paint flames in the new `kit-rod.js`, rim `rod` in `kit-wheel.js`, `decal` takes a colour function (`kit-skin.js`).
- Look at it: `tools/cars-test/rod-sheet.js` (`rod()` = the four views of the reference + game camera, `row()` = many colours or states).
## Next
- asset-check, check-steer; then the fire in `kit-fire.js`.
