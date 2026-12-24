# world2: progress

Order from the brief: 1 stations and parts, 2 fx, 3 mats / pads / ring, 4 garage extras, 5 town props, 6 rescue props.

## Done
1. **Stations and parts**: `world/stations-more.js` (battery, engine, paint), `world/parts.js` (battery, engine, paint, premium, lunch, `spray:*`). Checked: `run.mjs`, `compare-old.mjs`, lab.
2. **Effects**: `world/sprites.js` (sprite texture and mesh), `world/effects.js` (all effects, engine-free), `fx.js` = front; `world/puddle.js` = shapes for `leak.js` (only its geometry changed). Lab id `fx`. One draw call for everything flying.

## Traps
- Shadow casters are hidden shapes: they must stay inside each single thing, not bridge the gap between two (they show as black blocks).
