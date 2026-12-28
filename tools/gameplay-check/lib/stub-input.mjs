// Stand-in for src/core/input.js in Node: a check steers the player by setting `stick`.
export const stick = { x: 0, z: 0, mag: 0 };
export const input = { get vector() { return stick; }, setEnabled() {} };
