// motion: simulated driving, walking and every pose for 20 s at 60 and 30 fps, plus dt = 0 and dt = 0.25. Finds broken
// numbers, jumps, feet in the floor, sliding feet, hands off their tool, wheels that do not roll as fast as the car goes.
import carMotion from './motion-cars.mjs';
import personMotion from './motion-people.mjs';

/** People to simulate by default: one of each build. --type or --all runs anybody. */
const PEOPLE = ['player', 'player-suit', 'mechanic-0', 'valet', 'painter-0', 'host', 'towdriver', 'customer-0', 'customer-7', 'vip-1', 'ped-3', 'ped-9', 'ped-17'];

export default {
  id: 'motion',
  kinds: ['car', 'person', 'vehicle'],
  sample: (as) => as.kind !== 'person' || PEOPLE.includes(as.id),
  run: (ctx) => (ctx.kind === 'person' ? personMotion(ctx) : carMotion(ctx)),
};
