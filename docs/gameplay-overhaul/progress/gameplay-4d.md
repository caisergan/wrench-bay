# G4d the ferry: progress (role gameplay-ferry)
Test slot in the browser: `?autoplay&save=ferry&view=mobile` on 5217 (preset late). Receiver 5317 -> /tmp/wb-assets/ferry. Plan picture: `page-finds.mjs` `map()`.

## Decisions (part 1)
- Harbour Street is one-way east and the square lies east of East Avenue: cars off the ferry can only leave through the tunnel.
- The square is laid out again: ticket house 1.15 m to the west (the gap to the tunnel was 2 m, no car could turn in), waiting place + timetable at the west edge beside the ramp, own way out for cars at x 52.8,
  bay turned (north-south), pad in front of the ticket window, waiting lane z 21.2 with its barrier at x 53.8. Whoever stands on the pad is in nobody's way.
- The barrier holds the lane of those who wait; whoever comes off turns off before it. So it opens after the last one is off.
- Ship: comes from the south, turns round to port, backs in on an arc; leaves forwards on the same arc. Moored sailing boat (38.2, 21.2) moved to x 15.5, mooring post (50.85, 20.4) gone (it stood on the ramp).
- The way is a table over time (`ferry-way.js`): nothing to compute while nobody looks, wake and ship use the same line.
