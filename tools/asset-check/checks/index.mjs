import api from './api.mjs';
import budget from './budget.mjs';
import fit from './fit.mjs';
import coplanar from './coplanar.mjs';
import mesh from './mesh.mjs';
import tyres from './tyres.mjs';
import motion from './motion.mjs';
import leaks from './leaks.mjs';

export const CHECKS = [api, budget, fit, coplanar, mesh, tyres, motion, leaks];
