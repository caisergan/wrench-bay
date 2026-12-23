// budget: triangles, draw calls and shadow-casting triangles at rest, against DESIGN.md section 3. People also with a tool.
import { modelStats, budgetFor } from '../../../src/models/lab/stats.js';
import { POSES, lenient } from '../../../src/models/lab/registry.js';

export default {
  id: 'budget',
  kinds: ['car', 'person', 'vehicle', 'model'],
  run(ctx) {
    const { kind, id, base } = ctx, a = ctx.make(), b = budgetFor(kind, id, ctx.entry);
    const settle = () => { for (let i = 0; i < 60; i++) a.update(1 / 60, 0); };
    settle();
    a.group.updateMatrixWorld(true);
    let calls = b.calls;
    if (kind === 'vehicle' && base) calls = Math.min(b.calls ?? Infinity, base.stats.calls);
    const s = modelStats(a.group);
    ctx.info(`${s.tris} triangles, ${s.calls} draw calls, ${s.shadow} shadow triangles in ${s.shadowCalls} calls`);
    if (b.tris && s.tris > b.tris) ctx.fail(`${s.tris} triangles, budget ${b.tris}`);
    if (calls != null && calls < Infinity && s.calls > calls) ctx.fail(`${s.calls} draw calls at rest, budget ${calls}`);
    if (b.shadow && s.shadow > b.shadow) ctx.fail(`${s.shadow} shadow-casting triangles, budget ${b.shadow}`);
    if (kind === 'person') for (const pose of ['working', 'spraying', 'polishing', 'eating']) {
      POSES[pose](lenient(a.api), true); settle();
      const t = modelStats(a.group);
      POSES[pose](lenient(a.api), false); settle();
      if (t.calls > b.calls + 1) ctx.fail(`${t.calls} draw calls while ${pose}, budget ${b.calls} + 1 for the tool`);
    }
  },
};
