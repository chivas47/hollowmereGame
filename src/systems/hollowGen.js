// v366 (roadmap 120a): floor shapes for the mine's bands (the Hollow's: data/hollow.js; v382 the Sunken Cavern's: data/sunken.js). Pure: each takes the floor's random
// numbers (R), its band and a rockFor(roll) that picks a rock tile for this floor, and returns the grid with its rocks,
// cracked walls and pockets. systems/mine.js turns the grid into a floor (rocks, the ladder, the landing).
import { CRACK, WATER, BRIDGE_H, BRIDGE_V, ICE, CRYPT, LAVA, CRYSTAL } from '../data/hollow.js';
import { tileKind } from '../data/mineTiles.js';
import { SAND, TOMB } from '../data/sunken.js';
import { LEDGE } from '../data/climbs.js';
import { TILE } from '../data/tiles.js';

const SPAWN = { x: 2, y: 1 };   // the ladder up sits just above, at (2, 0); the landing is x 1-4, y 1-4
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const inLanding = (x, y) => x <= 4 && y <= 4;
// v380 (roadmap 121d): what passes is the mine tile table's (data/mineTiles.js): floor and rock are walked (rock
// can be mined through), an object is reached (you stand beside it) but not walked through, a wall blocks.
export const isOpen = (t) => { const k = tileKind(t); return k === 'floor' || k === 'rock'; };

// Steps from (sx, sy) to every tile you can reach, as a h x w array (-1: cannot reach). Objects get a step count (you
// can get to them) but routes do not go through them; the start always counts. blocked: more tiles to treat as walls.
export function distances(g, sx, sy, blocked = null) {
  const h = g.length, w = g[0].length, d = Array.from({ length: h }, () => Array(w).fill(-1)), q = [[sx, sy]];
  d[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (i > 0 && !isOpen(g[y][x])) continue;   // an object: reached, not passed through
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (ny < 0 || nx < 0 || ny >= h || nx >= w || d[ny][nx] >= 0 || blocked?.has(g[ny][nx])) continue;
      const k = tileKind(g[ny][nx]);
      if (k === 'wall') continue;
      d[ny][nx] = d[y][x] + 1; q.push([nx, ny]);
    }
  }
  return d;
}
// How many walkable tiles (floor and rock) can be reached from the landing.
const reachable = (g) => { const d = distances(g, SPAWN.x, SPAWN.y); let k = 0; g.forEach((row, y) => row.forEach((t, x) => { if (d[y][x] >= 0 && isOpen(t)) k++; })); return k; };
// Stands a solid piece (an object or a wall) on an open floor tile only if it cuts nothing off from the landing;
// returns whether it did. Every placement that must not strand anything goes through here.
export function standOn(g, x, y, t) {
  if (g[y]?.[x] !== TILE.caveFloor || inLanding(x, y)) return false;
  const before = reachable(g);
  g[y][x] = t;
  if (reachable(g) === before - 1) return true;
  g[y][x] = TILE.caveFloor;
  return false;
}

// The Rootways: winding tunnels dug by wandering diggers that branch from tunnels already dug (so every tunnel joins
// the landing), rounded off; cracked walls where two tunnels pass close but are far apart by foot (shortcuts), and
// small sealed pockets of ore behind a cracked wall.
export function tunnels(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2;
  const dug = [];
  const dig = (x, y) => { if (inside(x, y) && g[y][x] === TILE.caveWall) { g[y][x] = TILE.caveFloor; dug.push([x, y]); } };
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) dig(x, y);
  g[0][SPAWN.x] = TILE.ladderUp;
  // roadmap 191: great chambers first, apart from each other, each joined to the one before by a passage two wide; the
  // diggers below then branch from all of them
  const K = band.caverns, halls = [[3, 3, 2]], pick = ([a, b]) => a + R() * (b - a);
  for (let n = K ? K.count[0] + Math.floor(R() * (K.count[1] - K.count[0] + 1)) : 0, tries = 0; halls.length <= n && tries < 200; tries++) {
    const rx = pick(K.rx), ry = pick(K.ry), cx = Math.floor(rx + 2 + R() * (w - 2 * rx - 4)), cy = Math.floor(ry + 2 + R() * (h - 2 * ry - 4));
    if (halls.some(([x, y, r]) => Math.hypot(x - cx, (y - cy) * 1.3) < rx + r + 2)) continue;
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + (R() - 0.5) * 0.35) dig(x, y);
    const [px, py] = halls[halls.length - 1];
    for (let x = Math.min(px, cx); x <= Math.max(px, cx); x++) { dig(x, py); dig(x, py + 1); }
    for (let y = Math.min(py, cy); y <= Math.max(py, cy); y++) { dig(cx, y); dig(cx + 1, y); }
    halls.push([cx, cy, rx]);
  }
  const target = Math.round(band.open * (w - 2) * (h - 2));
  for (let guard = 0; dug.length < target && guard < 400; guard++) {
    // a digger starts from a tunnel already dug (the first from the landing), heading a random way
    let [x, y] = guard === 0 ? [4, 4] : dug[Math.floor(R() * dug.length)], [dx, dy] = DIRS[Math.floor(R() * 4)];
    const steps = 12 + Math.floor(R() * 24);
    for (let s = 0; s < steps; s++) {
      if (R() < 0.25) [dx, dy] = DIRS[Math.floor(R() * 4)];   // it mostly keeps its heading: long passages
      if (!inside(x + dx, y + dy)) { [dx, dy] = [-dx, -dy]; continue; }
      x += dx; y += dy; dig(x, y);
      if (R() < (K ? 0.6 : 0.3)) dig(x + (dy ? 1 : 0), y + (dx ? 1 : 0));   // now and then two wide
    }
  }
  // round off: a wall tile with six or more open neighbours (of eight) is opened, so tunnels bulge into small caves
  const round = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveWall) continue;
    let n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && isOpen(g[y + j][x + i])) n++;
    if (n >= 6) round.push([x, y]);
  }
  round.forEach(([x, y]) => { g[y][x] = TILE.caveFloor; });

  const C = band.cracks, pockets = [], shortcuts = [];
  // pockets: a small room sealed in solid rock, a single cracked wall between it and a tunnel
  for (let p = 0; p < C.pockets; p++) {
    if (R() >= C.pocketChance) continue;
    for (let tries = 0; tries < 60; tries++) {
      const pw = 2 + Math.floor(R() * 2), ph = 2, px = 2 + Math.floor(R() * (w - pw - 4)), py = 2 + Math.floor(R() * (h - ph - 4));
      let solid = true;   // the room and a ring of one round it are all wall
      for (let y = py - 1; y <= py + ph && solid; y++) for (let x = px - 1; x <= px + pw && solid; x++) if (!inside(x, y) || g[y][x] !== TILE.caveWall || inLanding(x, y)) solid = false;
      if (!solid) continue;
      // a door: a ring tile (not a corner) with tunnel just beyond it
      const doors = [];
      for (let x = px; x < px + pw; x++) { doors.push([x, py - 1, x, py - 2]); doors.push([x, py + ph, x, py + ph + 1]); }
      for (let y = py; y < py + ph; y++) { doors.push([px - 1, y, px - 2, y]); doors.push([px + pw, y, px + pw + 1, y]); }
      const ok = doors.filter(([, , bx, by]) => g[by]?.[bx] === TILE.caveFloor);
      if (!ok.length) continue;
      const [cx, cy] = ok[Math.floor(R() * ok.length)];
      g[cy][cx] = CRACK;
      const cells = [];
      for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) { g[y][x] = TILE.caveFloor; cells.push([x, y]); }
      const [a, b] = C.pocketRocks, n = Math.min(cells.length, a + Math.floor(R() * (b - a + 1)));
      for (let i = 0; i < n; i++) { const [x, y] = cells.splice(Math.floor(R() * cells.length), 1)[0]; g[y][x] = rockFor(R(), true); }
      pockets.push({ door: [cx, cy], x: px, y: py, w: pw, h: ph });
      break;
    }
  }
  // shortcuts: a single wall between two tunnels that are at least `far` steps apart on foot
  const cands = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    if (g[y][x] !== TILE.caveWall) continue;
    if (g[y][x - 1] === TILE.caveFloor && g[y][x + 1] === TILE.caveFloor) cands.push([x, y, x - 1, y, x + 1, y]);
    else if (g[y - 1][x] === TILE.caveFloor && g[y + 1][x] === TILE.caveFloor) cands.push([x, y, x, y - 1, x, y + 1]);
  }
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  for (const [x, y, ax, ay, bx, by] of cands) {
    if (shortcuts.length >= C.shortcuts) break;
    if (shortcuts.some(([sx, sy]) => Math.abs(sx - x) + Math.abs(sy - y) < 6)) continue;
    const d = distances(g, ax, ay)[by][bx];
    if (d >= 0 && d < C.far) continue;   // close by foot already (or a pocket's far side): no shortcut needed
    if (d < 0) continue;
    g[y][x] = CRACK; shortcuts.push([x, y]);
  }
  // rocks on the open tunnel floor (pockets already hold theirs), never on the landing
  const reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveFloor || inLanding(x, y) || reach[y][x] < 0 || R() > band.rocks) continue;
    g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets, shortcuts };
}

// v368 (roadmap 120c): the Flooded Galleries: still water from wall to wall, round islands in it (the landing is one),
// joined by plank bridges along a spanning tree (every island reachable, a single way between any two, so bridges
// are choke points), each bridge an L: across, then down. Rocks only on the islands.
export function islands(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = WATER;
  g[0][SPAWN.x] = TILE.ladderUp;
  const land = (x, y) => { if (x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2) g[y][x] = TILE.caveFloor; };
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) land(x, y);
  const centres = [[3, 3]], [a, b] = band.islands, n = a + Math.floor(R() * (b - a + 1));
  for (let tries = 0; centres.length <= n && tries < 400; tries++) {
    const [ra, rb] = band.radius, rad = ra + R() * (rb - ra), cx = 3 + Math.floor(R() * (w - 6)), cy = 3 + Math.floor(R() * (h - 6));
    if (centres.some(([x, y]) => Math.hypot(x - cx, y - cy) < rad + 4)) continue;   // apart, with water between
    for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad - 2); x <= cx + rad + 2; x++) {
      const d = Math.hypot((x - cx) / 1.25, y - cy);   // a little wider than tall
      if (d <= rad + (R() - 0.5) * 0.8) land(x, y);
    }
    if (rad > 3 && R() < 0.5) g[cy][cx] = TILE.caveWall;   // a rock pillar on a big island
    centres.push([cx, cy]);
  }
  // Prim's tree over the island centres, nearest first; each edge an L of plank (across on row ay, then down column bx)
  const joined = [0], left = centres.map((_, i) => i).slice(1);
  const plank = (x, y, t) => { if (g[y][x] === WATER) g[y][x] = t; };
  while (left.length) {
    let best = null;
    for (const i of joined) for (const j of left) {
      const d = Math.abs(centres[i][0] - centres[j][0]) + Math.abs(centres[i][1] - centres[j][1]);
      if (!best || d < best[2]) best = [i, j, d];
    }
    const [i, j] = best, [ax, ay] = centres[i], [bx, by] = centres[j];
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) plank(x, ay, BRIDGE_H);
    for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) plank(bx, y, BRIDGE_V);
    if (g[ay][bx] === BRIDGE_H || g[ay][bx] === BRIDGE_V) g[ay][bx] = TILE.caveFloor;   // the turn: a little landing stage
    if (g[ay][bx] === TILE.caveWall) g[ay][bx] = TILE.caveFloor;
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) if (g[ay][x] === TILE.caveWall) g[ay][x] = TILE.caveFloor;   // a pillar in the way gives
    for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) if (g[y][bx] === TILE.caveWall) g[y][bx] = TILE.caveFloor;
    joined.push(j); left.splice(left.indexOf(j), 1);
  }
  let reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (g[y][x] === TILE.caveFloor && reach[y][x] < 0) g[y][x] = WATER;   // a ragged edge cut off from its island
  reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveFloor || inLanding(x, y) || reach[y][x] < 0 || R() > band.rocks) continue;
    g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets: [], shortcuts: [] };
}

// v369 (roadmap 120d): the Frost Halls: long straight halls, each crossing one already dug (so all join the landing),
// a few side rooms off them, then ice across whole stretches of each hall; a few rocks stand on the ice and stop a
// slide, and they never hide the ladder (noLadder). Plain rocks only on dry floor.
export function halls(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2;
  const carve = (x0, y0, x1, y1, t = TILE.caveFloor) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) g[y][x] = t; };
  carve(1, 1, 4, 4);
  g[0][SPAWN.x] = TILE.ladderUp;
  const list = [], [ha, hb] = band.halls, n = ha + Math.floor(R() * (hb - ha + 1)), [wa, wb] = band.width;
  const span = (size, lo, hi) => {   // a long run along one axis that covers lo..hi, inside the walls
    const len = Math.max(hi - lo + 4, Math.floor((size - 2) * (0.55 + R() * 0.4))), most = size - 2 - len;
    const from = Math.max(1, Math.min(most, lo - Math.floor(R() * Math.max(1, len - (hi - lo)))));
    return [from, Math.min(size - 2, from + len)];
  };
  const far = () => Math.max(R(), R());   // crossings lean toward a hall's far end, so the halls spread out from the landing
  for (let i = 0; i < n; i++) {
    const wd = wa + Math.floor(R() * (wb - wa + 1));
    let hl;
    if (i === 0) { const [x0, x1] = span(w, 1, 4); hl = { x0, x1, y0: 2, y1: 1 + wd, across: true }; }   // through the landing
    else {
      const from = R() < 0.6 ? list[i - 1] : list[Math.floor(R() * list.length)];   // crosses an earlier hall, mostly the last
      if (from.across) {   // a hall down, crossing it at a random point along it
        const x = from.x0 + Math.floor(far() * Math.max(1, from.x1 - from.x0 - wd)), [y0, y1] = span(h, from.y0, from.y1);
        hl = { x0: x, x1: x + wd - 1, y0, y1, across: false };
      } else {
        const y = from.y0 + Math.floor(far() * Math.max(1, from.y1 - from.y0 - wd)), [x0, x1] = span(w, from.x0, from.x1);
        hl = { x0, x1, y0: y, y1: y + wd - 1, across: true };
      }
    }
    carve(hl.x0, hl.y0, hl.x1, hl.y1);
    list.push(hl);
  }
  // side rooms: a small room off a hall's side
  const [ra, rb] = band.rooms;
  for (let i = 0, m = ra + Math.floor(R() * (rb - ra + 1)); i < m; i++) {
    const hl = list[Math.floor(R() * list.length)], rw = 4 + Math.floor(R() * 3), rh = 3 + Math.floor(R() * 2);
    const x = hl.across ? hl.x0 + Math.floor(R() * Math.max(1, hl.x1 - hl.x0 - rw)) : (R() < 0.5 ? hl.x0 - rw : hl.x1 + 1);
    const y = hl.across ? (R() < 0.5 ? hl.y0 - rh : hl.y1 + 1) : hl.y0 + Math.floor(R() * Math.max(1, hl.y1 - hl.y0 - rh));
    carve(x, y, x + rw - 1, y + rh - 1);
  }
  // ice: a frozen stretch across the whole width of each hall, away from the landing
  for (const hl of band.ice ? list : []) {   // v391: a band of halls without ice (the Ember Vent's Bellows) lays none
    const len = (hl.across ? hl.x1 - hl.x0 : hl.y1 - hl.y0) + 1, run = Math.max(4, Math.round(len * band.ice * (0.6 + R() * 0.8)));
    const from = (hl.across ? hl.x0 : hl.y0) + Math.floor(R() * Math.max(1, len - run));
    for (let k = from; k < from + run; k++) for (let j = hl.across ? hl.y0 : hl.x0; j <= (hl.across ? hl.y1 : hl.x1); j++) {
      const [x, y] = hl.across ? [k, j] : [j, k];
      if (inside(x, y) && g[y][x] === TILE.caveFloor && !(x <= 5 && y <= 5)) g[y][x] = ICE.tile;
    }
  }
  const noLadder = [], reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (reach[y][x] < 0) { if (g[y][x] !== TILE.caveWall) g[y][x] = TILE.caveWall; continue; }   // nothing is ever cut off
    if (g[y][x] === ICE.tile && R() < band.stoppers) { g[y][x] = rockFor(R(), false); noLadder.push(`${x},${y}`); }
    else if (g[y][x] === TILE.caveFloor && !inLanding(x, y) && R() < band.rocks) g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets: [], shortcuts: [], noLadder };
}

// v370 (roadmap 120e): the Bone Crypts: a grid of chambers (band.chamber, inside a wall of one), joined by two-wide doorways
// along a random spanning tree and a few more for loops. Each chamber's outer ring stays open, so every doorway joins
// every other through it; pillar rows, bones and a cold brazier stand inside. Rocks on the open floor.
export function crypt(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const [cols, rows] = band.cells, [RW, RH] = band.chamber, CW = RW + 1, CH = RH + 1, room = (c, r) => ({ x0: 1 + c * CW, y0: 1 + r * CH, x1: c * CW + RW, y1: r * CH + RH });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const m = room(c, r); for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) g[y][x] = TILE.caveFloor; }
  g[0][SPAWN.x] = TILE.ladderUp;
  const door = (c, r, c2, r2) => {   // a two-wide gap in the wall between two neighbouring chambers
    const a = room(c, r), b = room(c2, r2);   // the wall is just past the nearer chamber's far edge
    if (c2 !== c) { const x = Math.min(a.x1, b.x1) + 1, y = a.y0 + 1 + Math.floor(R() * (RH - 3)); g[y][x] = TILE.caveFloor; g[y + 1][x] = TILE.caveFloor; }
    else { const y = Math.min(a.y1, b.y1) + 1, x = a.x0 + 1 + Math.floor(R() * (RW - 3)); g[y][x] = TILE.caveFloor; g[y][x + 1] = TILE.caveFloor; }
  };
  const seen = new Set(['0,0']), stack = [[0, 0]], N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {   // a random depth-first tree over the chambers
    const [c, r] = stack[stack.length - 1], next = N.map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(`${a},${b}`));
    if (!next.length) { stack.pop(); continue; }
    const [a, b] = next[Math.floor(R() * next.length)];
    door(c, r, a, b); seen.add(`${a},${b}`); stack.push([a, b]);
  }
  const [la, lb] = band.loops;
  for (let i = 0, n = la + Math.floor(R() * (lb - la + 1)); i < n; i++) {
    const c = Math.floor(R() * cols), r = Math.floor(R() * rows), [a, b] = N[Math.floor(R() * 4)];
    if (c + a >= 0 && r + b >= 0 && c + a < cols && r + b < rows) door(c, r, c + a, r + b);
  }
  // inside each chamber but the landing's: pillars, bones, a cold brazier (never on its outer ring)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!c && !r) continue;
    const m = room(c, r);
    if (R() < band.pillars) for (const x of [m.x0 + 2, m.x1 - 2]) for (const y of [m.y0 + 2, m.y0 + 3]) g[y][x] = TILE.caveWall;
    if (R() < band.braziers) g[m.y0 + 1][m.x0 + (RW >> 1)] = CRYPT.brazier;
    if (R() < band.bones) g[m.y1 - 1][m.x0 + (R() < 0.5 ? 1 : RW - 2)] = CRYPT.bones;
  }
  const reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++)
    if (g[y][x] === TILE.caveFloor && !inLanding(x, y) && reach[y][x] >= 0 && R() < band.rocks) g[y][x] = rockFor(R(), false);
  return { grid: g, pockets: [], shortcuts: [] };
}

// v371 (roadmap 120f): the Magma Rifts: open basalt with a few boulders, cut by two or three lava rivers, two wide,
// wandering across the floor (some across, some down). Each river keeps a solid causeway or two and has crumbling
// bridges (shortcuts that fall); then, counting crumbling bridges as gone, any ground still cut off from the landing
// gets a causeway dug to it, so nothing can ever be stranded.
export function rifts(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = R() < 0.05 ? TILE.caveWall : TILE.caveFloor;
  const [ra, rb] = band.rivers, n = ra + Math.floor(R() * (rb - ra + 1)), rivers = [];
  for (let i = 0; i < n; i++) {
    const across = i % 2 === 0, cells = [];
    let c = across ? 6 + Math.floor(R() * (h - 10)) : 8 + Math.floor(R() * (w - 14));
    for (let k = 1; k < (across ? w : h) - 1; k++) {
      if (R() < 0.3) c = Math.max(across ? 6 : 7, Math.min((across ? h : w) - 4, c + (R() < 0.5 ? -1 : 1)));
      for (const d of [0, 1]) { const [x, y] = across ? [k, c + d] : [c + d, k]; g[y][x] = LAVA.tile; cells.push([x, y, k]); }
    }
    rivers.push({ across, cells });
  }
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  const cross = (rv, k, t) => { for (const [x, y, kk] of rv.cells) if (kk === k || (t === TILE.caveFloor && kk === k + 1)) g[y][x] = t; };
  for (const rv of rivers) {
    const len = rv.across ? w - 2 : h - 2, [ca, cb] = band.causeways, [ka, kb] = band.crumbles;
    for (let i = 0, m = ca + Math.floor(R() * (cb - ca + 1)); i < m; i++) cross(rv, 2 + Math.floor(R() * (len - 4)), TILE.caveFloor);   // a causeway, two wide
    for (let i = 0, m = ka + Math.floor(R() * (kb - ka + 1)); i < m; i++) cross(rv, 2 + Math.floor(R() * (len - 4)), LAVA.crumble);
  }
  // nothing stranded: dig a causeway from each cut-off piece of ground to the nearest ground you can reach
  const solidOnly = new Set([LAVA.crumble]);
  for (let guard = 0; guard < 30; guard++) {
    const d = distances(g, SPAWN.x, SPAWN.y, solidOnly), cut = [], ok = [];
    g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor) (d[y][x] < 0 ? cut : ok).push([x, y]); }));
    if (!cut.length) break;
    const [ux, uy] = cut[0];
    let best = ok[0];
    for (const p of ok) if (Math.abs(p[0] - ux) + Math.abs(p[1] - uy) < Math.abs(best[0] - ux) + Math.abs(best[1] - uy)) best = p;
    for (let x = Math.min(ux, best[0]); x <= Math.max(ux, best[0]); x++) if (g[uy][x] !== TILE.ladderUp) g[uy][x] = TILE.caveFloor;
    for (let y = Math.min(uy, best[1]); y <= Math.max(uy, best[1]); y++) if (g[y][best[0]] !== TILE.ladderUp) g[y][best[0]] = TILE.caveFloor;
  }
  const reach = distances(g, SPAWN.x, SPAWN.y, solidOnly);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++)
    if (g[y][x] === TILE.caveFloor && !inLanding(x, y) && reach[y][x] >= 0 && R() < band.rocks) g[y][x] = rockFor(R(), false);
  return { grid: g, pockets: [], shortcuts: [] };
}

// v372 (roadmap 120g): the Crystal Hollows: round geode chambers (the landing's is one), joined by two-wide tunnels
// along a spanning tree; crystal pillars inside (only where one cuts nothing off); on most floors a small vault of
// gold rock sealed in solid rock behind a crystal seal, and the three singing crystals that open it, each in a
// different chamber (never cutting anything off either).
export function geodes(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2;
  const chambers = [{ x: 3, y: 3, r: 3 }], [ca, cb] = band.chambers, n = ca + Math.floor(R() * (cb - ca + 1)), [ra, rb] = band.radius;
  for (let tries = 0; chambers.length < n + 1 && tries < 500; tries++) {
    const r = ra + R() * (rb - ra), x = 3 + Math.floor(R() * (w - 6)), y = 3 + Math.floor(R() * (h - 6));
    if (chambers.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r + 2)) continue;
    chambers.push({ x, y, r });
  }
  for (const c of chambers) for (let y = Math.floor(c.y - c.r - 1); y <= c.y + c.r + 1; y++) for (let x = Math.floor(c.x - c.r * 1.3 - 1); x <= c.x + c.r * 1.3 + 1; x++)
    if (inside(x, y) && ((x - c.x) / 1.3) ** 2 + (y - c.y) ** 2 <= c.r * c.r + (R() - 0.5)) g[y][x] = TILE.caveFloor;
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  const joined = [0], left = chambers.map((_, i) => i).slice(1), dig = (x, y) => { if (inside(x, y) && g[y][x] === TILE.caveWall) g[y][x] = TILE.caveFloor; };
  while (left.length) {
    let best = null;
    for (const i of joined) for (const j of left) { const d = Math.hypot(chambers[i].x - chambers[j].x, chambers[i].y - chambers[j].y); if (!best || d < best[2]) best = [i, j, d]; }
    const [i, j] = best, a = chambers[i], b = chambers[j];
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) { dig(x, a.y); dig(x, a.y + 1); }
    for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) { dig(b.x, y); dig(b.x + 1, y); }
    joined.push(j); left.splice(left.indexOf(j), 1);
  }
  const stand = (x, y, t) => standOn(g, x, y, t);   // v380: the shared check (it cuts nothing off)
  const [pa, pb] = band.pillars;
  for (const c of chambers.slice(1)) for (let i = 0, m = pa + Math.floor(R() * (pb - pa + 1)); i < m; i++)
    stand(Math.round(c.x + (R() - 0.5) * c.r * 1.6), Math.round(c.y + (R() - 0.5) * c.r * 1.2), CRYSTAL.pillar);
  const pockets = [];
  if (R() < band.vault) {
    for (let tries = 0; tries < 80 && !pockets.length; tries++) {
      const pw = 3, ph = 2, px = 2 + Math.floor(R() * (w - pw - 4)), py = 2 + Math.floor(R() * (h - ph - 4));
      let solid = true;
      for (let y = py - 1; y <= py + ph && solid; y++) for (let x = px - 1; x <= px + pw && solid; x++) if (!inside(x, y) || g[y][x] !== TILE.caveWall) solid = false;
      if (!solid) continue;
      const doors = [];
      for (let x = px; x < px + pw; x++) { doors.push([x, py - 1, x, py - 2]); doors.push([x, py + ph, x, py + ph + 1]); }
      for (let y = py; y < py + ph; y++) { doors.push([px - 1, y, px - 2, y]); doors.push([px + pw, y, px + pw + 1, y]); }
      const reach = distances(g, SPAWN.x, SPAWN.y), ok = doors.filter(([, , bx, by]) => g[by]?.[bx] === TILE.caveFloor && reach[by][bx] >= 0);
      if (!ok.length) continue;
      const [sx, sy] = ok[Math.floor(R() * ok.length)];
      g[sy][sx] = CRYSTAL.seal;
      const cells = [];
      for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) { g[y][x] = TILE.caveFloor; cells.push([x, y]); }
      const [va, vb] = band.vaultRocks;
      for (let i = 0, m = Math.min(cells.length, va + Math.floor(R() * (vb - va + 1))); i < m; i++) { const [x, y] = cells.splice(Math.floor(R() * cells.length), 1)[0]; g[y][x] = TILE.goldRock; }
      pockets.push({ door: [sx, sy], x: px, y: py, w: pw, h: ph });
    }
    // the song: one crystal in each of three chambers (not the landing's)
    if (pockets.length) {
      const order = chambers.slice(1).sort(() => R() - 0.5);
      let placed = 0;
      for (const c of order) {
        if (placed === 3) break;
        for (let t = 0; t < 12; t++) if (stand(Math.round(c.x + (R() - 0.5) * c.r), Math.round(c.y + (R() - 0.5) * c.r * 0.8), CRYSTAL.song[placed])) { placed++; break; }
      }
      if (placed < 3) {   // not room for the song: the vault stays solid rock
        g.forEach((row, y) => row.forEach((t, x) => { if (CRYSTAL.song.includes(t)) row[x] = TILE.caveFloor; }));
        const p = pockets.pop(); g[p.door[1]][p.door[0]] = TILE.caveWall;
        for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) g[y][x] = TILE.caveWall;
      }
    }
  }
  const reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] === TILE.caveFloor && reach[y][x] < 0 && !pockets.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)) g[y][x] = TILE.caveWall;
    else if (g[y][x] === TILE.caveFloor && !inLanding(x, y) && reach[y][x] >= 0 && R() < band.rocks) g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets, shortcuts: [] };
}

// v373 (roadmap 120h): ice patches laid over any floor (the Deep's overlay): blobs grown from open floor tiles, never
// the landing. Ice can be walked, so nothing is cut off.
export function freeze(g, R, { patches: [pa, pb], size: [sa, sb] }, tile = ICE.tile) {   // v389: tile, what the patches are (ice, or the Abyss' sinking sand)
  const open = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && !inLanding(x, y)) open.push([x, y]); }));
  for (let i = 0, n = pa + Math.floor(R() * (pb - pa + 1)); i < n && open.length; i++) {
    const front = [open[Math.floor(R() * open.length)]];
    for (let k = 0, m = sa + Math.floor(R() * (sb - sa + 1)); k < m && front.length; k++) {
      const [x, y] = front.splice(Math.floor(R() * front.length), 1)[0];
      if (g[y][x] !== TILE.caveFloor || inLanding(x, y)) continue;
      g[y][x] = tile;
      for (const [dx, dy] of DIRS) if (g[y + dy]?.[x + dx] === TILE.caveFloor) front.push([x + dx, y + dy]);
    }
  }
  return g;
}

// v382 (roadmap 122a): the Sunken Cavern's Drifts (v393: and, with no sand, the Smoke Peak's Smoke Crown, its ridges the
// fissures round the fumaroles): one open sand field broken by ridges of rock (random walks that
// lean straight on), with patches of sinking sand grown over the open floor (data/sunken.js). A ridge that seals
// ground off is broken through toward the landing, so nothing is ever cut off. Rocks stand on floor and sand alike; a
// rock on sand leaves sand when it breaks (under).
export function dunes(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2, near = (x, y) => x <= 6 && y <= 5;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  const pick = ([a, b]) => a + Math.floor(R() * (b - a + 1));
  for (let i = 0, n = pick(band.ridges.count); i < n; i++) {
    let x = 3 + Math.floor(R() * (w - 6)), y = 3 + Math.floor(R() * (h - 6)), [dx, dy] = DIRS[Math.floor(R() * 4)];
    for (let k = 0, len = pick(band.ridges.length); k < len; k++) {
      if (inside(x, y) && !near(x, y)) {
        g[y][x] = TILE.caveWall;
        if (R() < 0.3 && inside(x + dy, y + dx) && !near(x + dy, y + dx)) g[y + dx][x + dy] = TILE.caveWall;   // a thicker stretch
      }
      if (R() < 0.3) [dx, dy] = R() < 0.5 ? [dy, dx] : [-dy, -dx];   // turns, but mostly runs on
      x += dx; y += dy;
    }
  }
  for (let guard = 0; guard < 40; guard++) {   // break through to any sealed ground, toward the landing
    const d = distances(g, SPAWN.x, SPAWN.y);
    let cut = null;
    for (let y = 1; y < h - 1 && !cut; y++) for (let x = 1; x < w - 1; x++) if (g[y][x] === TILE.caveFloor && d[y][x] < 0) { cut = [x, y]; break; }
    if (!cut) break;
    let [x, y] = cut;
    while (d[y][x] < 0) {
      if (x !== SPAWN.x && (R() < 0.5 || y === SPAWN.y)) x += Math.sign(SPAWN.x - x); else y += Math.sign(SPAWN.y - y);
      if (inside(x, y) && g[y][x] === TILE.caveWall) g[y][x] = TILE.caveFloor;
    }
  }
  const open = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && !near(x, y)) open.push([x, y]); }));
  let budget = Math.floor(open.length * band.sand.most);
  for (let i = 0, n = pick(band.sand.patches); i < n && budget > 0; i++) {   // the sinking sand, grown in patches
    const front = [open[Math.floor(R() * open.length)]];
    for (let k = 0, m = pick(band.sand.size); k < m && front.length && budget > 0; k++) {
      const [x, y] = front.splice(Math.floor(R() * front.length), 1)[0];
      if (g[y][x] !== TILE.caveFloor || near(x, y)) continue;
      g[y][x] = SAND; budget--;
      for (const [ex, ey] of DIRS) if (g[y + ey]?.[x + ex] === TILE.caveFloor) front.push([x + ex, y + ey]);
    }
  }
  const under = {};
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const t = g[y][x];
    if ((t !== TILE.caveFloor && t !== SAND) || inLanding(x, y) || R() > band.rocks) continue;
    if (t === SAND) under[`${x},${y}`] = SAND;
    g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets: [], shortcuts: [], under };
}

// v382: anything open that cannot be reached from the landing turns to wall (a door placed after the shape, a zone's
// way on, may close off a pocket behind it). Returns how many tiles it sealed.
export function sealCutOff(g) {
  const d = distances(g, SPAWN.x, SPAWN.y);
  let n = 0;
  g.forEach((row, y) => row.forEach((t, x) => { if (isOpen(t) && d[y][x] < 0) { row[x] = TILE.caveWall; n++; } }));
  return n;
}

// v386 (roadmap 122f): the Sunken Cavern's Buried Streets: two-wide lanes in a grid (a few tiles apart, each a little
// different), and between them the town's blocks: houses (walls, a doorway onto a lane, a wall knocked through now and
// then), open courtyards, rubble, and sealed tombs. A tomb keeps its walls whole and a slab on a lane (TOMB.seal); inside,
// an umbrite seam and a spot for its chest; its lever is set in a wall of another block, on a lane, at least `far`
// steps away. Tombs are pockets (the ladder never hides in one). Blocks by the landing stay open.
export function streets(R, band, rockFor) {
  const { w, h } = band.size, T2 = band.tombs, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2;
  const lanes = (size) => { const at = [1]; for (;;) { const next = at[at.length - 1] + 2 + 5 + Math.floor(R() * 2); if (next + 2 > size - 2) break; at.push(next); } return at; };
  const cols = lanes(w), rows = lanes(h);
  for (const x of cols) for (let y = 1; y < h - 1; y++) { g[y][x] = TILE.caveFloor; g[y][x + 1] = TILE.caveFloor; }
  for (const y of rows) for (let x = 1; x < w - 1; x++) { g[y][x] = TILE.caveFloor; g[y + 1][x] = TILE.caveFloor; }
  g[0][SPAWN.x] = TILE.ladderUp;
  const blocks = [];
  for (let i = 0; i < cols.length; i++) for (let j = 0; j < rows.length; j++) {
    const x0 = cols[i] + 2, y0 = rows[j] + 2, x1 = (cols[i + 1] ?? w - 1) - 1, y1 = (rows[j + 1] ?? h - 1) - 1;
    if (x1 >= x0 && y1 >= y0) blocks.push({ x0, y0, x1, y1 });
  }
  const open = (b) => { for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) g[y][x] = TILE.caveFloor; };
  const ring = (b) => { const out = []; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (x === b.x0 || x === b.x1 || y === b.y0 || y === b.y1) out.push([x, y]); return out; };
  const within = (bl, x, y) => x >= bl.x0 && x <= bl.x1 && y >= bl.y0 && y <= bl.y1;
  const onLane = (x, y, bl) => DIRS.some(([a, b]) => inside(x + a, y + b) && !within(bl, x + a, y + b) && g[y + b][x + a] === TILE.caveFloor);   // a lane just outside the block
  const sides = (b) => ring(b).filter(([x, y]) => !((x === b.x0 || x === b.x1) && (y === b.y0 || y === b.y1)));   // no corners
  const big = (b) => b.x1 - b.x0 >= 4 && b.y1 - b.y0 >= 3;
  const tombs = [], pockets = [], [ta, tb] = T2.count, want = ta + Math.floor(R() * (tb - ta + 1));
  const order = blocks.map((b) => [b, R()]).sort((A, B) => A[1] - B[1]).map(([b]) => b);
  for (const b of order) {
    if (b.x0 <= 5 && b.y0 <= 5) { open(b); b.kind = 'yard'; continue; }   // by the landing: open
    if (big(b) && tombs.length < want) {
      open(b); for (const [x, y] of ring(b)) g[y][x] = TILE.caveWall;
      const doors = sides(b).filter(([x, y]) => onLane(x, y, b));
      if (!doors.length) { b.kind = 'rubble'; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) g[y][x] = TILE.caveWall; continue; }
      const [sx, sy] = doors[Math.floor(R() * doors.length)];
      g[sy][sx] = TOMB.seal;
      const cells = []; for (let y = b.y0 + 1; y < b.y1; y++) for (let x = b.x0 + 1; x < b.x1; x++) cells.push([x, y]);
      const chest = cells.sort((A, B) => Math.hypot(B[0] - sx, B[1] - sy) - Math.hypot(A[0] - sx, A[1] - sy))[0];
      for (const [x, y] of cells) if ((x !== chest[0] || y !== chest[1]) && Math.hypot(x - sx, y - sy) > 1.5 && R() < T2.seam) g[y][x] = T2.ore;
      pockets.push({ x: b.x0 + 1, y: b.y0 + 1, w: b.x1 - b.x0 - 1, h: b.y1 - b.y0 - 1 });
      tombs.push({ seal: { x: sx, y: sy }, chest: { x: chest[0], y: chest[1] }, block: b, cells });
      b.kind = 'tomb';
      continue;
    }
    const roll = R();
    if (big(b) && roll < 0.65) {   // a house: walls, a doorway onto a lane, now and then a wall knocked through
      open(b); for (const [x, y] of ring(b)) g[y][x] = TILE.caveWall;
      const doors = sides(b).filter(([x, y]) => onLane(x, y, b));
      for (let k = 0, n = 1 + (R() < 0.35 ? 1 : 0); k < n && doors.length; k++) { const [x, y] = doors.splice(Math.floor(R() * doors.length), 1)[0]; g[y][x] = TILE.caveFloor; }
      b.kind = 'house';
    } else if (roll < 0.85) { open(b); b.kind = 'yard'; }
    else b.kind = 'rubble';
  }
  // each tomb's lever: in a wall of another block, facing a lane, far from its own slab
  for (const t of tombs) {
    const spots = [];
    for (const b of blocks) {
      if (b === t.block || b.kind === 'yard' || b.kind === 'tomb') continue;
      for (const [x, y] of sides(b)) if (g[y][x] === TILE.caveWall && onLane(x, y, b) && Math.abs(x - t.seal.x) + Math.abs(y - t.seal.y) >= T2.far && !(x <= 4 && y <= 4)) spots.push([x, y]);
    }
    if (!spots.length) { g[t.seal.y][t.seal.x] = TOMB.open; t.lever = null; continue; }   // nowhere for a lever: the tomb stands open
    const [lx, ly] = spots[Math.floor(R() * spots.length)];
    g[ly][lx] = TOMB.lever; t.lever = { x: lx, y: ly };
  }
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) g[y][x] = TILE.caveFloor;
  // rocks on the lanes, in the houses and the yards (never inside a tomb: its seam is its own)
  const inTomb = (x, y) => tombs.some((t) => x > t.block.x0 && x < t.block.x1 && y > t.block.y0 && y < t.block.y1);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveFloor || inLanding(x, y) || inTomb(x, y) || R() > band.rocks) continue;
    g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets, shortcuts: [], features: { tombs: tombs.map(({ seal, chest, lever, cells }) => ({ seal, chest, lever, cells })) } };
}

// v387 (roadmap 122g): the Sunken Cavern's Umbrite Veins: wide chambers (ellipses, a little ragged) joined by narrow
// seams, one tile wide, that wind from chamber to chamber along a spanning tree (nearest first), so every chamber joins
// the landing. Rocks in the chambers and, more thinly, in the seams.
export function veins(R, band, rockFor) {
  const { w, h } = band.size, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  const inside = (x, y) => x >= 1 && y >= 1 && x <= w - 2 && y <= h - 2;
  const dig = (x, y) => { if (inside(x, y)) g[y][x] = TILE.caveFloor; };
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) dig(x, y);
  g[0][SPAWN.x] = TILE.ladderUp;
  const [ca, cb] = band.chambers.count, [ra, rb] = band.chambers.radius, n = ca + Math.floor(R() * (cb - ca + 1)), centres = [[3, 3]];
  for (let tries = 0; centres.length <= n && tries < 500; tries++) {
    const rad = ra + R() * (rb - ra), cx = 3 + Math.floor(R() * (w - 6)), cy = 3 + Math.floor(R() * (h - 6));
    if (centres.some(([x, y]) => Math.hypot(x - cx, y - cy) < rad + 4)) continue;   // apart: rock between
    for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad * 1.4 - 1); x <= cx + rad * 1.4 + 1; x++) {
      if (Math.hypot((x - cx) / 1.4, y - cy) <= rad + (R() - 0.5) * 0.9) dig(x, y);
    }
    centres.push([cx, cy]);
  }
  // seams: from each chamber to its nearest joined one, a winding one-wide way (leaning toward the target, wandering a little)
  const joined = [0], left = centres.map((_, i) => i).slice(1);
  while (left.length) {
    let best = null;
    for (const i of joined) for (const j of left) { const d = Math.hypot(centres[i][0] - centres[j][0], centres[i][1] - centres[j][1]); if (!best || d < best[2]) best = [i, j, d]; }
    const [i, j] = best;
    let [x, y] = centres[j];
    const [tx, ty] = centres[i];
    for (let guard = 0; guard < 400 && (x !== tx || y !== ty); guard++) {
      const sx = Math.sign(tx - x), sy = Math.sign(ty - y), wander = R() < 0.25;
      if (wander) { if (R() < 0.5) y += R() < 0.5 ? 1 : -1; else x += R() < 0.5 ? 1 : -1; }
      else if (sx && (!sy || R() < Math.abs(tx - x) / (Math.abs(tx - x) + Math.abs(ty - y)))) x += sx; else y += sy;
      x = Math.max(1, Math.min(w - 2, x)); y = Math.max(1, Math.min(h - 2, y));
      dig(x, y);
    }
    joined.push(j); left.splice(left.indexOf(j), 1);
  }
  sealCutOff(g);   // a ragged chamber edge cut off from the rest
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveFloor || inLanding(x, y)) continue;
    const seam = DIRS.filter(([a, b]) => g[y + b]?.[x + a] === TILE.caveFloor).length <= 2;   // a seam tile: open on two sides at most
    if (R() < band.rocks * (seam ? 0.4 : 1)) g[y][x] = R() < (band.vein?.share || 0) ? band.vein.ore : rockFor(R(), false);   // a vein: umbrite
  }
  return { grid: g, pockets: [], shortcuts: [] };
}

// v390 (roadmap 123a): the Ember Vent's Slag Galleries: one wide floor cut by lava lakes (blobs grown over the open
// floor, never on the landing). Ground the lakes cut off becomes either an island out in the lava (the biggest few: ore
// on them, the ladder never there; reached by quenching the lava, systems/quench.js) or is joined back by a winding way
// on dry ground broken through the lava toward the landing, so the floor always has a walk round.
export function slag(R, band, rockFor) {
  const { w, h } = band.size, L = band.lakes, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  const near = (x, y) => x <= 6 && y <= 5, pick = ([a, b]) => a + Math.floor(R() * (b - a + 1));
  const open = []; g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && !near(x, y)) open.push([x, y]); }));
  let budget = Math.floor(open.length * L.most);
  for (let i = 0, n = pick(L.count); i < n && budget > 0; i++) {   // the lakes
    const front = [open[Math.floor(R() * open.length)]];
    for (let k = 0, m = pick(L.size); k < m && front.length && budget > 0; k++) {
      const [x, y] = front.splice(Math.floor(R() * front.length), 1)[0];
      if (g[y][x] !== TILE.caveFloor || near(x, y)) continue;
      g[y][x] = LAVA.tile; budget--;
      for (const [a, b] of DIRS) if (g[y + b]?.[x + a] === TILE.caveFloor) front.push([x + a, y + b]);
    }
  }
  // the ground the lava cut off: the biggest few pieces are islands; the rest are joined back on dry ground
  const regions = [], seen = g.map((row) => row.map(() => false));
  g.forEach((row, y) => row.forEach((t, x) => {
    if (t !== TILE.caveFloor || seen[y][x]) return;
    const cells = [[x, y]]; seen[y][x] = true;
    for (let i = 0; i < cells.length; i++) for (const [a, b] of DIRS) { const nx = cells[i][0] + a, ny = cells[i][1] + b; if (g[ny]?.[nx] === TILE.caveFloor && !seen[ny][nx]) { seen[ny][nx] = true; cells.push([nx, ny]); } }
    regions.push(cells);
  }));
  const main = regions.find((c) => c.some(([x, y]) => x === SPAWN.x && y === SPAWN.y));
  const others = regions.filter((c) => c !== main).sort((A, B) => B.length - A.length);
  const islands = others.filter((c) => c.length >= 6).slice(0, L.islands), noLadder = [];
  for (const c of others) {
    if (islands.includes(c)) continue;
    let [x, y] = c[0];   // break through to the main ground, toward the landing
    const reach = distances(g, SPAWN.x, SPAWN.y);
    for (let guard = 0; guard < 200 && !(reach[y]?.[x] >= 0 && g[y][x] === TILE.caveFloor); guard++) {
      if (x !== SPAWN.x && (R() < 0.5 || y === SPAWN.y)) x += Math.sign(SPAWN.x - x); else y += Math.sign(SPAWN.y - y);
      if (g[y][x] === LAVA.tile) g[y][x] = TILE.caveFloor;
    }
  }
  for (const c of islands) for (const [x, y] of c) { noLadder.push(`${x},${y}`); if (R() < 0.45) g[y][x] = rockFor(R(), true); }   // ore out on the islands
  const reach = distances(g, SPAWN.x, SPAWN.y);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (g[y][x] !== TILE.caveFloor || inLanding(x, y) || reach[y][x] < 0 || R() > band.rocks) continue;
    g[y][x] = rockFor(R(), false);
  }
  return { grid: g, pockets: [], shortcuts: [], noLadder };
}

// v392 (roadmap 123c): the Smoke Peak's Ash Slopes: terraces stepping down the mountain, the landing's on top. Each
// terrace ends in a ledge (LEDGE: open, a drop back a floor) broken by ramps, two tiles wide, that switch from side to
// side down the slope; outcrops of rock stand on the terraces. Ledges stop routes (data/mineTiles.js), so every
// terrace joins the landing by its ramps.
export function slopes(R, band, rockFor) {
  const { w, h } = band.size, Tr = band.terraces, g = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall));
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = TILE.caveFloor;
  g[0][SPAWN.x] = TILE.ladderUp;
  const pick = ([a, b]) => a + Math.floor(R() * (b - a + 1));
  let y = 5, side = R() < 0.5 ? 0 : 1;   // the first ledge under the landing's terrace (rows 1 to 4)
  const clear = new Set();   // the ramps and the tiles just above and below them: never a rock
  while (y < h - 3) {
    for (let x = 1; x < w - 1; x++) g[y][x] = LEDGE;
    for (let k = 0, n = pick(Tr.ramps); k < n; k++, side = 1 - side) {   // ramps, switching sides
      const half = Math.floor((w - 2) / 2), x0 = 1 + side * half + Math.floor(R() * (half - 2));
      g[y][x0] = TILE.caveFloor; g[y][x0 + 1] = TILE.caveFloor;
      for (const a of [x0, x0 + 1]) for (const b of [y - 1, y, y + 1]) clear.add(`${a},${b}`);
    }
    y += 1 + pick(Tr.height);
  }
  for (let i = 0, n = 4 + Math.floor(R() * 4); i < n; i++) {   // outcrops on the terraces
    const x = 3 + Math.floor(R() * (w - 6)), yy = 2 + Math.floor(R() * (h - 4));
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) if (g[yy + b]?.[x + a] === TILE.caveFloor && !inLanding(x + a, yy + b) && g[yy + b + 1]?.[x + a] !== LEDGE && g[yy + b - 1]?.[x + a] !== LEDGE) g[yy + b][x + a] = TILE.caveWall;
  }
  sealCutOff(g);   // an outcrop that closed off a corner
  for (let yy = 1; yy < h - 1; yy++) for (let x = 1; x < w - 1; x++) {
    if (g[yy][x] !== TILE.caveFloor || inLanding(x, yy) || R() > band.rocks) continue;
    if (clear.has(`${x},${yy}`)) continue;   // a ramp, and its mouths, stay clear
    g[yy][x] = rockFor(R(), false);
  }
  return { grid: g, pockets: [], shortcuts: [] };
}

export const SHAPES = { tunnels, islands, halls, crypt, rifts, geodes, dunes, streets, veins, slag, slopes };
