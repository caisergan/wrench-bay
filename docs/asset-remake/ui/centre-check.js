// Optical centring check for the interface, run in the page (dev server only):
//   const { check } = await import('/docs/asset-remake/ui/centre-check.js'); await check()
// For every chip-like box on screen (a filled box up to 64 px high with one line in it) it measures the real ink of the text
// and of the icons in it, and lists those whose middle is more than `tol` px off the middle of the box. + = too low.
const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const inkCache = new Map();

/** Ink box of an inline SVG as parts of its size: { top, bottom, left, right }. Drawn with the colours it has on the page. */
export async function svgInk(svg) {
  const cs = getComputedStyle(svg), ico = cs.getPropertyValue('--ico').trim() || '#fff', col = cs.color;
  const key = svg.innerHTML;
  if (inkCache.has(key)) return inkCache.get(key);
  const s = 96, src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${svg.getAttribute('viewBox')}" width="${s}" height="${s}" style="color:${col};--ico:${ico};--c:#888">${key}</svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml,' + encodeURIComponent(src);
  try { await img.decode(); } catch { inkCache.set(key, null); return null; }
  ctx.canvas.width = ctx.canvas.height = s;
  ctx.drawImage(img, 0, 0, s, s);
  const d = ctx.getImageData(0, 0, s, s).data;
  let t = s, b = -1, l = s, r = -1;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (d[(y * s + x) * 4 + 3] > 90) { t = Math.min(t, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x); }
  const o = b < 0 ? null : { top: t / s, bottom: (b + 1) / s, left: l / s, right: (r + 1) / s };
  inkCache.set(key, o);
  return o;
}
function textInk(node) {
  const range = document.createRange(); range.selectNodeContents(node);
  const rects = [...range.getClientRects()].filter((r) => r.width > 0);
  if (rects.length !== 1) return null;
  const cs = getComputedStyle(node.parentElement);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(node.textContent.trim()), r = rects[0];
  const k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
  const base = r.top + m.fontBoundingBoxAscent * k;
  // letters are judged by their body (capitals, digits), not by a comma or a g below the line
  const word = /[A-Za-z0-9]/.test(node.textContent), cap = word ? ctx.measureText(/[A-Z0-9]/.test(node.textContent) ? 'H' : 'x') : m;
  return { top: base - cap.actualBoundingBoxAscent * k, bottom: base + (word ? 0 : cap.actualBoundingBoxDescent * k), left: r.left, right: r.right };
}
const filled = (el) => {
  const cs = getComputedStyle(el);
  return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none') && parseFloat(cs.borderRadius) > 0;
};
const seen = (el) => {
  for (let e = el; e && e.id !== 'ui'; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.opacity === '0' || cs.display === 'none') return false; }
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0;
};
const name = (el) => (el.className?.baseVal ?? el.className ?? '').toString().split(' ').slice(0, 2).join('.') || el.tagName.toLowerCase();

export async function check({ root = document.getElementById('ui'), tol = 0.6, maxH = 64 } = {}) {
  await document.fonts.ready;
  const items = [], out = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) if (walk.currentNode.textContent.trim() && !walk.currentNode.parentElement.closest('svg')) items.push([walk.currentNode, walk.currentNode.parentElement]);
  for (const s of root.querySelectorAll('svg.ico')) items.push([s, s.parentElement]);
  const boxes = new Map();                                             // box -> its ink pieces
  for (const [node, parent] of items) {
    let box = parent;
    while (box && box !== root && !filled(box)) box = box.parentElement;
    if (!box || box === root || !seen(parent)) continue;
    const b = box.getBoundingClientRect();
    if (b.height > maxH || b.height < 10) continue;
    let ink;
    if (node.nodeType === 3) ink = textInk(node);
    else {
      const r = node.getBoundingClientRect(), i = await svgInk(node);
      ink = i && { top: r.top + i.top * r.height, bottom: r.top + i.bottom * r.height, left: r.left + i.left * r.width, right: r.left + i.right * r.width };
    }
    if (!ink || ink.bottom - ink.top < 3) continue;
    if (!boxes.has(box)) boxes.set(box, { b, list: [] });
    boxes.get(box).list.push({ ...ink, what: node.nodeType === 3 ? `"${node.textContent.trim().slice(0, 14)}"` : 'icon in ' + name(parent) });
  }
  for (const [box, { b, list }] of boxes) {
    const my = (b.top + b.bottom) / 2, mx = (b.left + b.right) / 2;
    const top = Math.min(...list.map((i) => i.top)), bottom = Math.max(...list.map((i) => i.bottom));
    // lines on top of each other: only the whole stack has to sit in the middle
    const stack = list.some((i) => list.some((j) => i.bottom < j.top + 1));
    const all = stack ? [{ what: `stack of ${list.length}: ${list[0].what}`, top, bottom, left: 0, right: 0 }] : list;
    for (const i of all) {
      const dy = (i.top + i.bottom) / 2 - my, dx = list.length === 1 ? (i.left + i.right) / 2 - mx : 0;
      if (Math.abs(dy) > tol || Math.abs(dx) > tol + 0.4) out.push({ box: name(box), what: i.what, h: Math.round(b.height), dy: +dy.toFixed(1), dx: +dx.toFixed(1) });
    }
  }
  const uniq = new Map();
  for (const o of out) { const k = o.box + o.what.replace(/\d+/g, '#') + o.dy; if (!uniq.has(k)) uniq.set(k, o); }
  return { measured: items.length, off: [...uniq.values()].sort((p, q) => Math.abs(q.dy) - Math.abs(p.dy)) };
}
/** One line per finding, for the console. */
export async function report(opts) {
  const r = await check(opts);
  return `${r.measured} measured, ${r.off.length} off\n` + r.off.map((o) => `${o.box} ${o.what} h${o.h} dy ${o.dy} dx ${o.dx}`).join('\n');
}
