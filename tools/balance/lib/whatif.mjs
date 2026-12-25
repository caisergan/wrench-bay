// Other numbers for one run, without touching the config: 'FAME.xp.vip:8;PROPERTIES.ferry.levels.0.price:3e6'
export function apply(C, text) {
  for (const part of text.split(';').filter(Boolean)) { const [path, v] = part.split(':'), keys = path.split('.'), last = keys.pop(), o = keys.reduce((q, k) => q?.[k], C); if (!o || !(last in o)) throw new Error('no such number: ' + path); o[last] = +v; }
}
