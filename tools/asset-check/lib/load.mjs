// Load the models of any checkout into Node. Two roots = two separate copies of three.js, so never mix their objects.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';
import { allModules, BASE_MODULES } from '../../../src/models/lab/registry.js';

export const HERE = fileURLToPath(new URL('..', import.meta.url));
export const REPO = resolve(HERE, '../..');
export const BASELINE_ROOT = process.env.WB_BASELINE || resolve(REPO, '../asset-baseline');

/** The few browser things models touch while they are built (the ferry paints its name on a canvas). */
function domShim() {
  if (globalThis.document) return;
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : () => ctx), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = {
    createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx, addEventListener() {} }),
    createElementNS: () => ({ style: {}, addEventListener() {} }), getElementById: () => null,
  };
}

/** M = { THREE, C, H, V, P, L, cfg, ..., root }: the models of the checkout at `root` (names: registry.js). */
export async function loadModels(root = REPO) {
  domShim();
  const at = (p) => import(pathToFileURL(join(root, p)).href);
  if (!existsSync(join(root, 'node_modules/three'))) throw new Error(`no node_modules in ${root}: run pnpm install there`);
  const M = { THREE: await at('node_modules/three/build/three.module.js'), root };
  for (const [name, path] of Object.entries(allModules())) {
    // a set that the other checkout does not have yet must not stop the rest
    if (name in BASE_MODULES || existsSync(join(root, path))) M[name] = await at(path);
  }
  return M;
}
