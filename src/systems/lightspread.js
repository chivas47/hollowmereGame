// How far a light spreads on a tile map whose walls stop it. Pure (no canvas): systems/lighting.js keeps the
// results, render/lighting.js turns them into a soft mask over the light's own falloff.
//
// The light spreads cell by cell, as on any tile map in this kind of game (data/lighting.js SPREAD): every cell the
// light sees straight on gets it in full; a cell round a corner gets it by the shortest way round, fading with how
// much longer that way is than the straight line. So light bends a little round a corner and a pillar leaves a soft
// patch of dark behind it, never a hard-edged wedge. Walls take the light on their face, rim tiles deep, and pass
// none of it on.

// Where a light spreads from: its own point, or, for a light set into a wall (a sconce, a hearth on the north wall),
// the nearest point of an open tile within two tiles (below first). null: walled in, it spreads as in the open.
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

// Does the straight line from (ax, ay) to (bx, by) (px) cross a wall tile before the tile it ends in? kind: the
// tiles of a box tw wide from (tx0, ty0), holding both ends (non-zero: a wall).
function blocked(kind, tw, tx0, ty0, ax, ay, bx, by, T) {
  let tx = Math.floor(ax / T), ty = Math.floor(ay / T);
  const ex = Math.floor(bx / T), ey = Math.floor(by / T), dx = bx - ax, dy = by - ay;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const ix = dx ? Math.abs(T / dx) : Infinity, iy = dy ? Math.abs(T / dy) : Infinity;
  let mx = dx ? (sx > 0 ? (tx + 1) * T - ax : ax - tx * T) / Math.abs(dx) : Infinity;
  let my = dy ? (sy > 0 ? (ty + 1) * T - ay : ay - ty * T) / Math.abs(dy) : Infinity;
  while (tx !== ex || ty !== ey) {
    if (mx < my) { mx += ix; tx += sx; } else { my += iy; ty += sy; }
    if ((tx !== ex || ty !== ey) && kind[(ty - ty0) * tw + (tx - tx0)]) return true;
    if (mx > 1 && my > 1) break;
  }
  return false;
}

// A binary heap of cell indices by dist, on a typed array (no garbage a call).
function heap(dist, a) {
  let size = 0;
  return {
    get size() { return size; },
    push(k) {
      if (size === a.length) { const b = new Int32Array(a.length * 2); b.set(a); a = b; }
      let i = size++;
      while (i) { const p = (i - 1) >> 1, pk = a[p]; if (dist[pk] <= dist[k]) break; a[i] = pk; i = p; }
      a[i] = k;
    },
    pop() {
      const top = a[0], k = a[--size];
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= size) break;
        const m = l + 1 < size && dist[a[l + 1]] < dist[a[l]] ? l + 1 : l;
        if (dist[a[m]] >= dist[k]) break;
        a[i] = a[m]; i = m;
      }
      a[i] = k;
      return top;
    },
  };
}

// Working arrays, kept between calls and grown when a larger light needs them (the result is always new).
const scratch = { n: 0 };

// The light from (ox, oy) within R px: { x, y (world px of the field's top left), cols, rows, cell (px), v } where
// v[i] (0 to 1) is how much of the light reaches cell i, against open ground. Cells are `cells` to a tile and lie on
// the tile grid. rim: { depth (tiles), tiles, takes? } the walls that take light on their face (425: takes(x, y): whether
// the part of one at a world px does; all of it without); bend: tiles of detour over
// which light round a corner fades out.
export function spread(grid, blocks, ox, oy, R, { T = 16, cells = 2, bend = 2, rim = null } = {}) {
  const h = grid.length, w = grid[0]?.length || 0, c = T / cells;
  const solid = (tx, ty) => tx < 0 || ty < 0 || tx >= w || ty >= h || blocks.has(grid[ty][tx]);
  const lx = ox + 0.0137, ly = oy + 0.0173;   // off the tile lines, so no line runs exactly through a corner
  const cx0 = Math.floor((lx - R) / c), cy0 = Math.floor((ly - R) / c);
  const cols = Math.ceil((lx + R) / c) - cx0, rows = Math.ceil((ly + R) / c) - cy0, n = cols * rows;
  if (scratch.n < n) Object.assign(scratch, { n, dist: new Float32Array(n), straight: new Float32Array(n), wall: new Uint8Array(n), heap: new Int32Array(n) });
  const { dist, straight, wall } = scratch, through = rim && new Set(rim.tiles);   // wall: 1 a wall, 2 one that takes light on its face
  dist.fill(Infinity, 0, n); wall.fill(0, 0, n);
  // The tiles under the field, looked up once: 0 open, 1 a wall, 2 a wall that takes light on its face.
  const tx0 = Math.floor(cx0 / cells), ty0 = Math.floor(cy0 / cells), tw = Math.floor((cx0 + cols - 1) / cells) - tx0 + 1, th = Math.floor((cy0 + rows - 1) / cells) - ty0 + 1;
  const kind = new Uint8Array(tw * th);
  for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
    const gx = tx0 + tx, gy = ty0 + ty;
    if (solid(gx, gy)) kind[ty * tw + tx] = through && gx >= 0 && gy >= 0 && gx < w && gy < h && through.has(grid[gy][gx]) ? 2 : 1;
  }
  // What the light sees straight on, a tile at a time (from the light to the tile's middle): 0 not worked out yet,
  // 1 seen, 2 hidden.
  const sees = new Uint8Array(tw * th), off = [];   // off: 425: runs of cells [i, j, n] that take none though their wall does
  for (let j = 0; j < rows; j++) {
    const ty = Math.floor((cy0 + j) / cells) - ty0, py = (cy0 + j + 0.5) * c - ly;
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i, tx = Math.floor((cx0 + i) / cells) - tx0, t = ty * tw + tx, px = (cx0 + i + 0.5) * c - lx;
      straight[k] = Math.sqrt(px * px + py * py);
      if (kind[t]) {
        const none = kind[t] === 2 && rim.takes && !rim.takes((cx0 + i + 0.5) * c, (cy0 + j + 0.5) * c);
        wall[k] = none ? 1 : kind[t];
        if (none) { const run = off.at(-1); if (run && run[1] === j && run[0] + run[2] === i) run[2]++; else off.push([i, j, 1]); }
        continue;
      }
      if (straight[k] > R + c) continue;
      if (!sees[t]) sees[t] = blocked(kind, tw, tx0, ty0, lx, ly, (tx0 + tx + 0.5) * T, (ty0 + ty + 0.5) * T, T) ? 2 : 1;
      if (sees[t] === 1) dist[k] = straight[k];
    }
  }
  // Only the edge of what it sees starts the way round: a cell seen straight on is already as near as it gets.
  const q = heap(dist, scratch.heap);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    if (dist[k] === Infinity) continue;
    let rim0 = false;
    for (let b = -1; b <= 1 && !rim0; b++) for (let a = -1; a <= 1; a++) {
      const ni = i + a, nj = j + b;
      if (ni >= 0 && nj >= 0 && ni < cols && nj < rows && !wall[nj * cols + ni] && dist[nj * cols + ni] === Infinity) { rim0 = true; break; }
    }
    if (rim0) q.push(k);
  }
  // Round the corners: the shortest way through open cells from the ones the light sees. The detour (that way less
  // the straight line) only grows along a way, so a cell whose detour has used up the fade is dark and goes no further.
  const D = c * Math.SQRT2, fade = bend * T;
  while (q.size) {
    const k = q.pop(), i = k % cols, j = (k / cols) | 0, d = dist[k];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue;
      const ni = i + a, nj = j + b;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
      const m = nj * cols + ni;
      if (wall[m]) continue;
      if (a && b && (wall[j * cols + ni] || wall[nj * cols + i])) continue;   // never through a gap between two walls' corners
      const nd = d + (a && b ? D : c);
      if (nd < dist[m] && nd - straight[m] < fade) { dist[m] = nd; q.push(m); }
    }
  }
  const v = new Float32Array(n);
  for (let k = 0; k < n; k++) if (!wall[k] && dist[k] < Infinity) v[k] = Math.max(0, 1 - (dist[k] - straight[k]) / fade);
  // A wall's face takes the light that falls on it, rim tiles deep through rim.tiles, a little less each cell in.
  if (rim) {
    const deep = rim.depth * cells, NB = [1, -1, cols, -cols];
    let edge = [];
    for (let k = 0; k < n; k++) {
      if (wall[k] || !v[k]) continue;
      const i = k % cols;
      if ((i + 1 < cols && wall[k + 1] === 2) || (i > 0 && wall[k - 1] === 2) || wall[k + cols] === 2 || wall[k - cols] === 2) edge.push(k);
    }
    const got = new Float32Array(n), at = new Uint8Array(n);   // the light at a wall's face, carried in; the step it came
    for (const k of edge) got[k] = v[k];
    for (let step = 1; step <= deep && edge.length; step++) {
      const next = [], keep = 1 - (step - 1) / deep;
      for (const k of edge) {
        const i = k % cols;
        for (let e = 0; e < 4; e++) {
          if ((e === 0 && i + 1 >= cols) || (e === 1 && i === 0)) continue;
          const m = k + NB[e];
          if (m < 0 || m >= n || wall[m] !== 2 || got[k] * keep <= v[m]) continue;
          if (at[m] !== step) { at[m] = step; next.push(m); }
          got[m] = got[k]; v[m] = got[k] * keep;
        }
      }
      edge = next;
    }
  }
  return { x: cx0 * c, y: cy0 * c, cols, rows, cell: c, v, off };
}
