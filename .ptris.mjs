const G = await import('./src/models/people/geometry.js'), L = await import('./src/models/people/legacy.js');
const T = (l) => { const g = G.personGeometry(G.fullLook(l)); return [g.index.count / 3, g.userData.shadowIndex.count / 3, g]; };
const S = { player: L.playerLook(), gold: L.playerLook({ goldCap: true }), mech0: L.mechanicLook(0), mech1: L.mechanicLook(1), mech2: L.mechanicLook(2), valet: L.valetLook(), painter: L.painterLook(0), painter1: L.painterLook(1), suit: L.paintSuitLook(), prep: L.prepTechLook(), host: L.hostLook(), master: L.masterTechLook(), detail: L.detailerLook(), barista: L.baristaLook(), mgr: L.managerLook('vip'), buyer: L.buyerLook(), tow: L.towDriverLook() };
console.log(Object.entries(S).map(([k, l]) => { const [a, b, g] = T(l); return `${k}=${a}/${b}` + (g.boundingBox.max.x > 0.35 ? ' x' + g.boundingBox.max.x.toFixed(2) : ''); }).join('  '));
const st = (name, list) => { const n = list.map(T); n.sort((a, b) => b[0] - a[0]); console.log(name, 'max', n[0][0], 'over 1500:', n.filter((x) => x[0] > 1500).length, 'of', n.length, 'avg', Math.round(n.reduce((s, x) => s + x[0], 0) / n.length), 'max shadow', Math.max(...n.map((x) => x[1]))); };
st('peds', Array.from({ length: 96 }, (_, i) => L.pedestrianLook(i)));
st('customers', Array.from({ length: 300 }, () => L.randomCustomerLook()));
st('vips', Array.from({ length: 60 }, () => L.vipCustomerLook()));
