# balance: progress
Done, nothing half finished. Report: `../reports/balance.md`. Tools: `tools/balance` (each file says at its top how to call it).
To go on: change numbers in `src/config.town.js`, or try them with `SET='...' node tools/balance/curve.mjs`; then curve, `hands.mjs`, `places.mjs`; at the end `gameplay-check --part 1/2`, `2/2`.
Traps: the hired tow driver blocks Pump & Go's street (jam.mjs), so `hands.mjs` measures pump and pit stop without him; one run of five minutes is good to +-5 % only; a glob on /tmp can catch other projects' files.
