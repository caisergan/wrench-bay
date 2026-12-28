// Feature registry: how town features plug into the world without editing world.js (TOWN.md section 6a).
// Feature modules register themselves at import time; src/game/features.js imports every feature module.
//
//   registerSystem(id, (ctx) => ({ update(dt, t), dispose() }), { after })   always-on system (traffic, rescue ...)
//   registerPropertySystem(propId, (ctx, prop) => ({ update(dt, t), dispose(), onLevel?(level) }))
//        created when that property's building exists (bought + built, or loaded), disposed on world rebuild
//   registerSiteWork(propId, (ctx) => [fn, ...])   heavy things to make while the building site stands, one fn every now and then (town.js)
//   registerFacility(def)   def.property = property id that must be owned (built) for it to exist
//        (see facility.js createFacility for the def shape)

export const systems = [];          // { id, factory, after }
export const propertySystems = {};  // propId -> [factory]
export const facilityDefs = {};     // id -> def
export const siteWork = {};         // propId -> [factory]

export function registerSystem(id, factory, { after = null } = {}) {
  const i = systems.findIndex((s) => s.id === id);
  const entry = { id, factory, after };
  if (i >= 0) systems[i] = entry; else systems.push(entry);
}
export function registerPropertySystem(propId, factory) {
  (propertySystems[propId] ||= []).push(factory);
}
export function registerSiteWork(propId, factory) { (siteWork[propId] ||= []).push(factory); }
export function registerFacility(def) { facilityDefs[def.id] = def; }

/**
 * Does the "opening soon" flag of every property match the code? A place without the flag needs a system or a facility,
 * a place with one must lose the flag. Returns the problems as text (index.js warns in dev builds, tools/gameplay-check
 * fails). The ferry is played by town.js itself.
 */
export function auditPlaces(properties) {
  const out = [];
  for (const id in properties) {
    const p = properties[id];
    if (p.kind === 'goal') continue;
    const built = !!propertySystems[id]?.length || Object.values(facilityDefs).some((d) => d.property === id);
    if (!built && !p.soon) out.push(`${id} ("${p.name}") is for sale but has no system or facility: set soon: true in PROPERTIES`);
    if (built && p.soon) out.push(`${id} ("${p.name}") has a system or facility but is still marked soon: delete the flag in PROPERTIES`);
  }
  return out;
}
