// Roadmap 203: the Briarwild, the deep wood west of the Tangle, a zone of its own (systems/briarwild.js).
// Nuno (December 2026): "Western forest is too simple, I want areas for the player to explore, and to be challenging,
// like a zone of its own; players get the chest very easy, and there is no sense of exploration."
//   The chest that held the thicket piece of the crypt key now lies at the heart, behind a wall of briar no blade cuts.
//   Three roots feed the briar, one in each of three places, in any order; each root cut withers one row of it:
//     the Combs (north): three nests that send out wasps until you smash them; the root bleeds only once they are gone
//     the Fen (south): tussocks over black water that sink a moment after you step on them, with false ways
//     the Turnabout (west): a clearing that sends you round in circles unless you leave it by the right sides in the
//       right order; a stone lost in the north-west wood has the rhyme. The root's hollow is past it, and guarded.
//   Then the heart: the Thornback, a guardian, and the chest. Winding woods between, and three hidden caches.
//   What you solve is saved (G.S.dusk.briar); a fight or a crossing under way starts over when you leave.
// Stardew by role: the Skull Key chain (a dungeon that opens the next), its Secret Woods and mine treasure floors.
// Sketch (72 x 56):
//        [rhyme stone]        [ the Combs ]
//     [Turnabout]      [=heart=]briar        [camp]== the Tangle
//     [root's hollow]      [   the Fen   ]
import { DUSK_SIZE, DUSK_EXITS, CHEST, DEADTREE, WEED, woods, trail, weeds, clearRound } from './duskmarch.js';
import { TILE } from './tiles.js';

// Tiles. Solid but the tussock: the briar (never cut), a root and its stump, a wasp nest, the fire ring, the rhyme stone.
export const BRIAR = TILE.briar, ROOT = TILE.root, ROOT_CUT = TILE.rootCut, NEST = TILE.nest, TUSSOCK = TILE.tussock, FIRE = TILE.campAshes, FIRE_LIT = TILE.campAshesLit, RHYME = TILE.rhymeStone;

export const BRIARWILD = {
  map: 'briarwild', land: { x: 70, y: 28 },
  // places: [x0, y0, x1, y1] inclusive, the ground inside each.
  camp: [59, 24, 69, 31], fire: { x: 64, y: 26 },
  combs: { rect: [38, 3, 55, 12], nests: [[41, 6], [52, 5], [47, 11]], hits: 3, every: 6, near: 9, cap: 8, root: [46, 3] },
  // way: the tussocks, two wide, as runs [x0, y0, x1, y1] from the bank; rest: firm ground at the bends; false: ways
  // that end in the water. sink: seconds a tussock holds; rise: seconds until it is back.
  fen: { rect: [32, 41, 58, 53], water: [32, 43, 58, 53], bank: [32, 41, 58, 42], back: { x: 52, y: 42 }, island: [35, 49, 39, 52], root: [36, 50],
    way: [[55, 43, 55, 47], [49, 46, 55, 46], [49, 43, 49, 51], [43, 50, 49, 50], [40, 50, 43, 50]],
    rest: [[55, 46], [49, 50]], false: [[43, 44, 49, 44], [43, 44, 43, 47], [50, 50, 55, 50]], sink: 0.55, rise: 3.5, dmg: 10 },
  // The Turnabout: the clearing, where you come out when it turns you round, and where its last way brings you. order:
  // the sides to leave by. gaps: per side, the tile rows that count as leaving, and where you come back in.
  turn: { rect: [10, 24, 18, 32], outside: { x: 23, y: 28 }, order: ['north', 'west', 'south', 'east'],
    gaps: { north: [14, 22, 15, 22], south: [14, 34, 15, 34], west: [8, 28, 8, 29], east: [20, 28, 20, 29] },
    enter: { north: [14, 31, 'up'], south: [14, 25, 'down'], west: [17, 28, 'left'], east: [11, 28, 'right'] },
    wrong: 2, hollow: [4, 40, 13, 47], land: { x: 11, y: 46 }, root: [6, 42], gate: [[14, 43], [14, 44]], out: { x: 16, y: 43 },
    guard: [['stump', 8, 43], ['stump', 6, 45], ['bristle', 9, 41], ['stump', 11, 42]] },
  rhyme: { rect: [3, 3, 9, 7], at: [6, 4],
    text: 'Cut into the stone, under the moss: "To pass the wood that turns you round: begin where the moss grows, and the cold comes from. Follow the sun to its bed. Then stand where it stands at noon. Go last to meet the morning."' },
  // The heart: three rows of briar in its east side, the outermost first, one for each root. in: past here the
  // Thornback wakes and the briar shuts behind you.
  // 319: `shut` is the hedge round it, which the maze outside is grown against; the clearing takes up all of it but the
  // last row, and its stones stand at its edges, so the Thornback has the middle to rush in (tests/boss-scenes.test.mjs).
  heart: { rect: [27, 20, 42, 35], shut: [26, 19, 44, 36], gate: [45, 44, 43].map((x) => [[x, 27], [x, 28]]), in: 41, stones: [[30, 22], [39, 22], [30, 33], [39, 33]],
    // its edge: corners grown over, and dead trees the briar has choked
    corners: [[27, 20], [28, 20], [29, 20], [27, 21], [27, 22], [42, 20], [41, 20], [40, 20], [42, 21], [42, 22], [27, 35], [28, 35], [29, 35], [27, 34], [27, 33], [42, 35], [41, 35], [40, 35], [42, 34], [42, 33]],
    dead: [[28, 21], [36, 20], [41, 21], [27, 25], [27, 30], [42, 25], [42, 30], [28, 34], [33, 35], [37, 35], [41, 34]],
    boss: { kind: 'thornback', x: 34, y: 28 }, chest: { x: 28, y: 27 } },
  caches: [],   // [x, y] of each, one dead end in each of three far parts of the wood (set by briarwildGrid)
  // Creatures in the woods between, back each time you walk in; tougher than Gloamwood's (the Hollow's dangerous
  // floors make theirs 1.5x).
  wild: { kinds: [['bristle', 3], ['wasp', 2], ['stump', 3]], n: [11, 14], away: 9 },
  tough: { hp: 1.5, dmg: 1.25 },
  rootHits: 4,
  // Stardew by role: treasure chests on early mine floors, the last a little more.
  loot: { chest: { hardwood: 10, iron: 5, geode: 3 }, cache: [{ copper: 8, geode: 1 }, { coal: 6, hardwood: 4 }, { iron: 5, geode: 1 }] },
};
export const ROOTS = {
  combs: { name: 'the Combs', at: BRIARWILD.combs.root },
  fen: { name: 'the Fen', at: BRIARWILD.fen.root },
  turn: { name: 'the Turnabout', at: BRIARWILD.turn.root },
};
export const ROOT_KEYS = Object.keys(ROOTS);
export const freshBriar = () => ({ fire: false, roots: [], boss: false, chest: false, caches: [] });
// A saved copy made safe: junk dropped, missing steps as a fresh farm's.
export function cleanBriar(b) {
  const list = (v, ok) => [...new Set((Array.isArray(v) ? v : []).filter(ok))], o = b && typeof b === 'object' ? b : {};
  return { fire: !!o.fire, roots: list(o.roots, (r) => ROOT_KEYS.includes(r)), boss: !!o.boss, chest: !!o.chest, caches: list(o.caches, (i) => Number.isInteger(i) && i >= 0 && i < 3) };
}
export const within = ([x0, y0, x1, y1], x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
export const gapAt = (x, y) => Object.keys(BRIARWILD.turn.gaps).find((k) => within(BRIARWILD.turn.gaps[k], x, y)) || null;

const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Tiles walked to from the starts, with the steps to each; pass(tile, x, y) says what may be crossed.
// 307: dist is the steps to the tile y * w + x, -1 where none lead: the game works this wood out as it starts, and a map
// of "x,y" strings took half of that.
function flood(m, starts, pass) {
  const w = m[0].length, dist = new Int32Array(w * m.length).fill(-1), todo = [...starts];
  for (const [x, y] of starts) dist[y * w + x] = 0;
  for (let i = 0; i < todo.length; i++) {
    const [x, y] = todo[i], d = dist[y * w + x];
    for (const [a, b] of NEAR) {
      const X = x + a, Y = y + b, t = m[Y]?.[X];
      if (t === undefined || dist[Y * w + X] >= 0 || !pass(t, X, Y)) continue;
      dist[Y * w + X] = d + 1; todo.push([X, Y]);
    }
  }
  return { dist, todo };
}

export function briarwildGrid() {
  const B = BRIARWILD, { w, h } = DUSK_SIZE.briarwild, { m, R } = woods(w, h, { seed: 2030, cell: 2, braid: 0.22, rough: 0.07 });
  const fill = ([x0, y0, x1, y1], t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y][x] = t; };
  const grow = ([x0, y0, x1, y1], n) => [Math.max(0, x0 - n), Math.max(0, y0 - n), Math.min(w - 1, x1 + n), Math.min(h - 1, y1 + n)];
  const shut = [B.heart.shut, grow(B.turn.rect, 3), grow(B.turn.hollow, 1), [31, 43, 59, 54], [35, 40, 59, 42], [38, 1, 58, 14], [36, 1, 37, 5], [36, 10, 37, 14]];   // walls of trees and water nothing may be carved through
  const kept = (x, y) => shut.some((r) => within(r, x, y));

  for (const r of shut) fill(r, TILE.tree);
  // (the Combs open only to the west and the Fen's bank only at its west end, so both are a walk round)
  fill(B.camp, TILE.grass); fill(B.combs.rect, TILE.grass); fill(B.rhyme.rect, TILE.grass);
  // the heart: trampled ground, four standing stones to bait a charge into, the briar in its east side
  fill(B.heart.rect, TILE.path);
  for (const [x, y] of B.heart.stones) m[y][x] = TILE.rock;
  for (const [x, y] of B.heart.corners) m[y][x] = TILE.tree;
  for (const [x, y] of B.heart.dead) m[y][x] = DEADTREE;
  m[B.heart.chest.y][B.heart.chest.x] = CHEST;
  for (const row of B.heart.gate) for (const [x, y] of row) m[y][x] = BRIAR;
  fill([45, 26, 48, 26], TILE.grass); fill([46, 27, 48, 29], TILE.grass);
  // the Fen: black water, a bank along its north, tussocks out to the island
  fill(B.fen.water, TILE.water); fill(B.fen.bank, TILE.path);
  const run = ([x0, y0, x1, y1]) => fill([x0, y0, x1 + 1, y1 + 1], TUSSOCK);
  B.fen.false.forEach(run); B.fen.way.forEach(run);
  for (const [x, y] of B.fen.rest) fill([x, y, x + 1, y + 1], TILE.path);
  fill(B.fen.island, TILE.path);
  // the Turnabout: a round clearing the same from every side, a gap in each, and its root's hollow
  fill(B.turn.rect, TILE.path);
  const [tx0, ty0, tx1, ty1] = B.turn.rect;
  for (const [x, y] of [[tx0, ty0], [tx1, ty0], [tx0, ty1], [tx1, ty1]]) m[y][x] = TILE.tree;
  for (const [x, y] of [[tx0 + 2, ty0 + 2], [tx1 - 2, ty0 + 2], [tx0 + 2, ty1 - 2], [tx1 - 2, ty1 - 2]]) m[y][x] = TILE.rock;
  fill([14, 22, 15, 23], TILE.path); fill([14, 33, 15, 34], TILE.path); fill([8, 28, 9, 29], TILE.path); fill([19, 28, 21, 29], TILE.path); fill([22, 27, 24, 30], TILE.grass);
  fill(B.turn.hollow, TILE.path);
  for (const [x, y] of [[4, 40], [13, 40], [4, 47], [13, 47], [5, 40], [12, 47]]) m[y][x] = TILE.tree;
  for (const [x, y] of B.turn.gate) m[y][x] = BRIAR;
  fill([15, 42, 17, 45], TILE.grass);
  for (const e of DUSK_EXITS.briarwild) trail(m, e.at);

  // Every way joined: a pocket of the maze cut off by the places above gets a way through the trees; a scrap goes back
  // to trees.
  const walk = (t) => t === TILE.grass || t === TILE.path;
  const closed = (x, y) => within(B.heart.rect, x, y) || within(B.turn.hollow, x, y) || within(B.fen.water, x, y) || within(grow(B.turn.rect, 2), x, y);
  for (let guard = 0; guard < 200; guard++) {
    const { dist } = flood(m, [[B.land.x, B.land.y]], walk);
    let lost = null;
    for (let y = 1; y < h - 1 && !lost; y++) for (let x = 1; x < w - 1; x++) if (walk(m[y][x]) && dist[y * w + x] < 0 && !closed(x, y)) { lost = [x, y]; break; }
    if (!lost) break;
    const own = flood(m, [lost], walk);
    if (own.todo.length < 6) { for (const [x, y] of own.todo) m[y][x] = TILE.tree; continue; }
    const from = new Map(own.todo.map((p) => [p.join(), null])), todo = [...own.todo];
    for (let i = 0; i < todo.length; i++) {
      const [x, y] = todo[i];
      if (dist[y * w + x] >= 0) { for (let p = todo[i]; p; p = from.get(p.join())) if (m[p[1]][p[0]] === TILE.tree) m[p[1]][p[0]] = TILE.grass; break; }
      for (const [a, b] of NEAR) {
        const n = [x + a, y + b];
        if (n[0] < 1 || n[1] < 1 || n[0] > w - 2 || n[1] > h - 2 || from.has(n.join()) || kept(...n) || !(m[n[1]][n[0]] === TILE.tree || walk(m[n[1]][n[0]]))) continue;
        from.set(n.join(), [x, y]); todo.push(n);
      }
    }
  }

  // The caches: dead-end corners of the maze (ground with trees on three sides), one in each of three far
  // parts of the wood, the farthest from the camp there.
  const { dist, todo: reached } = flood(m, [[B.land.x, B.land.y]], walk), open = (x, y) => walk(m[y][x]);
  const nooks = reached.map(([x, y]) => [x, y, dist[y * w + x]])
    .filter(([x, y]) => m[y][x] === TILE.grass && !closed(x, y) && ![B.camp, B.combs.rect, B.rhyme.rect].some((r) => within(grow(r, 1), x, y))
      && NEAR.filter(([a, b]) => open(x + a, y + b)).length === 2 && blind(m, x, y, open)).sort((a, b) => b[2] - a[2]);
  B.caches.length = 0;
  for (const part of [[1, 1, 26, 20], [1, 36, 30, 54], [48, 33, 70, 54]]) B.caches.push(nooks.find(([x, y]) => within(part, x, y)).slice(0, 2));   // the north-west, the south-west, the south-east

  weeds(m, R, 0.22, (x, y) => within(B.camp, x, y) || within(grow(B.rhyme.rect, -1), x, y) || within([20, 26, 25, 31], x, y));
  clearRound(m, DUSK_EXITS.briarwild);
  for (const [x, y] of B.caches) m[y][x] = CHEST;
  for (const [x, y] of B.combs.nests) m[y][x] = NEST;
  for (const k of ROOT_KEYS) { const [x, y] = ROOTS[k].at; m[y][x] = ROOT; }
  m[B.fire.y][B.fire.x] = FIRE; m[B.rhyme.at[1]][B.rhyme.at[0]] = RHYME;
  return m;
}
// The corner of a two-wide dead end: its cell opens on one side only, and a chest on it leaves the rest joined.
function blind(m, x, y, open) {
  const i = Math.floor((x - 1) / 3), j = Math.floor((y - 1) / 3), X = 1 + i * 3, Y = 1 + j * 3;
  if (x > X + 1 || y > Y + 1) return false;
  const sides = [[X - 1, Y, 0, 1], [X + 2, Y, 0, 1], [X, Y - 1, 1, 0], [X, Y + 2, 1, 0]];
  return sides.filter(([a, b, u, v]) => open(a, b) || open(a + u, b + v)).length === 1 && ![[X, Y], [X + 1, Y], [X, Y + 1], [X + 1, Y + 1]].some(([a, b]) => !open(a, b));
}
