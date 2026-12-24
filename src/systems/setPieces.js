// Roadmap 167: stands a band's set-pieces on a built floor (data/setPieces.js), pure so tests can build floors with it.
import { PIECE, PIECE_SIZE, SET_PIECES } from '../data/setPieces.js';
import { standOn, distances } from './hollowGen.js';
import { ROCKS } from '../data/minerals.js';
import { LAVA } from '../data/hollow.js';
import { TILE } from '../data/tiles.js';
const SPAWN = { x: 2, y: 1 };   // the landing (systems/hollowGen.js)
// What is reached from the landing without crossing a crumbling bridge, and without breaking a rock either: two sets
// of "x,y".
function reached(g) {
  const set = (walk) => { const d = distances(walk, SPAWN.x, SPAWN.y), k = new Set(); walk.forEach((row, y) => row.forEach((t, x) => { if (d[y][x] >= 0) k.add(`${x},${y}`); })); return k; };
  return [set(g.map((row) => row.map((t) => (t === LAVA.crumble ? TILE.caveWall : t)))), set(g.map((row) => row.map((t) => (ROCKS[t] || t === LAVA.crumble ? TILE.caveWall : t))))];
}

// Stands up to the look's number of pieces on grid g (rows of characters, changed in place), each on open floor ('f'),
// or rock where the look says onRocks (the Bellows' and the Ash Slopes' floors are mostly rock; never keep, the rock
// the ladder hides under), never touching another piece, every tile through standOn (a piece that would cut anything
// off, or with a tile no floor beside it reaches, is taken away again); and what was reached without breaking a rock or
// crossing a crumbling bridge stays so (a quaking floor's way to its ladders needs no rock broken; the Rifts' ground is
// reached without the bridges). R: this floor's roll. Returns { pieces: [{ kind, x, y, w, h }], rocks: ["x,y" taken] }.
export function placeSetPieces(g, look, R, keep = null) {
  const S = SET_PIECES[look];
  if (!S) return { pieces: [], rocks: [] };
  const want = S.n[0] + Math.floor(R() * (S.n[1] - S.n[0] + 1)), out = [], taken = [], H = g.length, W = g[0].length;
  const ground = (t, i, j) => t === TILE.caveFloor || (S.onRocks && ROCKS[t] && `${i},${j}` !== keep);
  const free = (x, y, w, h) => {
    for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) {
      const t = g[j]?.[i], inside = i >= x && i < x + w && j >= y && j < y + h;
      if (inside ? !ground(t, i, j) : t === PIECE) return false;
    }
    return true;
  };
  let before = reached(g);
  for (let tries = 0; out.length < want && tries < 200; tries++) {
    const kind = S.kinds[(out.length + Math.floor(R() * S.kinds.length)) % S.kinds.length], [w, h] = PIECE_SIZE[kind];
    const x = 1 + Math.floor(R() * (W - w - 2)), y = 2 + Math.floor(R() * (H - h - 3));
    if ((x <= 5 && y <= 5) || !free(x, y, w, h)) continue;
    const was = [];
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { was.push([i, j, g[j][i]]); g[j][i] = TILE.caveFloor; }
    const done = [];
    for (const [i, j] of was) { if (!standOn(g, i, j, PIECE)) break; done.push([i, j]); }
    const foot = new Set(was.map(([i, j]) => `${i},${j}`)), d = done.length === was.length ? distances(g, SPAWN.x, SPAWN.y) : null;
    const now = d && done.every(([i, j]) => d[j][i] >= 0) ? reached(g) : null;
    if (now && before.every((set, k) => [...set].every((p) => foot.has(p) || now[k].has(p)))) {
      out.push({ kind, x, y, w, h }); taken.push(...was.filter((v) => ROCKS[v[2]]).map(([i, j]) => `${i},${j}`)); before = now;
    } else for (const [i, j, t] of was) g[j][i] = t;
  }
  return { pieces: out, rocks: taken };
}
