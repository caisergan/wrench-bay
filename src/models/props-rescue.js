// Small models for the tow truck's rescue calls (TOWN.md 4.5; gameplay: src/game/rescue.js), drawn in world/rescue.js:
//   createWarningTriangle()  red warning triangle on its fold-out stand (faces +z); userData.setDown(true) = knocked over
//   createTowZone(w, d)      the tow drop zone painted on the paving, pulsing while towing: { group, setActive(on), update(dt) }
//   createPhone()            a phone for a character's right hand
export { createWarningTriangle, createTowZone, createPhone } from './world/rescue.js';
