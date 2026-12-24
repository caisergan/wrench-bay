// The second half of the way of a project car (project.js): colour, polish, sell or keep. So far: it drives and can be parked.
import { LOT_BAY } from './project.js';

export class ProjectSteps {
  constructor(sys) { this.sys = sys; this.ctx = sys.ctx; }
  bays() { return [LOT_BAY]; }
  wantsBay() { return false; }
  wantsPlace() { const v = this.sys.v; return !!v && v.driver === 'player'; }
  jobDone() {}
  sprayed() {}
  restoreBooth() { this.sys.toCar(); }
  next() {
    const { v } = this.sys;
    if (!v) return null;
    if (v.driver === 'player') return { text: 'Take it for a drive' };
    return { text: 'Take it for a drive', x: v.pos.x, z: v.pos.z, up: 0.9, quiet: v.mode !== 'parked' };
  }
  update() {}
}
