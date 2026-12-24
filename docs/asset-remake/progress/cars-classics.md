# Progress: `cars-classics` (bubble, surfvan, woody, finback, gt, hotrod)

- [x] Kit: restore stages for classics (`kit-classic.js`, `spec.restore`, parts named `body@0`, colours named `paint:door`), front hold for
      rear-engined cars (`frontHold`), rim `bare`, `tools/cars-test/stages-sheet.js`. Fingerprint of all 16 finished cars unchanged.
- [x] bubble
- [ ] surfvan  - [ ] woody  - [ ] finback  - [ ] gt  - [ ] hotrod  - [ ] `tarpShape`  - [ ] pictures, in-game run, report

How to work: preview tab `http://127.0.0.1:5216/src/models/preview-cars.html?view=sheet&type=sedan&big=0`, then `stages-sheet.js` and `states-sheet.js`
in its console; `node tools/asset-check/run.mjs --type <id>` and `docs/asset-remake/tools/cars-test/run.sh <id>`.

Traps: moss cushions need 6 mm between blobs of different greens. A body corner that turns in too early behind an arch enters the tyre: keep the
plan wide until 1 cm past the arch and the front / rear `inset` at 0 small.
