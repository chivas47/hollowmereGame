// Shadow geometry, pure (no canvas): what a light at a point can reach on a tile map whose walls stop it.
// edgesOf(grid, blocks) turns the walls into straight edges once per map (rebuilt when a tile changes);
// reach(edges, x, y, R) is the area lit from (x, y) within R px: a polygon, and the wall tiles whose face it falls
// on, lit a few tiles deep (rim), so a wall reads as lit on its face and only what stands behind it is in shadow.
// systems/lighting.js keeps the results; render/lighting.js clips each light to them.

// A tile map's walls as edges between a wall tile and an open one, joined into straight runs. Off the map counts
// as wall. Each edge: { x1, y1, x2, y2 } in px, along x or y, and wx, wy: the step from the open side to the wall.
export function edgesOf(grid, blocks, T = 16) {
  const h = grid.length, w = grid[0]?.length || 0;
  const solid = (x, y) => x < 0 || y < 0 || x >= w || y >= h || blocks.has(grid[y][x]);
  const out = [];
  // along x: the line under row y - 1 and over row y
  for (let y = 0; y <= h; y++) {
    let run = null;
    for (let x = 0; x <= w; x++) {
      const a = x < w && solid(x, y - 1), b = x < w && solid(x, y), side = x < w && a !== b ? (a ? -1 : 1) : 0;
      if (run && run.wy !== side) { out.push(run); run = null; }
      if (side && !run) run = { x1: x * T, y1: y * T, x2: x * T, y2: y * T, wx: 0, wy: side };
      if (run) run.x2 = (x + 1) * T;
    }
  }
  // along y: the line left of column x
  for (let x = 0; x <= w; x++) {
    let run = null;
    for (let y = 0; y <= h; y++) {
      const a = y < h && solid(x - 1, y), b = y < h && solid(x, y), side = y < h && a !== b ? (a ? -1 : 1) : 0;
      if (run && run.wx !== side) { out.push(run); run = null; }
      if (side && !run) run = { x1: x * T, y1: y * T, x2: x * T, y2: y * T, wx: side, wy: 0 };
      if (run) run.y2 = (y + 1) * T;
    }
  }
  return out;
}

// Where a light's shadows are cast from: its own point, or, for a light set into a wall (a sconce, a hearth on the
// north wall), the nearest point of an open tile within two tiles (below first). null: walled in, no shadows.
export function openPoint(grid, blocks, x, y, T = 16) {
  const h = grid.length, w = grid[0]?.length || 0, tx = Math.floor(x / T), ty = Math.floor(y / T);
  const open = (cx, cy) => cx >= 0 && cy >= 0 && cx < w && cy < h && !blocks.has(grid[cy][cx]);
  if (open(tx, ty)) return { x, y };
  for (let d = 1; d <= 2; d++) {
    for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
      const cx = tx + dx * d, cy = ty + dy * d;
      if (!open(cx, cy)) continue;
      const clamp = (v, lo) => Math.max(lo + 0.5, Math.min(lo + T - 0.5, v));
      return { x: clamp(x, cx * T), y: clamp(y, cy * T) };
    }
  }
  return null;
}

const EPS = 1e-4;
// The nearest edge a ray from (ox, oy) along (dx, dy) meets: [t, edge index], t in ray lengths.
function cast(edges, ox, oy, dx, dy) {
  let best = Infinity, hit = -1;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i], ex = e.x2 - e.x1, ey = e.y2 - e.y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const ax = e.x1 - ox, ay = e.y1 - oy;
    const t = (ax * ey - ay * ex) / den, u = (ax * dy - ay * dx) / den;
    if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && t < best) { best = t; hit = i; }
  }
  return [best, hit];
}

// The area lit from (ox, oy) within R px: { poly: [x0, y0, x1, y1, ...] (clockwise on screen), cells: [[tx, ty], ...]
// (wall tiles lit, rim tiles deep through rim.tiles) }. edges: edgesOf()'s; grid and rim: for the lit walls.
export function reach(edges, lx, ly, R, { grid, rim, T = 16 } = {}) {
  const ox = lx + 0.0137, oy = ly + 0.0173;   // off the tile lines, so no ray runs along an edge or through a corner exactly
  const x0 = ox - R, y0 = oy - R, x1 = ox + R, y1 = oy + R;
  // Only edges near enough, and facing the light: the nearest edge any ray meets always faces it.
  const near = edges.filter((e) => Math.max(e.x1, e.x2) >= x0 && Math.min(e.x1, e.x2) <= x1 && Math.max(e.y1, e.y2) >= y0 && Math.min(e.y1, e.y2) <= y1
    && (e.wy ? Math.sign(e.y1 - oy) === e.wy : Math.sign(e.x1 - ox) === e.wx));
  const box = [{ x1: x0, y1: y0, x2: x1, y2: y0 }, { x1, y1: y0, x2: x1, y2: y1 }, { x1: x1, y1, x2: x0, y2: y1 }, { x1: x0, y1, x2: x0, y2: y0 }];
  const all = near.concat(box), first = near.length;
  const angles = [];
  const seen = new Set();
  for (const e of all) for (const [px, py] of [[e.x1, e.y1], [e.x2, e.y2]]) {
    const key = px + ',' + py;
    if (seen.has(key)) continue;
    seen.add(key);
    const a = Math.atan2(py - oy, px - ox);
    angles.push(a - EPS, a, a + EPS);
  }
  angles.sort((a, b) => a - b);
  const hits = [];
  for (const a of angles) {
    const dx = Math.cos(a), dy = Math.sin(a), [t, i] = cast(all, ox, oy, dx, dy);
    if (i < 0) continue;
    hits.push({ x: ox + dx * t, y: oy + dy * t, i });
  }
  const poly = [];
  for (const p of hits) poly.push(p.x, p.y);
  return { poly, cells: grid && rim ? litWalls(all, hits, first, grid, rim, T) : [] };
}

// The wall tiles lit: each stretch of an edge the polygon runs along (two hits on it in a row) lights the tiles
// behind it, rim.depth deep through rim.tiles; a lone hit lights the tile it lands on.
function litWalls(all, hits, first, grid, rim, T) {
  const out = new Map(), h = grid.length, w = grid[0]?.length || 0, through = new Set(rim.tiles);
  const light = (tx, ty, sx, sy) => {
    for (let d = 0; d < rim.depth; d++) {
      const cx = tx + sx * d, cy = ty + sy * d;
      if (cx < 0 || cy < 0 || cx >= w || cy >= h || !through.has(grid[cy][cx])) return;
      out.set(cx + ',' + cy, [cx, cy]);
    }
  };
  const along = (e, a, b) => {   // a, b: positions along the edge's own axis, held inside the edge
    const s0 = e.wy ? Math.min(e.x1, e.x2) : Math.min(e.y1, e.y2), s1 = e.wy ? Math.max(e.x1, e.x2) : Math.max(e.y1, e.y2);
    const lo = Math.max(s0, Math.min(a, b, s1 - 1e-3)), hi = Math.min(s1, Math.max(a, b, lo + 1e-3));
    if (e.wy) { const ty = e.y1 / T + (e.wy < 0 ? -1 : 0); for (let tx = Math.floor(lo / T); tx <= Math.floor((hi - 1e-6) / T); tx++) light(tx, ty, 0, e.wy); }
    else { const tx = e.x1 / T + (e.wx < 0 ? -1 : 0); for (let ty = Math.floor(lo / T); ty <= Math.floor((hi - 1e-6) / T); ty++) light(tx, ty, e.wx, 0); }
  };
  for (let k = 0; k < hits.length; k++) {
    const p = hits[k], q = hits[(k + 1) % hits.length];
    if (p.i >= first) continue;
    const e = all[p.i];
    if (q.i === p.i) along(e, e.wy ? p.x : p.y, e.wy ? q.x : q.y);
    else along(e, e.wy ? p.x : p.y, e.wy ? p.x : p.y);   // a lone hit: the tile it lands on
  }
  return [...out.values()];
}
