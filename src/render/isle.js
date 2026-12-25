// 268: the island's own art (data/isle.js), on isle.png. What lies on the ground as tiles (render/tiles.js PROP_ART), what
// stands in the sea (render/shore.js SHORE_ART), and what stands taller than its tile, drawn sorted with everyone
// (systems/isle.js): the court's walls, the stone birds, the great fig, the camp.
import { T } from '../core/constants.js';
import { Brush } from './brush.js';
import { r, rng } from './pixel.js';
import { TILE } from '../data/tiles.js';
import { ISLE_SHEET } from '../data/sprites.js';
import { ready, sheet } from './sheets.js';

const S = ['#3f3d38', '#66625a', '#8c877a', '#b3ad9c', '#d2ccba'], MOSS = ['#2f5a30', '#4d8040', '#7aa850'], WOOD = ['#4a3020', '#7a5434', '#a47a4c', '#c8a070'], THATCH = ['#7a5e2c', '#a88440', '#cfae60', '#e8d08c'];
const FOAM = 'rgba(232,246,250,.8)';
// Every picture by name: its size and how code draws it. The game shows isle.png (data/sprites.js ISLE_SHEET), which is
// the one to paint; this art is what it was made from (tools/sprites/isle.mjs) and what shows until it has loaded.
export const ISLE_FRAMES = {};
const art = (name, w, h, draw, line = true) => { ISLE_FRAMES[name] = { w, h, brush() { const b = new Brush(w, h); draw(b); return line ? b.outline() : b; } }; };
const stamps = new Map();
// Draws a picture (or `rows` [from, tall] of it) with its top left at (X, Y).
function put(c, name, X, Y, [from, tall] = [0, ISLE_FRAMES[name].h]) {
  const f = ISLE_FRAMES[name], A = ISLE_SHEET;
  if (ready(A.sheet)) { const [sx, sy] = A.frames[name]; c.drawImage(sheet(A.sheet).img, sx, sy + from, f.w, tall, X, Y + from, f.w, tall); return; }
  let cv = stamps.get(name);
  if (!cv) { cv = Object.assign(document.createElement('canvas'), { width: f.w, height: f.h }); f.brush().paint(cv.getContext('2d'), 0, 0); stamps.set(name, cv); }
  c.drawImage(cv, 0, from, f.w, tall, X, Y + from, f.w, tall);
}

// ---- in the sea ----
art('perch', 16, 20, (b) => b.r(2, 17, 12, 3, 'rgba(8,28,58,.35)').r(6, 1, 4, 17, WOOD[0]).r(6, 1, 3, 17, WOOD[1]).r(6, 1, 1, 17, WOOD[2])
  .r(1, 2, 14, 3, WOOD[0]).r(1, 1, 14, 2, WOOD[2]).r(1, 1, 14, 1, WOOD[3]).r(6, 8, 4, 2, '#e0d0a8').r(11, 4, 3, 3, '#b8863a').r(11, 4, 3, 1, '#e8c060')   // a rope, a little brass bell
  .r(4, 17, 8, 1, FOAM).r(5, 15, 6, 1, '#4d8040'), false);
art('stone', 16, 14, (b) => b.r(1, 5, 14, 8, 'rgba(8,28,58,.35)').r(2, 3, 12, 9, S[1]).r(1, 5, 14, 5, S[1]).r(3, 3, 10, 6, S[2]).r(2, 4, 12, 4, S[2]).r(4, 3, 7, 2, S[3])
  .r(2, 10, 12, 2, MOSS[0]).r(4, 9, 4, 1, MOSS[1]).r(10, 6, 2, 1, '#e8ded0').r(1, 12, 14, 1, FOAM), false);
// Under the tide: a paler shape in the water, a swirl over it.
art('stonewet', 16, 14, (b) => b.r(3, 5, 10, 6, 'rgba(24,60,84,.35)').r(4, 4, 8, 5, 'rgba(150,170,160,.28)').r(5, 3, 5, 1, 'rgba(232,246,250,.45)'), false);
const perch = (g, x, y) => put(g, 'perch', x * T, y * T - 5);
const step = (wet) => (g, x, y) => { const R = rng(x * 71 + y * 13), dx = (R() * 3 | 0) - 1; put(g, wet ? 'stonewet' : 'stone', x * T + dx, y * T + (R() * 2 | 0)); };
export const ISLE_SHORE = { [TILE.parrotPerch]: perch, [TILE.tideStone]: step(false), [TILE.tideStoneWet]: step(true) };

// ---- on the ground ----
const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), rng(x * 193 + y * 401 + 9), x, y, p);
const SHADE = 'rgba(0,0,0,.28)';
const gateOpen = at((d) => { d(0, 13, 16, 1, SHADE); for (const x of [0, 13]) { d(x, 1, 3, 13, S[1]); d(x, 1, 3, 1, S[3]); } });
export const ISLE_ART = {
  [TILE.pilotWall]: at((d) => { d(0, 13, 16, 3, SHADE); d(0, 2, 16, 12, S[1]); }),
  [TILE.pilotGate]: at((d) => { d(0, 13, 16, 3, SHADE); d(0, 0, 16, 14, S[0]); }),
  [TILE.pilotGateOpen]: gateOpen,
  [TILE.pilotCache]: at((d) => { d(1, 13, 14, 2, SHADE); d(1, 7, 14, 7, S[1]); d(1, 7, 14, 1, S[3]); d(1, 13, 14, 1, S[0]); }),
  [TILE.pilotStone]: at((d) => { d(1, 13, 14, 2, SHADE); d(2, 8, 12, 6, S[1]); d(2, 8, 12, 2, S[3]); d(2, 13, 12, 1, S[0]); d(3, 11, 2, 2, MOSS[1]); }),
  [TILE.roostFig]: at((d) => { d(-8, 12, 32, 4, 'rgba(0,0,0,.22)'); }),
  [TILE.isleCamp]: at((d, R) => { for (let i = 0; i < 4; i++) d(R() * 13 | 0, R() * 14 | 0, 3, 1, 'rgba(150,120,70,.35)'); }),
};

// ---- standing ----
// A block of the court's wall, 26 px tall, capped where nothing stands north of it; joined to its neighbours.
for (let v = 0; v < 4; v++) for (const left of [false, true]) for (const right of [false, true]) {
  art(`wall${v}${left ? 'l' : ''}${right ? 'r' : ''}`, 18, 28, (b) => {
    const x0 = left ? 0 : 1, w = (right ? 18 : 17) - x0, tall = v === 3 && !(left && right) ? 7 : 0;
    b.r(x0, 2 + tall, w, 25 - tall, S[1]).r(x0, 2 + tall, w, 5, S[3]).r(x0, 2 + tall, w, 1, S[4]).r(x0, 7 + tall, w, 1, S[0]);
    for (let j = 0; j < 4; j++) { const yy = 9 + tall + j * 5; if (yy > 25) break; b.r(x0, yy + 4, w, 1, S[0]); for (let i = (j % 2) * 5 - 3; i < 18; i += 9) if (i >= x0) b.r(i, yy, 1, 4, S[0]).r(i + 1, yy, 1, 4, S[2]); b.r(x0, yy, w, 1, S[2]); }
    if (v < 3) b.leaves([[4 + v * 4, 5 + tall, 3], [6 + v * 3, 11 + tall, 2.2]], MOSS, v + 3); if (v === 1) for (let i = 0; i < 9; i++) b.dot(12, 8 + i, MOSS[i % 2]);
  });
}
export const drawCourtWall = (c, x, y, { left, right }) => put(c, `wall${(x * 7 + y * 11) % 4}${left ? 'l' : ''}${right ? 'r' : ''}`, x * T - 1, y * T - 12);
// The gate: a slab with four bird-shaped lamps, `lit` of them shining.
const LAMPS = [[3, 4], [10, 4], [3, 13], [10, 13]];
art('gate', 16, 24, (b) => {
  b.r(0, 0, 16, 24, S[0]).r(1, 1, 14, 22, S[1]).r(1, 1, 14, 1, S[3]).r(8, 2, 1, 21, S[0]);
  for (const [x, y] of LAMPS) b.r(x, y, 4, 6, S[0]).r(x + 1, y + 1, 2, 3, '#4e4b44').r(x + (x > 8 ? 0 : 3), y + 2, 1, 1, '#5a564e');
}, false);
art('gatelamp', 4, 6, (b) => b.r(0, 0, 4, 6, S[0]).r(1, 1, 2, 3, '#ffd86a').r(0, 2, 1, 1, '#fff2b8').r(3, 2, 1, 1, '#fff2b8').r(1, 1, 1, 1, '#fff8dc'), false);
export function drawCourtGate(c, x, y, lit) {
  put(c, 'gate', x * T, y * T - 10);
  LAMPS.slice(0, lit).forEach(([a, b]) => put(c, 'gatelamp', x * T + a, y * T - 10 + b));
}
for (const open of [false, true]) art(open ? 'chestopen' : 'chest', 14, 13, (b) => {
  b.r(0, 0, 14, 13, '#2e2016').r(1, 1, 12, 11, WOOD[1]).r(1, open ? 4 : 1, 12, open ? 2 : 4, open ? '#1c140e' : WOOD[2]).r(1, 6, 12, 1, '#2e2016').r(2, 1, 1, 11, '#c8983a').r(11, 1, 1, 11, '#c8983a');
  if (!open) b.r(6, 4, 3, 4, '#c8983a').dot(7, 5, '#2e2016');
}, false);
export const drawCache = (c, x, y, open) => put(c, open ? 'chestopen' : 'chest', x * T + 1, y * T - 5);
// A stone bird on its plinth, looking to a side; turn: seconds left of a turn (it shudders).
for (const side of ['side', 'south', 'north']) {
  const flat = side === 'side';   // drawn looking east; west is its mirror
  art(`bird${side}`, 20, 26, (b) => {
    if (flat) {   // drawn looking east
      b.ball(9, 16, 5.5, 6, S.slice(1)).ball(12, 8, 4.4, 4.4, S.slice(1)).r(15, 7, 4, 2, S[3]).r(16, 9, 2, 1, S[1]).dot(13, 7, S[0]).line(5, 14, 1, 23, S[1]).line(6, 15, 2, 24, S[2]);
      b.r(5, 14, 6, 1, S[1]).r(4, 17, 6, 1, S[1]).r(5, 20, 4, 1, S[1]).r(9, 22, 1, 3, S[2]).r(12, 22, 1, 3, S[2]).dots([[10, 3], [9, 2]], S[3]);
    } else {
      b.ball(10, 16, 6, 6.4, S.slice(1)).ball(10, 8, 4.6, 4.6, S.slice(1)).r(7, 22, 2, 3, S[2]).r(12, 22, 2, 3, S[2]).dots([[10, 2], [9, 3]], S[3]);
      if (side === 'south') b.dot(8, 7, S[0]).dot(12, 7, S[0]).r(9, 8, 3, 3, S[4]).r(10, 11, 1, 1, S[1]).r(6, 14, 1, 6, S[1]).r(14, 14, 1, 6, S[1]).r(8, 15, 5, 1, S[2]).r(8, 18, 5, 1, S[2]);
      else b.r(10, 12, 1, 9, S[1]).line(6, 13, 9, 21, S[1]).line(14, 13, 11, 21, S[1]).r(8, 21, 5, 4, S[2]).r(9, 7, 3, 2, S[2]);
    }
    b.dots([[6, 20], [7, 21], [5, 19]], MOSS[1]);
  });
}
export function drawStoneBird(c, x, y, side, turn = 0) {
  const X = x * T - 2 + (turn > 0 ? Math.round(Math.sin(turn * 60)) : 0), Y = y * T - 15;
  if (side === 'west') { c.save(); c.translate(X + 20, Y); c.scale(-1, 1); put(c, 'birdside', 0, 0); c.restore(); } else put(c, side === 'east' ? 'birdside' : `bird${side}`, X, Y);
}
// The great fig at the Roost: feet at the middle of its tile. Where the flock sits in it, px from the picture's top left.
export const FIG = { w: 132, h: 96, seats: [[28, 40], [44, 26], [66, 18], [88, 28], [105, 44], [58, 46], [80, 50]] };
art('fig', FIG.w, FIG.h, (b) => {
    const { w, h } = FIG, cx = w / 2, bark = ['#33261c', '#5a4632', '#7e664a', '#a48a66'], G = ['#173f2a', '#24603a', '#37853f', '#5fae48', '#8fce5c'];
    for (let y2 = 44; y2 < h - 1; y2++) { const k = Math.max(0, y2 - 74) / 20, half = 9 + k * k * 17; for (let x2 = -half; x2 < half; x2++) b.dot(Math.round(cx + x2), y2, bark[(Math.abs(Math.round(x2)) % 5 === 0 ? 0 : x2 < -half * 0.4 ? 3 : x2 < half * 0.3 ? 2 : 1)]); }
    for (const [a, z] of [[-34, 90], [-24, 93], [26, 93], [36, 90]]) b.line(cx + a * 0.3, 76, cx + a, z, bark[1]).line(cx + a * 0.3, 77, cx + a, z + 1, bark[0]);
    for (const a of [-44, -35, 33, 46]) { b.line(cx + a, 46, cx + a + 1, 91, bark[1]).line(cx + a + 1, 46, cx + a + 2, 91, bark[0]); }   // roots let down from the boughs
    b.line(cx - 6, 60, cx - 40, 40, bark[2]).line(cx - 6, 62, cx - 40, 42, bark[1]).line(cx + 6, 60, cx + 42, 40, bark[1]).line(cx + 6, 62, cx + 42, 42, bark[0]);
    b.leaves([[cx, 34, 27], [22, 42, 17], [w - 23, 42, 17], [40, 24, 21], [92, 24, 21], [cx, 16, 17]], G.slice(0, 3), 11);
    b.leaves([[24, 38, 14], [w - 27, 38, 14], [42, 20, 16], [88, 20, 16], [cx, 12, 13], [cx - 6, 34, 16]], G.slice(1), 23);
    const R = rng(77); for (let i = 0; i < 26; i++) { const x2 = 10 + R() * (w - 20), y2 = 8 + R() * 42; if (b.at(x2 | 0, y2 | 0)) b.r(x2 | 0, y2 | 0, 2, 2, '#c8506a').dot(x2 | 0, y2 | 0, '#f09aa8'); }
});
export function drawFig(c, x, y, lean = 0) {
  const X = x * T + 8 - FIG.w / 2, Y = y * T + 17 - FIG.h, cut = 58;
  put(c, 'fig', X, Y, [cut, FIG.h - cut]); put(c, 'fig', X + lean, Y, [0, cut]);
  return { X: X + lean, Y };
}
// The camp, four tiles wide: pegs, a pole and a rolled canvas; or the hut with its hammock slung to a palm post.
for (const built of [false, true]) art(built ? 'hut' : 'plot', 72, 56, (b) => {
    if (!built) {
      for (const [a, z] of [[6, 26], [64, 26], [6, 52], [64, 52]]) b.r(a, z - 6, 2, 8, WOOD[2]).r(a, z - 6, 1, 8, WOOD[3]);
      b.line(7, 24, 64, 24, '#d8c08a').line(7, 50, 64, 50, '#d8c08a').line(7, 24, 7, 50, '#d8c08a').line(65, 24, 65, 50, '#d8c08a');
      b.r(14, 40, 26, 6, '#c8b48a').r(14, 40, 26, 2, '#ece0bc').r(14, 45, 26, 1, '#8a7a54').r(20, 40, 1, 6, WOOD[0]).r(33, 40, 1, 6, WOOD[0]);
      b.r(46, 34, 11, 12, WOOD[1]).r(46, 34, 11, 1, WOOD[3]).r(46, 39, 11, 1, WOOD[0]).r(48, 30, 7, 4, '#c0443a').r(48, 30, 7, 1, '#e2707a');
      return;
    }
    b.r(6, 26, 34, 26, WOOD[1]); for (let i = 0; i < 9; i++) b.r(6 + i * 4, 26, 1, 26, WOOD[0]).r(7 + i * 4, 26, 1, 26, WOOD[2]);
    b.r(18, 32, 11, 20, '#1e1610').r(18, 32, 11, 1, WOOD[3]).r(17, 32, 1, 20, WOOD[2]).r(29, 32, 1, 20, WOOD[2]).r(19, 33, 4, 14, '#d86a4a').r(19, 33, 4, 1, '#f0987a').r(8, 34, 7, 6, '#2c4656').r(8, 34, 7, 1, WOOD[3]).r(9, 35, 2, 2, '#ffd98a');
    for (let i = 0; i < 24; i++) { const half = 7 + i * 0.72; for (let a = -half; a < half; a++) b.dot(Math.round(23 + a), 4 + i, THATCH[(Math.round(a) * 7 + i * 3 & 7) < 2 ? 0 : i % 5 === 4 ? 1 : a < -half * 0.3 ? 3 : a < half * 0.5 ? 2 : 1]); }
    b.r(16, 3, 14, 3, THATCH[1]).r(16, 3, 14, 1, THATCH[3]); for (let i = 0; i < 46; i += 2) b.r(i, 28, 1, 1 + (i % 3), THATCH[i % 4]);
    b.r(64, 18, 4, 34, WOOD[1]).r(64, 18, 1, 34, WOOD[3]).r(63, 18, 6, 2, WOOD[2]);   // the post
    for (let i = 0; i <= 24; i++) { const sag = Math.round(Math.sin((i / 24) * Math.PI) * 9); b.r(40 + i, 32 + sag, 1, 5, ['#e8dcc0', '#c0443a', '#e8dcc0', '#3a7a8a'][(i >> 1) % 4]).dot(40 + i, 37 + sag, '#8a5a4a'); }
    b.r(43, 48, 7, 4, WOOD[2]).r(43, 48, 7, 1, WOOD[3]).ball(46, 46, 2.4, 2.4, ['#4e3018', '#7a4e28', '#a87440']);   // a crate, a milk husk with a straw
});
export const drawCamp = (c, x, y, built) => put(c, built ? 'hut' : 'plot', x * T - 4, (y + 2) * T - 55);
