// Setting sail in the page (one silent tab, ?autoplay&save=<slot>&view=mobile, 430 x 932; the slot: preset late with the ticket):
//   const q = await import('/tools/gameplay-check/browser/page-sail.mjs'); await q.stage(5317)      the clock in our hands (page-strip.mjs)
//   await q.eye('name', [[pos], [look at], fov, { fog: [near, far] }], ...)      free cameras side by side in one picture, as many as you like
const G = () => window.__game;
export async function stage(port = 5317) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); window.ps = ps; return ps; }
export async function eye(name, ...views) {
  const E = G().engine, r = E.renderer, cam = E.camera.clone(), W = r.domElement.width, H = r.domElement.height, w = 430, h = Math.round((430 * H) / W), out = document.createElement('canvas'), c = out.getContext('2d'); out.width = w * views.length; out.height = h; const calls = [];
  const near = E.scene.fog.near, far = E.scene.fog.far;
  views.forEach(([p, l, fov = 47, o = {}], i) => {
    cam.position.set(...p); cam.fov = fov; cam.far = o.far || 140; cam.updateProjectionMatrix(); cam.lookAt(...l); cam.updateMatrixWorld(true); if (o.fog) { E.scene.fog.near = o.fog[0]; E.scene.fog.far = o.fog[1]; }
    r.render(E.scene, cam); r.render(E.scene, cam); calls.push(r.info.render.calls); c.drawImage(r.domElement, i * w, 0, w, h); c.fillStyle = '#000a'; c.fillRect(i * w, 0, 30, 24); c.fillStyle = '#fff'; c.font = '600 16px system-ui'; c.fillText(String(i + 1), i * w + 9, 17); E.scene.fog.near = near; E.scene.fog.far = far;
  });
  await window.ps.post(name, out); return `${out.width}x${h}, draw calls ${calls.join()}`;
}
/** Everything on deck at once, without the way there (while one works on the picture): the voyage begins on the spot. */
export async function cast(off = 0) {
  const g = G(), ctx = g.world, M = await import('/src/models/index.js'), Y = await import('/src/game/ferry-voyage.js'), F = ctx.ferry; g.teleport(51.6, 19.2); g.ferry('out'); await window.ps.run(0.1);
  const ship = M.createFerry(); ship.deck.rotation.order = 'YXZ'; const W = await import('/src/game/ferry-way.js'), wake = M.createFerryWake(W.LINES.map((l, i) => ({ line: l, from: [24, 0, 30, 0, 0][i], to: l.len }))); ship.group.add(wake.hull); F.ship.group.visible = false;
  const S = g.state, truck = M.createTowTruck(Math.min(2, S.town.props.tow || 1)); truck.group.position.set(-0.98, 0.3, -3.35); ship.deck.add(truck.group);
  const cat = M.createCat('ginger'); cat.group.position.set(0.42, 0.3, -4.45); cat.group.rotation.y = Math.PI; cat.setState('sit', { now: true }); ship.deck.add(cat.group);
  const who = M.createCharacter(M.playerLook({ goldCap: !!S.goldCap })); who.group.position.set(0.9, 0.3, -2.2); ship.deck.add(who.group); ctx.player.group.visible = false;
  const looks = [M.towDriverLook(), M.mechanicLook(0), M.waitressLook(0), M.painterLook(0), M.valetLook(), M.hostLook(), M.mechanicLook(1), M.cookLook(), M.pitCrewLook(0), M.attendantLook(), M.mechanicLook(2)], at = [[51.45, 17.5], [52.6, 22.9], [54.1, 22.95], [46.6, 16.35], [44.9, 16.4], [41.3, 16.35], [38.6, 16.4], [35.2, 16.4], [33.4, 16.35], [29.6, 23.9], [28.3, 23.7]];
  const folk = looks.map((l, i) => { const ch = M.createCharacter(l); ch.group.position.set(at[i][0], i > 8 ? 0.12 : 0, at[i][1]); ctx.root.add(ch.group); ch.group.rotation.y = -Math.PI / 2; setTimeout(() => {}, 0); let w = 0.3 + (i % 4) * 0.35; return { ch, update(dt, p) { if ((w -= dt) < 0 && !this.on) { this.on = true; ch.setWaving(true); } ch.group.rotation.y = Math.atan2(p.x - at[i][0], p.z - at[i][1]); ch.update(dt, 0); } }; });
  window.sailing = Y.sailing; return (window.voyage = Y.setSail(ctx, { ship, wake, truck, cat, folk, hero: { who } }));
}
/** Load the slot anew from the clean copy; go: name of what to run after it (the tool answers at once, the pictures come through the receiver). */
export function run(fn) { window.__out = null; fn().then((x) => { window.__out = x ?? 'ok'; }, (e) => { window.__out = String(e?.stack || e); }); }
/** Single moments of the voyage in the full picture, side by side: at = seconds. */
export async function moments(name, at, w = 430) {
  const v = window.voyage, src = G().engine.renderer.domElement, h = Math.round((w * src.height) / src.width), out = document.createElement('canvas'), c = out.getContext('2d'), I = G().engine.renderer.info.render, calls = []; out.width = w * at.length; out.height = h;
  for (let i = 0; i < at.length; i++) { while (v.t < at[i] && window.sailing()) window.ps.frame(1 / 60, v.t + 1 / 60 >= at[i]); c.drawImage(src, i * w, 0, w, h); c.fillStyle = '#000a'; c.fillRect(i * w, 0, 44, 22); c.fillStyle = '#fff'; c.font = '600 15px system-ui'; c.fillText(v.t.toFixed(1), i * w + 6, 16); calls.push(I.calls); await new Promise((r) => setTimeout(r, 0)); }
  await window.ps.post(name, out); return `${out.width}x${h}, calls ${calls.join()}`;
}
/** The real way: he stands before the ticket window, says "Set sail!", walks aboard. A sheet of the whole picture until the voyage begins. */
export async function board(name = 'board', { every = 2.4, n = 14, cols = 7, cell = 240, skip = 'away', wait = 20 } = {}) {
  const g = G(), F = () => g.world.ferry, ps = window.ps, Y = await import('/src/game/ferry-voyage.js'); window.sailing = Y.sailing; g.teleport(57.3, 19.5); F().skip(skip); await ps.run(1); g.teleport(57.3, 23); await ps.run(wait - 1); g.teleport(57.3, 19.5); await ps.run(1); const yes = [...document.querySelectorAll('.ferry button')].find((b) => /Set sail/.test(b.textContent)); if (yes) yes.click(); else F().board(); await new Promise((r) => setTimeout(r, 400));
  const key = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k })), W = [[55.9, 20.9], [52.6, 20.9], [50, 20.9], [47.4, 21.2]]; let i = 0;
  const steer = () => { const p = g.player.pos, w = F().trip?.stage === 'open' ? W[i] : null; if (w && Math.hypot(w[0] - p.x, w[1] - p.z) < 0.35) i++; const q = F().trip?.stage === 'open' ? W[i] : null; key('a', !!q && q[0] < p.x - 0.2); key('d', !!q && q[0] > p.x + 0.2); key('w', !!q && q[1] < p.z - 0.2); key('s', !!q && q[1] > p.z + 0.2); };
  const src = g.engine.renderer.domElement, h = Math.round((cell * src.height) / src.width), out = document.createElement('canvas'), c = out.getContext('2d'); out.width = cols * cell; out.height = Math.ceil(n / cols) * h; let top = 0, at = '';
  const now = () => (window.__realTime?.now || performance.now)(); let t = 0;
  for (let k = 0; k < n && !Y.sailing(); k++) { for (let s = 0; s < every && !Y.sailing(); s += 1 / 30) { steer(); const a = now(); ps.frame(1 / 30, true); const d = now() - a; t += 1 / 30; if (d > top) { top = d; at = `${t.toFixed(1)} ${F().phase}/${F().step}/${F().trip?.stage}`; } } c.drawImage(src, (k % cols) * cell, Math.floor(k / cols) * h, cell, h); c.fillStyle = '#000a'; c.fillRect((k % cols) * cell, Math.floor(k / cols) * h, 130, 18); c.fillStyle = '#fff'; c.font = '600 12px system-ui'; c.fillText(`${t.toFixed(0)} ${F().step} ${F().trip?.stage || ''}`, (k % cols) * cell + 4, Math.floor(k / cols) * h + 13); await new Promise((r) => setTimeout(r, 0)); }
  for (const k of 'wasd') key(k, false); await ps.post(name, out); window.voyage = Y.sailing(); return `sails ${!!Y.sailing()} after ${t.toFixed(1)} s, longest frame ${top.toFixed(0)} ms at ${at}`;
}
/** The voyage in real frames: longest frame and when, most draw calls. */
export async function cost(dt = 1 / 60) {
  const v = window.voyage, I = G().engine.renderer.info.render, now = () => (window.__realTime?.now || performance.now)(), slow = []; let sum = 0, n = 0, calls = 0, k = 0;
  while (window.sailing() && n < 4000) { const a = now(); window.ps.frame(dt, true); const d = now() - a; sum += d; n++; calls = Math.max(calls, I.calls); slow.push([+d.toFixed(1), +v.t.toFixed(2)]); if (++k % 30 === 0) await new Promise((r) => setTimeout(r, 0)); }
  slow.sort((a, b) => b[0] - a[0]); return `${n} frames, ${(sum / n).toFixed(2)} ms on average, most calls ${calls}, slowest ${slow.slice(0, 6).map((s) => s.join(' at ')).join('; ')}`;
}
/** Which frames of the voyage took longer than ms, and whether something new came onto the graphics card in them. */
export async function slow(ms = 22) {
  const V = window.voyage, I = G().engine.renderer.info, now = () => (window.__realTime?.now || performance.now)(), log = []; let k = 0, g = I.memory.geometries, p = I.programs.length;
  while (window.sailing() && k++ < 2200) { const a = now(); window.ps.frame(1 / 60, true); const d = now() - a; if (d > ms) log.push(`${V.t.toFixed(2)}: ${d.toFixed(0)} (geo ${I.memory.geometries - g}, prog ${I.programs.length - p})`); g = I.memory.geometries; p = I.programs.length; if (k % 30 === 0) await new Promise((r) => setTimeout(r, 0)); }
  return log.join('; ') || 'none';
}
/** The film: boarding quickly, the voyage and the arrival as they are. 30 pictures a second -> shots.mjs; the title is drawn onto it (the canvas does not have the interface). */
export async function film(name = 'sail') {
  const ps = window.ps, g = G(), Y = await import('/src/game/ferry-voyage.js'), F = () => g.world.ferry, C = await import('/src/config.js'); window.sailing = Y.sailing; ps.release; g.teleport(57.3, 23); F().skip('away'); await ps.run(20); F().board();
  const key = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k })), W = [[55.9, 20.9], [52.6, 20.9], [50, 20.9], [47.4, 21.2]]; let i = 0;
  const steer = () => { const p = g.player.pos, open = F().trip?.stage === 'open', w = open ? W[i] : null; if (w && Math.hypot(w[0] - p.x, w[1] - p.z) < 0.35) i++; const q = open ? W[i] : null; key('a', !!q && q[0] < p.x - 0.2); key('d', !!q && q[0] > p.x + 0.2); key('w', !!q && q[1] < p.z - 0.2); key('s', !!q && q[1] > p.z + 0.2); return !!Y.sailing(); };
  g.teleport(57.3, 19.5); await ps.film(name, { from: 0, until: () => steer() || F().trip?.stage === 'open', max: 90, speed: 4, text: 'The ferry comes for him' }); await ps.film(name, { until: steer, max: 40, speed: 1.5, text: 'All aboard' }); for (const k of 'wasd') key(k, false);
  const v = window.voyage = Y.sailing(), next = C.SHOP_NAMES[(g.state.shopLevel + 1) % C.SHOP_NAMES.length], ease = (a, b) => Math.max(0, Math.min(1, (v.t - a) / (b - a)));
  const over = (k, w) => { const on = ease(Y.T.mist, Y.T.mist + 0.7) * (1 - ease(17.9, 18.4)); if (on > 0) { k.save(); k.globalAlpha = on; k.textAlign = 'center'; k.fillStyle = '#fff8ea'; k.shadowColor = '#181e4299'; k.shadowBlur = 16; k.font = '600 17px Fredoka'; k.globalAlpha = on * ease(14.4, 15.1); k.fillText('Good morning,', w / 2, 208); k.globalAlpha = on; k.font = '700 46px Fredoka'; k.fillText(next, w / 2, 254); const m = ease(15.5, 15.8) * on; if (m > 0) { k.globalAlpha = m; k.shadowBlur = 0; k.font = '700 20px Fredoka'; const q = `Everything pays x${C.ECONOMY.shopMultiplier}`, tw = k.measureText(q).width + 34; k.fillStyle = '#f6c453'; k.beginPath(); k.roundRect((w - tw) / 2, 278, tw, 38, 19); k.fill(); k.fillStyle = '#1f3340'; k.fillText(q, w / 2, 304); } k.restore(); } };
  return ps.film(name, { until: () => !Y.sailing(), max: 40, speed: 1, text: '', over }).then(async (r) => `${r} | ` + await ps.film(name, { max: 1.5, speed: 1, text: '' }));
}
