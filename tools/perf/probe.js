// The measuring part, evaluated in the running page after prelude.js. Everything hangs on window.__perf (P).
(() => {
  const P = window.__perf, g = window.__game, E = g.engine, R = E.renderer, gl = R.getContext(), V3 = E.camera.position.constructor, M4 = E.camera.matrixWorld.constructor;
  const draw = R.render, idle = () => {}, picture = () => (E.drawScene ? E.drawScene() : draw.call(R, E.scene, E.camera));
  /** A module of the game, the very one it runs with: after an edit vite loads it with ?t=, and a plain import would give a second one. */
  P.mod = (path) => import(performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.split('?')[0].endsWith(path)).at(-1) || path);
  /** n frames; without a picture unless `show` (the game runs on, nothing is drawn). */
  P.run = (n, show = false) => { R.render = show ? draw : idle; for (let i = 0; i < n; i++) P.pump(); R.render = draw; };
  /** Put the player at (x, z), let the camera arrive and the place wake up. */
  P.go = (x, z, sec = 2.5) => { const p = g.player; if (p.mode === 'foot') p.teleport(x, z); P.run(Math.round(sec * 60)); return { cam: [+E.camTarget.x.toFixed(2), +E.camTarget.z.toFixed(2)], pos: [+p.pos.x.toFixed(2), +p.pos.z.toFixed(2)], mode: p.mode }; };
  /** The scene as it stands, once: calls and triangles of the picture and of the shadow pass, programs. */
  P.count = () => {
    const i = R.info, a = i.autoReset, au = R.shadowMap.autoUpdate; i.autoReset = false;
    R.shadowMap.autoUpdate = true; i.reset(); picture(); const all = [i.render.calls, i.render.triangles];
    R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; i.reset(); picture(); const pic = [i.render.calls, i.render.triangles];
    R.shadowMap.autoUpdate = au; i.autoReset = a;
    return { calls: pic[0], tris: pic[1], sCalls: all[0] - pic[0], sTris: all[1] - pic[1], programs: i.programs.length };
  };
  P.memory = () => { const sum = (m, f = (v) => v) => { let n = 0; for (const v of m.values()) n += f(v); return +(n / 1048576).toFixed(1); }; return { textures: P.gl.tex.size, texMB: sum(P.gl.tex, (v) => v.n), geometries: R.info.memory.geometries, geoMB: sum(P.gl.buf), rbMB: sum(P.gl.rb), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 }; };
  P.biggest = (n = 15) => [...P.gl.tex.values()].sort((a, b) => b.n - a.n).slice(0, n).map((t) => `${t.w}x${t.h}x${t.d} ${(t.n / 1048576).toFixed(1)}`);
  const mid = (a, q = 0.5) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(2); };
  /** JavaScript per frame over n drawn frames, game and drawing apart (ms: median, 99 %, worst). */
  P.time = (n = 300) => { const up = [], dr = []; let d = 0; R.render = (s, c) => { const t = P.real.now(); draw.call(R, s, c); d = P.real.now() - t; }; for (let i = 0; i < n; i++) { d = 0; const all = P.pump(); up.push(all - d); dr.push(d); } R.render = draw; const sum = up.map((u, i) => u + dr[i]); return { js: mid(sum), worst: +Math.max(...sum).toFixed(1), game: mid(up), draw: mid(dr) }; };
  /** A against B in one page, in turns: a(), 40 frames, b(), 40 frames ... Medians of game and drawing (ms). Code as text: '__game.engine...'. */
  P.ab = (a, b, rounds = 8) => { const got = [[], []], f = [(0, eval)(`() => {${a}}`), (0, eval)(`() => {${b}}`)]; for (let r = 0; r < rounds * 2; r++) { const k = r % 2; f[k](); P.time(4); got[k].push(P.time(40)); } const m = (k, w) => mid(got[k].map((t) => t[w])); return { a: { js: m(0, 'js'), game: m(0, 'game'), draw: m(0, 'draw') }, b: { js: m(1, 'js'), game: m(1, 'game'), draw: m(1, 'draw') } }; };
  /** Graphics time of one frame by timer query, median of n (null where the browser has none). */
  P.gpu = async (n = 12) => {
    const x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!x) return null; const out = [];
    for (let i = 0; i < n; i++) { const q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); draw.call(R, E.scene, E.camera); gl.endQuery(x.TIME_ELAPSED_EXT); gl.flush(); for (let k = 0; k < 100; k++) { await P.wait(4); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(x.GPU_DISJOINT_EXT)) out.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); break; } } gl.deleteQuery(q); }
    return out.length ? mid(out) : null;
  };
  /** The picture as a PNG data URL (drawn now, so the buffer is still there). */
  P.png = () => { picture(); return R.domElement.toDataURL('image/png'); };
  /** Pixels that differ from an earlier PNG: how many, by how much at most, and where (box); `mark` = a picture of them. */
  P.diff = async (url, tol = 2) => {
    picture(); const c = R.domElement, w = c.width, h = c.height, take = (s) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(s, 0, 0); return [k, x, x.getImageData(0, 0, w, h)]; };
    const [, , now] = take(c), im = new Image(); im.src = url; await im.decode(); if (im.width !== w || im.height !== h) return { error: `size ${im.width}x${im.height} against ${w}x${h}` };
    const [k, x, was] = take(im); let n = 0, max = 0, big = 0, box = [w, h, 0, 0]; const a = now.data, b = was.data;
    for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > tol) { n++; if (d > 24) big++; max = Math.max(max, d); const px = (i / 4) % w, py = Math.floor(i / 4 / w); box = [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)]; b[i] = 255; b[i + 1] = 0; b[i + 2] = 255; } else { b[i] = a[i] >> 1; b[i + 1] = a[i + 1] >> 1; b[i + 2] = a[i + 2] >> 1; } }
    x.putImageData(was, 0, 0); return { changed: n, big, max, box: n ? box : null, mark: n ? k.toDataURL('image/jpeg', 0.8) : null };
  };
  /** The same moment with the savings off and on: pixels that differ clearly (more than 24 of 255) or at all (more than 2), and where. */
  P.same = () => {
    const grab = () => { const c = R.domElement, k = P.pad ??= document.createElement('canvas'); if (k.width !== c.width || k.height !== c.height) { k.width = c.width; k.height = c.height; } const x = P.padx ??= k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    E.perf.savings = false; picture(); const a = grab(), offCalls = P.count(); E.perf.savings = true; picture(); const b = grab(), onCalls = P.count(), w = R.domElement.width; let n = 0, big = 0, box = [1e9, 1e9, 0, 0];
    for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 2) { n++; if (d > 24) { big++; const x = (i / 4) % w, y = Math.floor(i / 4 / w); box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; } } }
    return { n, big, box: big ? box : null, off: offCalls.calls + offCalls.sCalls, on: onCalls.calls + onCalls.sCalls };
  };
  /** Layers drawn per pixel: the scene again with every material replaced by a faint additive one. { layers, clear, png } */
  P.overdraw = () => {
    const THREE_ADD = 2, kept = [], bg = E.scene.background, fog = E.scene.fog, tm = R.toneMapping, cs = R.outputColorSpace, made = new Map(); let Basic = null;
    E.scene.traverse((o) => { if (!Basic && o.material && !Array.isArray(o.material) && o.material.isMeshBasicMaterial) Basic = o.material.constructor; });
    const swap = (m) => { if (!made.has(m)) { const q = new Basic({ blending: THREE_ADD, transparent: m.transparent, depthWrite: m.depthWrite, depthTest: m.depthTest, side: m.side, fog: false, toneMapped: false }); q.color.setRGB(8 / 255, 8 / 255, 8 / 255); made.set(m, q); } return made.get(m); };
    E.scene.traverse((o) => { if (o.isMesh && o.material) { kept.push([o, o.material]); o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material); } });
    E.scene.background = null; E.scene.fog = null; R.toneMapping = 0; R.outputColorSpace = 'srgb-linear'; const cc = R.getClearColor(new (E.scene.background?.constructor ?? E.sun.color.constructor)()), ca = R.getClearAlpha(); R.setClearColor(0x000000, 1);
    R.shadowMap.autoUpdate = false; draw.call(R, E.scene, E.camera);
    const c = R.domElement, k = document.createElement('canvas'); k.width = c.width >> 1; k.height = c.height >> 1; const x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, k.width, k.height);
    const im = x.getImageData(0, 0, k.width, k.height), d = im.data; let sum = 0, top = 0; const ramp = [[0, 0, 40], [0, 90, 200], [0, 190, 120], [230, 220, 0], [255, 120, 0], [230, 0, 40], [255, 0, 255], [255, 255, 255]];
    for (let i = 0; i < d.length; i += 4) { const n = Math.round(d[i] / 8); sum += n; top = Math.max(top, n); const q = ramp[Math.min(7, n)]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
    x.putImageData(im, 0, 0); const jpg = k.toDataURL('image/jpeg', 0.85);
    for (const [o, m] of kept) o.material = m; for (const m of made.values()) m.dispose(); E.scene.background = bg; E.scene.fog = fog; R.toneMapping = tm; R.outputColorSpace = cs; R.setClearColor(cc, ca); R.shadowMap.autoUpdate = true;
    return { layers: +(sum / (d.length / 4)).toFixed(2), top, jpg };
  };
  /** Every mesh the camera (or the sun, whose shadow reaches the picture) sees: [mesh, triangles]. */
  P.seen = (shadow = false) => {
    const cam = shadow ? E.sun.shadow.camera : E.camera, fr = shadow ? (E.sunReach ? E.sun.shadow.getFrustum() : null) : E.sunReach ? new E.sun.shadow._frustum.constructor().setFromProjectionMatrix(new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) : null, out = [], c = new V3(), e = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    const planes = [[3, 0, 1], [3, 0, -1], [3, 1, 1], [3, 1, -1], [3, 2, 1], [3, 2, -1]].map(([w, r, s]) => { const q = [0, 1, 2, 3].map((i) => e[i * 4 + w] + s * e[i * 4 + r]), l = Math.hypot(q[0], q[1], q[2]); return q.map((v) => v / l); });
    const walk = (o) => {
      if (!o.visible) return;
      if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && (!shadow || o.castShadow) && o.layers.test(E.camera.layers)) {
        const gm = o.geometry, s = o.boundingSphere ?? (gm.boundingSphere || (gm.computeBoundingSphere(), gm.boundingSphere)); c.copy(s.center).applyMatrix4(o.matrixWorld); const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
        const inside = !o.frustumCulled || (fr && o.intersectsFrustum ? o.intersectsFrustum(fr) : planes.every((q) => q[0] * c.x + q[1] * c.y + q[2] * c.z + q[3] > -r)), n = (gm.index ? gm.index.count : gm.attributes.position?.count ?? 0), cut = Math.min(n, gm.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1);
        if (inside && cut > 0) out.push([o, cut]);
      }
      for (const q of o.children) walk(q);
    };
    walk(E.scene); return out;
  };
  const key = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return `${P.by(o) || o.name || '(root)'} | ${m.name || m.type}${m.transparent ? ' T' : ''}`; };
  /** Who draws, by maker and material. [{ calls, tris, what }] */
  P.census = (shadow = false) => { const rows = new Map(); for (const [o, n] of P.seen(shadow)) { const k = key(o), r = rows.get(k) ?? { calls: 0, tris: 0 }; r.calls += Array.isArray(o.material) ? o.geometry.groups.length : 1; r.tris += n; rows.set(k, r); } return [...rows].map(([what, r]) => ({ what, calls: r.calls, tris: Math.round(r.tris) })).sort((x, y) => y.calls - x.calls); };
  /** Meshes that show the same shape in the same material: [calls that rows of copies would save, by maker]. */
  P.twins = (shadow = false) => { const g = new Map(), rows = new Map(); for (const [o] of P.seen(shadow)) { if (o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) continue; const k = `${o.geometry.id}/${o.material.id}/${o.castShadow}/${o.receiveShadow}/${o.renderOrder}`; if (g.has(k)) { const w = key(o); rows.set(w, (rows.get(w) || 0) + 1); } else g.set(k, 1); } return [...rows].sort((a, b) => b[1] - a[1]); };
  P.cast = () => { const c = E.camTarget, near = (p) => p && Math.abs(p.x - c.x) < 11 && p.z > c.z - 20 && p.z < c.z + 11; let cars = 0, people = 0; const q = new V3(); for (const k of g.world.allCars) if (k.mode !== 'gone' && near(k.pos)) cars++; E.scene.traverseVisible((o) => { if (o.isSkinnedMesh || /^(char|person|customer)/.test(o.name)) { o.getWorldPosition(q); if (near(q)) people++; } }); return { cars, people }; };
  return 'ready';
})()
