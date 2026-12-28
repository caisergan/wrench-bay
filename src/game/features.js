// Town feature modules. Each one registers itself (registry.js) when imported: add ONE import line per module.
// Keep the order: a feature whose system must run after another's goes below it.
import './facilitytest.js';
import './wash.js';
import './lounge.js';
import './paint.js';
import './club.js';
import './rescue.js';
import './dispatcher.js';
import './project.js';
import './yard.js';
import './showroom.js';
import './traffic.js';
import './streets.js';
import './pedestrians.js';
import './street-stops.js';
import './diner.js';
import './gas.js';
import './quickfit.js';
import './manager.js';
import './missions.js';
import './away.js';
import './honours.js';
import './specials.js';
import './special-express.js';
import './special-mystery.js';
import './special-drive.js';
import './special-star.js';
import './turn.js';
import './cat.js';
import './fishing.js';
import './trial.js';
import './wrenches.js';
import './gulls.js';
import './ferry.js';
import './soundscape.js';   // last: it wraps ctx.sfxAt and reads what the others did
