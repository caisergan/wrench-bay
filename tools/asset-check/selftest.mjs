#!/usr/bin/env node
// Proves that every check can fail: a clean stand-in must pass all of them, and each broken one must be caught by the
// check it is meant for.  node tools/asset-check/selftest.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadModels, REPO } from './lib/load.mjs';
import { CHECKS } from './checks/index.mjs';
import { runAsset, assetList } from './lib/runner.mjs';
import { makeFixtures } from './lib/fixtures.mjs';
import { apiTypes } from './checks/api.mjs';
import { leakTest } from './checks/leaks.mjs';
import { findWheels } from './lib/wheels.mjs';
import { parts, boxOf } from './lib/mesh.mjs';
import { modelStats } from '../../src/models/lab/stats.js';
import { SETS } from '../../src/models/lab/registry.js';
import * as VIEW from '../../src/models/lab/game-view.js';

const M = await loadModels(), F = makeFixtures(M.THREE);
let bad = 0;
const say = (ok, what, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`); };

const cb = F.car(), pb = F.person();
cb.group.updateMatrixWorld(true);
const box = boxOf(parts(cb.group));
const base = {
  car: { api: apiTypes(cb.api), dims: { ...cb.api.dims }, stats: modelStats(cb.group), box, wheels: findWheels(F.car()) },
  person: { api: apiTypes(pb.api), anchor: [0, 0.95, 0.4], stats: modelStats(pb.group) },
};
const run = (kind, bug, checks) => runAsset(M, null, { kind, set: 'fixture', id: `${kind}:${bug ?? 'clean'}` }, checks, { all: true, base: base[kind], make: (o) => F[kind](bug, o?.look) });

for (const kind of ['car', 'person']) {
  const r = await run(kind, null, CHECKS), f = r.findings.filter((x) => x.level !== 'info');
  say(!f.length, `a clean ${kind} passes ${r.ran.join(', ')}`, f.slice(0, 5).map((x) => `${x.check}: ${x.msg}`).join(' | '));
}
// [kind, bug, check, words the finding must contain, level]
const CASES = [
  ['car', 'apiGone', 'api', 'setShine is gone'], ['car', 'dims', 'api', 'dims.ax'], ['car', 'wheelMoved', 'api', 'axle end'], ['car', 'doorSide', 'api', 'wrong side'],
  ['person', 'apiGone', 'api', 'setSitting is gone'], ['person', 'mirrored', 'api', 'wrong side'],
  ['car', 'heavy', 'budget', 'triangles, budget'], ['car', 'manyCalls', 'budget', 'draw calls'], ['person', 'manyCalls', 'budget', 'draw calls'],
  ['car', 'below', 'fit', 'below the floor'], ['car', 'wide', 'fit', 'sticks out'], ['person', 'tall', 'fit', 'tall without a hat'],
  ['car', 'coplanar', 'coplanar', 'mm apart'],
  ['car', 'nan', 'mesh', 'NaN'], ['car', 'zeroArea', 'mesh', 'no area'], ['car', 'noColour', 'mesh', 'vertex colours'], ['car', 'insideOut', 'mesh', 'inside out', 'warn'],
  ['car', 'inTyre', 'tyres', 'enters the front L tyre'], ['car', 'inSteeredTyre', 'tyres', 'steered'],
  ['car', 'jump', 'motion', 'jumps'], ['car', 'nanLate', 'motion', 'NaN'], ['car', 'steerWrong', 'motion', 'wrong way'], ['car', 'skid', 'motion', 'do not roll'], ['car', 'leanIn', 'motion', 'a car rolls outwards'], ['car', 'bikeOut', 'motion', 'or it falls over'], ['car', 'bikeStiff', 'motion', 'or it falls over'], ['car', 'bikeOver', 'motion', 'would balance it'], ['car', 'jitter', 'motion', 'standing still'], ['car', 'paused', 'motion', 'update(0)'],
  ['person', 'slide', 'motion', 'planted foot slides'], ['person', 'inFloor', 'motion', 'below the floor'], ['person', 'toolAway', 'motion', 'away from its tool'], ['person', 'nanLate', 'motion', 'NaN'], ['person', 'jump', 'motion', 'jumps'], ['person', 'paused', 'motion', 'update(0)'],
];
for (const [kind, bug, check, words, level = 'fail'] of CASES) {
  const { findings } = await run(kind, bug, CHECKS.filter((c) => c.id === check)), hit = findings.find((f) => f.level === level && f.msg.includes(words));
  say(!!hit, `${check} catches ${kind} "${bug}"`, hit ? hit.msg.slice(0, 110) : `expected "${words}", got ${JSON.stringify(findings.map((f) => f.msg)).slice(0, 300)}`);
}
// what must NOT be reported: a gap of 5 mm, the same colour, a spot nobody can see
for (const bug of ['coplanarFar', 'coplanarSame', 'coplanarHidden']) {
  const { findings } = await run('car', bug, CHECKS.filter((c) => c.id === 'coplanar'));
  say(!findings.length, `coplanar stays quiet about "${bug}"`, findings.map((f) => f.msg).join());
}
{ // a two-wheeler that leans into the bend as far as it must is right
  const { findings } = await run('car', 'bike', CHECKS.filter((c) => c.id === 'motion')), f = findings.filter((x) => x.level === 'fail');
  say(!f.length, 'motion lets a two-wheeler lean into the bend', f.map((x) => x.msg).join(' | '));
}
for (const [kind, bug, words] of [['car', null], ['person', null], ['car', 'pileUp', 'geometries pile up'], ['car', 'perFrame', 'creates geometries'], ['person', 'perFrame', 'creates materials']]) {
  const f = (await leakTest(M, 'fixture', [{ kind, id: 'fixture' }], () => F[kind](bug), { n: 40 })).filter((x) => x.level === 'fail');
  if (bug) say(f.some((x) => x.msg.includes(words)), `leaks catches ${kind} "${bug}"`, f.map((x) => x.msg).join(' | ')); else say(!f.length, `a clean ${kind} does not leak`, f.map((x) => x.msg).join(' | '));
}
// a new set needs one entry in SETS
SETS.demo = { kind: 'model', ids: () => ['good', 'bad'], create: (m, id) => F.car(id === 'bad' ? 'coplanar' : null).group, budget: { tris: 1000, calls: 5 } };
const demo = assetList(M, 'demo'), res = await Promise.all(demo.map((a) => runAsset(M, null, a, CHECKS)));
say(demo.length === 2 && !res[0].findings.some((f) => f.level === 'fail') && res[1].findings.some((f) => f.check === 'coplanar') && res[0].ran.join() === 'budget,coplanar,mesh', 'one entry in SETS gives a new set its checks', res[0].ran.join(', '));

// the lab's game camera is a copy of engine.js: it must still say the same
const src = readFileSync(join(REPO, 'src/core/engine.js'), 'utf8').replace(/\s+/g, ' ');
for (const line of VIEW.ENGINE_LINES) say(src.includes(line), `engine.js still has "${line.slice(0, 70)}"`);

console.log(bad ? `\n${bad} self-tests failed` : '\nall self-tests passed');
process.exitCode = bad ? 1 : 0;
