// A turned shape whose outline may run back inside itself (bucket, bowl, hubcap): Mesher.tube would twist there, because its rings follow the direction of the path.
/** rows: [radius (or [across, along]), way along the axis, step sideways = 0]; axis 'y' (up) or 'z' (towards you); col as in Mesher.grid. at: where its middle is. */
export function lathe(m, rows, col, { seg = 10, axis = 'y', at = [0, 0, 0], hard = null, skin = 0, shadow = true } = {}) {
  return m.grid(rows.map(([r, h, o = 0]) => Array.from({ length: seg }, (_, j) => {
    const a = (j / seg) * Math.PI * 2, [p, q] = Array.isArray(r) ? r : [r, r], x = Math.cos(a) * p + o, y = Math.sin(a) * q; return axis === 'y' ? [at[0] + x, at[1] + h, at[2] - y] : [at[0] + x, at[1] + y, at[2] + h];
  })), { wrap: true, col, hard, skin, shadow });
}
