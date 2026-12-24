// Feeds the daily missions with playing time (core/missions.js trackIncome): only simulated seconds count, so a paused or
// closed game does not lower what the player "earns a minute".
import { registerSystem } from './registry.js';
import { trackIncome } from '../core/missions.js';

registerSystem('income', (ctx) => ({ update(dt) { if (ctx.game.started) trackIncome(dt); } }));
