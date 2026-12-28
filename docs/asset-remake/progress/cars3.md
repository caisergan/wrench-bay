# Progress: `cars3` (compact, pickup, van, four service cars)

- [x] compact: `types/compact.js`, checks clean, all town states seen
- [x] pickup: `types/pickup.js`, open bed, checks clean, all town states seen
- [x] van: `types/van.js`, rack and ladder
- [x] service cars: `types/service.js`, `setBeacon`
- [x] pictures `img/cars3-*.jpg`, game run, report `reports/cars3.md`

**Kit additions so far** (finished cars unchanged): `spec.tail` (cabin reaches the tail, no boot lid), `F.driverGlass`, `F.skyBands`,
`F.disc`, `damage.rustFace` / `roofCol`, colour roles `roof` and `paint2` = a second paint (rusts, takes stripes, is masked).
`trunk.bed` + `shape.buildBed` (open bed, own shadow solid), `F.archTrim`, `lipIn`, `damage.rustOut`, foam points on bed rails.
Also: the two halves of a sunken pane no longer part by a hair at x = 0 (`emitGrid`), this touches the finished cars by under 1 mm.
Check script: count + asset-check + cars-test/run.sh + check-steer for one type; `tailgate` decals need `max`, or they also land on the front wall of the bed.

Open: the kit is not prepared for open cars (see the report).
