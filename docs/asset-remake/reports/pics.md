STATUS: DONE

# pics: the menu pictures

Branch `mc/agent-cars2-6750244530198184`, not pushed; the work is in the commits that start with "Menu pictures" and "Classics keep", and the one with this report. Look first at `../img/pics-old-new.jpg` (left before, right now).

## Built
- **60 pictures, 532 KB in all** (limit 1.4 MB). Before: 35 pictures.
- **New**: the garage, all eleven places of the map, parts depot and academy; spray booth, infra-red lamps, stripe kit, a tank for each of the five paints on sale; gold lift, bar and photo wall of the club; the wreck under its tarp.
- **Wide halls are shown as a cut-out.** Garage, Spray Bay, club, showroom and salvage yard are flat and mostly floor: whole, they said nothing at 84 px. The picture shows the part under the sign, in most of them with a car or lift in it. Car wash, diner, gas station and Quick-Fit lose only loose bits at the edge.
- **Studio**: `cut` in a line of `shots.js`; shadows fade out before the picture's edge (they used to end in a hard line at lift, oil and tyres); `?scale=7` for a close look. `PORT=` fixes the receiver's port when baking.
- **Menus**: `picOf()` in `index.js` finds pictures of places by their icon and of single items by the name on the card. The pay docks of all places, the three upgrade boards, the map card and Fame's "Coming up" no longer fall back to icons.
- The Flame Rod keeps its look, flames burning. The five other classics had no colour in their recipe and came out all coral with the new models; each has its own again.

## Town map: nothing changed
It draws streets, lots, lanes, water and fillers from `config.town.js`, the same numbers the new world uses, so it follows by itself. It never drew boxes in the back lane, and it shows no bus stops, so neither point needed a correction. I looked at it with everything locked and everything open; the colours still fit.
I did not lay it over a picture of the town from above.

## Checks
- Mapping, by script: 60 recipes and 60 files match; no entry of the garage (13), Spray Bay (11) and club (6) boards, no place (11), map card (14) or classic (6) is without a picture.
- Seen at 430 px: title, map with its card, Fame with the collection wall, the three boards, the docks of the wreck and the club. This was the UI test page (`?nogame&uitest`) with sample data.
- Production build: passes.

## Not verified
- **Not seen in a running game**, and not on an iPhone. The boards were opened with made-up lists, not by walking onto a pad.
- Academy, missions and the welcome window were not opened; their pictures changed only in the shadow.
- `asset-check` and `gameplay-check` were not run: no model and no game file changed.

## Decisions
- In five pictures things stand closer to the sign than in the game (garage, Spray Bay and club: car or lift; the car leaving the booth; the tow truck half out of its shed). They are poses for the photograph.
- Pins and rows of the map keep their icons: at 21 to 31 px a building cannot be read. The tags on the ground keep theirs too.
- The gate to Main Street keeps its map icon.

## For others
- **Pictures go by the English name on the card** (`BY_NAME` in `index.js`). Whoever renames "Gold lift 1", "Lime paint" or the like must change it there, else the icon comes back, or for the gold lift the red one.
- After a change to the club: `PORT=5326 node src/ui/pics/bake.mjs http://127.0.0.1:5211 b-vip,goldlift,vipbar,photowall`, then open the printed link once.
- **Disk**: free space fell from about 5 to 1.1 GB while my tab was open and came back to 4.5 GB within 20 s of closing it, as swap shrank by 3 GB.
