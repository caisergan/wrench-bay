// People: the public API (see CONTRACTS.md and docs/asset-remake/DESIGN.md section 5). The work is done in people/.
export { createCharacter } from './people/person.js';
export { workSpot } from './people/spots.js';
export {
  randomCustomerLook, playerLook, mechanicLook, valetLook, painterLook, prepTechLook, hostLook, paintSuitLook,
  masterTechLook, detailerLook, vipCustomerLook, pedestrianLook, baristaLook, managerLook, buyerLook, towDriverLook,
  cookLook, waitressLook, attendantLook, pitCrewLook,
} from './people/looks.js';
