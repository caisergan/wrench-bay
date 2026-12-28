// Stand-in for src/audio/index.js in Node: there is no sound here and the files need the bundler. `live` stays false, so the soundscape
// starts no loops; its own check is tools/sound/.
export const audio = { TEST: false, player: null, live: false, unlock() {}, suspend() {}, resume() {}, setMuted() {}, beat() {}, setResolver() {}, play() {} };
