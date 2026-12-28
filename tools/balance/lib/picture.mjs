// The curve as one SVG: per player income a minute stacked by source, fame, cash in hand and every purchase of a place.
const COL = { garage: '#2a9d8f', boost: '#c9ced2', turn: '#7fd1c4', special: '#0f6b61', rescue: '#e76f51', wash: '#5aa9e6', lounge: '#a7d3f2', paint: '#9b8fd4', club: '#f6c453', project: '#b07a4f', diner: '#f26b5b', plates: '#b93a2b', gas: '#8fb339', pump: '#4d6b12', quickfit: '#6b7280', pitstop: '#374151' };
const ORDER = ['garage', 'turn', 'special', 'rescue', 'wash', 'lounge', 'paint', 'club', 'diner', 'plates', 'gas', 'pump', 'quickfit', 'pitstop'];
const kilo = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n));
export function picture(list, title = 'Income a minute by source, fame and cash') {
  const W = 1100, H = 300, X = 60, R = 1040, end = Math.max(...list.map((r) => r.end)), x = (t) => X + (R - X) * t / end, out = [];
  const top = Math.max(...list.flatMap((r) => r.minutes.map((m) => ORDER.reduce((a, k) => a + Math.max(0, m.r[k] || 0), 0)))) * 1.05, text = (px, y, s, o = '') => out.push(`<text x="${px}" y="${y}" ${o}>${s}</text>`);
  list.forEach((r, i) => {
    const y0 = 60 + (i + 1) * H - 50, h = H - 90, y = (v) => y0 - h * v / top, cash = Math.max(...r.minutes.map((m) => m.cash), 2e6);
    let low = r.minutes.map(() => 0); const smooth = (k) => r.minutes.map((_, j) => { let s = 0, n = 0; for (let q = Math.max(0, j - 3); q <= Math.min(r.minutes.length - 1, j + 3); q++) { s += Math.max(0, r.minutes[q].r[k] || 0); n++; } return s / n; });
    for (const k of ORDER) { const v = smooth(k); if (!v.some((q) => q > 0)) continue; const up = v.map((q, j) => low[j] + q); out.push(`<path fill="${COL[k]}" d="M${r.minutes.map((m, j) => `${x(m.t).toFixed(1)},${y(up[j]).toFixed(1)}`).join('L')}L${r.minutes.map((m, j) => `${x(m.t).toFixed(1)},${y(low[j]).toFixed(1)}`).reverse().join('L')}Z"/>`); low = up; }
    out.push(`<path fill="none" stroke="#1f2933" stroke-width="1.6" d="M${r.minutes.map((m) => `${x(m.t).toFixed(1)},${(y0 - h * m.fame / 25).toFixed(1)}`).join('L')}"/>`, `<path fill="none" stroke="#1f2933" stroke-dasharray="4 3" d="M${r.minutes.map((m) => `${x(m.t).toFixed(1)},${(y0 - h * m.cash / cash).toFixed(1)}`).join('L')}"/>`);
    text(X, y0 - h - 8, `${r.who}: ferry after ${Math.floor(r.end / 60)} h ${String(Math.round(r.end % 60)).padStart(2, '0')}   (line: fame, 25 at the top; dashed: cash in hand, ${kilo(cash)} at the top)`, 'font-weight="600" font-size="13"');
    for (const v of [0.25, 0.5, 0.75, 1]) { const q = top / 1.05 * v; out.push(`<line x1="${X}" x2="${R}" y1="${y(q)}" y2="${y(q)}" stroke="#0001"/>`); text(X - 6, y(q) + 4, kilo(q), 'text-anchor="end"'); }
    for (const b of r.buys) out.push(`<line x1="${x(b.t)}" x2="${x(b.t)}" y1="${y0}" y2="${y0 + (b.kind === 'place' || b.id === 'ferry' ? 11 : 5)}" stroke="${b.kind === 'place' || b.id === 'ferry' ? '#d1495b' : '#98a2ad'}"/>`);
    let lx = -99, row = 0; for (const b of r.buys) if (b.kind === 'place' || (b.id === 'ferry' && !b.kind)) { const px = x(b.t); row = px - lx < 52 ? 1 - row : 0; lx = px; text(px, y0 + 20 + row * 10, b.id.replace(' 1', ''), 'text-anchor="middle" font-size="9" fill="#d1495b"'); }
    for (let m = 0; m <= end; m += 30) text(x(m), y0 + 42, `${m / 60} h`, 'text-anchor="middle" fill="#66707a"');
  });
  let lx = X; for (const k of ORDER) { out.push(`<rect x="${lx}" y="32" width="10" height="10" fill="${COL[k]}"/>`); text(lx + 13, 41, k); lx += 24 + k.length * 6.4; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${70 + list.length * H}" font-family="Helvetica, Arial, sans-serif" font-size="10.5" fill="#1f2933"><rect width="100%" height="100%" fill="#fff"/><text x="${X}" y="22" font-size="16" font-weight="700">${title}</text>${out.join('\n')}</svg>`;
}
