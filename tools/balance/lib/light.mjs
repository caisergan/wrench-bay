// Nobody looks at a money run: the bones of the people stay as they are (a fifth less time; the movements themselves, and how long they take, still run).
import { src } from '../../gameplay-check/lib/world.mjs';
export async function light() {
  const { Rig } = await src('models/people/rig.js');
  Rig.prototype.apply = function (P, dt = 0) { this.dt = dt; }; Rig.prototype.brake = Rig.prototype.heal = Rig.prototype.bridge = () => {};
}
