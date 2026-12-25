# G3 Platinum Club: progress

Order: 1 arrival and leaving with one lift, 2 three stars, 3 chain, 4 staff, 5 economy, 6 small ones (pin at the mat, `--part`), 7 checks, browser, film, report.

## Design decisions (made before the code)
- **Files**: `src/game/club.js` (facility, car, lift, owners), `club-table.js` (turntable, polish, goodbye), `club-staff.js` (doorman, host, master tech, detailer, barista), `polish.js` (the cloth, shared with project cars), `src/models/special/club.js` (tray, arcs, sweep).
- **Third star by hand = spotless.** The detailer polishes three sides and leaves the last one for you if the car has its other two stars; he waits beside it. Without one of the two he does all four.
- **The sand of the fast star runs from the moment somebody takes the car**, not while it waits: nobody is punished for being elsewhere.
- **A doorman is there from the start** (free): he greets and moves cars from the lift to the turntable, so no car moves empty and nobody appears out of nothing.
- **Money**: into the player's hand when he is near the car, else on a small tray at the carpet, on the owner's way.
- **One sign**: three stars in the head strip of the job bubble; below it the gold cases only while the car is on the lift.
- Only the first car of the lane can be taken, so nobody gets into the second one while polishing beside it.
