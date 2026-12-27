STATUS: MERGE POINT (part 1: the ferry that comes and goes; part 2, setting sail, waits for the lead)

# G4d: the ferry, part 1

A turn is about four minutes: 32 s in, about 100 s at the quay, 21 s out, 80 s away. It comes from the south, slows down, turns to port, backs in on an arc, ropes on, ramp down; two cars and three or four people come off; barrier up; cars, then people with suitcases go aboard, one is late and runs;
barrier down, ramp up, horn, out on the same arc and once more past the square, people waving, a gull behind it. The timetable shows what is next. From the street the whole ship is in the picture; whoever stands on the square sees the camera move over to it.

**Changed on the square** (needed: no car could turn in): ticket house 1.15 m west, bay turned, pad before the ticket window, waiting place beside the ramp, painted lane with a shorter barrier. Moved: one sailing boat, the green buoy; one mooring post removed.
**Other than the brief**: the barrier opens after the last one is off, not before (it holds the lane of those who wait; the way out does not lead through it). Cars that come off leave through the tunnel, because the street is one-way east.
**Found and repaired on the way**: the ticket house had no walls, one could walk through it.

## Checked
| What | Result |
|---|---|
| ferryTurns1 to 4 (ten turns: on the square with a truck in the bay, along the quay, round the block in the truck, time trial), ferryBlocked, ferryReload, ferryWay | green; ferryTurns1 also with two other sets of random numbers |
| whole suite on a90a24e, standard random numbers | part 2: 883 ok, 0 failed. Part 1: 1076 ok, **11 failed in 8 jobs**, see below |
| gullsHour1 (the ferry's gull jumped to the ship), passStops2 (the check did not know the deck) | mine, repaired, green |
| **passDriver, streetsKerb, projectGt, offersGarage2, offersLate3** | **red with the standard numbers, still open.** The ship is built at the start and draws random numbers, so every job now plays another street. Other sets: passDriver, offersGarage2 (1 to 3) and offersLate3 (1, 2) green |
| streetsKerb and projectGt, sets 1 to 13, old code and new | old 24 of 26 green (streetsKerb red twice), new 24 of 26 (projectGt red twice). With set 0: projectGt 3 of 14 red now, 0 of 14 before. Both red ones of 1 to 13 traced: the ferry sleeps, the test driver stands nose to nose with a taxi or the police and nobody backs off. A street fault, not repaired |
| catPlayer | red, as before my work (reports/gameplay-4c.md) |
| guide, guideTown, sound names, production build | green |
| cost on this Mac, 430 x 932 | ship with all on it 13 draw calls; view on the square 178 to 200 with a ship (garage 173); 4 to 5 ms a frame, longest 18 ms in the second turn; building the ship 23 ms, behind the title |

In the page: whole turns from the phone's own camera, from the street, from the square and in the wide browser view.

## Not checked, open
- A real phone (frame rate, sound to the ear: test tabs are silent).
- The two cars in the lane are now and then the same model in the same colour (the town has few of them).
- With the player at x 55 or farther east the ship is partly out of the left edge for about 6 s of its turn (a phone shows only about 6 to 9 m to each side there).
- The window "Set sail" still jumps to the next town at once: that is part 2.

Film `/tmp/wb-assets/g4d-turn.mp4` (34 s, silent, 2.4 MB; made before the last change to the gull), picture `../pictures/g4d-turn.jpg`. Progress and notes for part 2: `../progress/gameplay-4d.md`.
