// 226: the goods train (systems/train.js), drawn from the side: an engine and its tender, then wagons of the coal, logs,
// crates and stone it sheds, and the guard's van. Each is painted once a season; wheels turn with the distance run, and
// smoke trails back from the chimney. Light from the upper left, an outline round each, as everything else (brush.js).
import { r } from './pixel.js';
import { Brush } from './brush.js';

export const HIGH = 46, RAIL = 43;   // px: how tall a car's picture is, and the row its wheels stand on
const IRON = ['#23262b', '#363b42', '#50575f', '#7d868f'], GREEN = ['#1f4034', '#2c5a47', '#3b765c', '#5f9c7c'], BRASS = ['#8a6420', '#c99a38', '#f2d274'];
const RED = ['#5c2620', '#8a3a2c', '#a8503a', '#c8745a'], OAK = ['#4a3222', '#6e4c32', '#8c6644', '#b08a60'], OCHRE = ['#6a4c1e', '#94702e', '#b48d42', '#d4b268'], SAGE = ['#38492f', '#526a44', '#6c875a', '#93ab7c'];

// A frame with its axle boxes and couplings; the wheels go under it.
const frame = (b, w, at) => { b.r(1, 32, w - 2, 3, IRON[1]).r(1, 32, w - 2, 1, IRON[2]).r(0, 33, 1, 2, IRON[0]).r(w - 1, 33, 1, 2, IRON[0]); for (const x of at) b.r(x - 2, 35, 5, 3, IRON[0]).r(x - 1, 35, 2, 1, IRON[2]); };
// A side of upright planks, lit along its top.
const planks = (b, x, y, w, h, c, step = 4) => { b.r(x, y, w, h, c[2]).r(x, y, w, 1, c[3]).r(x, y + h - 1, w, 1, c[0]); for (let i = step; i < w; i += step) b.r(x + i, y + 1, 1, h - 2, c[1]); return b; };
const roof = (b, x, y, w, c) => b.r(x + 2, y, w - 4, 1, c[3]).r(x + 1, y + 1, w - 2, 1, c[2]).r(x, y + 2, w, 2, c[1]).r(x, y + 4, w, 1, c[0]);
const pane = (b, x, y, w, h) => b.r(x - 1, y - 1, w + 2, h + 2, OAK[0]).r(x, y, w, h, '#8fc3d6').r(x, y, w, 1, '#d6eef2').dot(x, y + 1, '#d6eef2');

function engine(b) {
  b.r(3, 31, 41, 3, RED[1]).r(3, 31, 41, 1, RED[3]);   // the running board
  for (let y = 0; y < 14; y++) b.r(15, 16 + y, 22, 1, GREEN[y < 2 ? 2 : y < 4 ? 3 : y < 8 ? 2 : y < 11 ? 1 : 0]);   // the boiler, round
  for (const x of [19, 26, 33]) b.r(x, 16, 1, 14, BRASS[1]).r(x, 18, 1, 2, BRASS[2]).r(x, 27, 1, 3, BRASS[0]);
  for (let y = 0; y < 16; y++) b.r(36, 15 + y, 7, 1, IRON[y < 2 ? 2 : y < 5 ? 3 : y < 10 ? 2 : 1]);   // the smokebox and its door
  b.r(43, 17, 1, 12, IRON[1]).r(42, 22, 2, 2, BRASS[1]);
  b.r(37, 7, 4, 8, IRON[1]).r(37, 7, 1, 8, IRON[3]).r(35, 5, 8, 2, IRON[2]).r(35, 5, 8, 1, IRON[3]).r(36, 13, 6, 2, IRON[1]);   // the chimney
  b.ball(29.5, 13.5, 3.5, 4, BRASS).r(26, 15, 7, 1, BRASS[0]);   // the dome
  b.r(22, 11, 1, 5, BRASS[1]).r(21, 10, 3, 2, BRASS[2]);   // the whistle
  b.r(3, 9, 12, 22, GREEN[2]).r(3, 9, 1, 22, GREEN[3]).r(14, 9, 1, 22, GREEN[0]).r(5, 21, 8, 8, GREEN[1]).r(5, 21, 8, 1, BRASS[1]).r(5, 28, 8, 1, BRASS[1]).r(5, 21, 1, 8, BRASS[1]).r(12, 21, 1, 8, BRASS[1]);
  pane(b, 6, 12, 6, 6); roof(b, 1, 4, 16, RED);
  b.r(43, 15, 3, 4, BRASS[1]).r(44, 16, 2, 2, '#fff2b8');   // the lamp
  b.r(44, 30, 2, 5, IRON[2]).r(46, 31, 1, 3, IRON[3]).r(43, 35, 2, 2, IRON[2]).r(43, 37, 3, 2, IRON[2]).r(43, 39, 4, 2, IRON[1]).r(43, 35, 1, 6, IRON[3]);   // buffer and plough
  b.r(35, 33, 7, 4, IRON[1]).r(35, 33, 7, 1, IRON[3]);   // the cylinder
}
function tender(b) {
  frame(b, 26, [7, 18]);
  b.r(2, 17, 22, 15, GREEN[2]).r(2, 17, 22, 1, GREEN[3]).r(2, 17, 1, 15, GREEN[3]).r(2, 30, 22, 2, GREEN[0]).r(4, 20, 18, 1, BRASS[1]).r(4, 28, 18, 1, BRASS[1]).r(4, 20, 1, 9, BRASS[1]).r(21, 20, 1, 9, BRASS[1]);
  heap(b, 3, 17, 20, 5, ['#17181b', '#2a2c31', '#43474e', '#6b727b'], 3);
}
// Loose lumps heaped above a side.
function heap(b, x, y, w, h, c, seed) {
  for (let i = 0; i < w; i++) {
    const a = (i + 0.5) / w * 2 - 1, top = Math.round(h * (1 - a * a * 0.8) + Math.sin(i * 1.7 + seed) * 0.8);
    for (let j = 0; j < top; j++) { const n = (i * 5 + j * 7 + seed * 3 + ((i * j) % 3)) % 7; b.dot(x + i, y - 1 - j, j === top - 1 ? c[n < 3 ? 3 : 2] : c[n < 2 ? 0 : n < 5 ? 1 : 2]); }
  }
}
function coal(b) {
  frame(b, 36, [8, 27]); heap(b, 3, 17, 30, 6, ['#17181b', '#2a2c31', '#43474e', '#6b727b'], 1);
  for (let j = 0; j < 15; j++) { const n = j > 9 ? j - 9 : 0; b.r(2 + n, 17 + j, 32 - n * 2, 1, RED[j ? (j > 12 ? 0 : j > 8 ? 1 : 2) : 3]); }
  for (const x of [9, 17, 25]) b.r(x, 18, 2, 12, RED[1]).r(x, 18, 1, 12, RED[3]);
}
function logs(b) {
  frame(b, 38, [8, 29]); b.r(1, 29, 36, 3, OAK[2]).r(1, 29, 36, 1, OAK[3]);
  for (const [x, y, w] of [[3, 24, 32], [2, 19, 33], [5, 14, 27]]) {
    b.r(x, y, w, 5, OAK[2]).r(x, y, w, 1, OAK[3]).r(x, y + 4, w, 1, OAK[0]).r(x + 6, y + 2, 7, 1, OAK[1]).r(x + 18, y + 3, 6, 1, OAK[1]).r(x + 13, y + 1, 4, 1, OAK[1]);
    b.r(x + w - 3, y, 3, 5, '#d9b883').r(x + w - 2, y + 1, 1, 3, '#a87c4c');   // the sawn end
  }
  for (const x of [8, 27]) b.r(x, 12, 2, 18, IRON[2]).r(x, 12, 1, 18, IRON[3]);
}
function van(b) {
  frame(b, 38, [8, 29]); planks(b, 2, 13, 34, 19, SAGE); roof(b, 0, 8, 38, IRON);
  planks(b, 12, 15, 14, 16, [SAGE[0], SAGE[0], SAGE[1], SAGE[2]]); b.line(13, 30, 24, 17, SAGE[2]).r(10, 14, 18, 1, IRON[2]).r(23, 22, 1, 3, BRASS[1]);
}
function crates(b) {
  frame(b, 36, [8, 27]);
  for (const [x, y, w, h] of [[4, 13, 11, 11], [24, 15, 8, 9]]) b.box(x, y, w, h, [OAK[1], OAK[2], OAK[3]]).line(x + 1, y + h - 2, x + w - 2, y + 1, OAK[1]).r(x, y, 1, h, OAK[3]);
  b.ball(19, 19, 4.4, 5, ['#8a7450', '#b39a6c', '#d2bc8c', '#e8d8b0']).r(18, 13, 3, 2, '#8a7450');   // a sack
  planks(b, 2, 23, 32, 9, OCHRE, 8).r(2, 27, 32, 1, OCHRE[1]);
}
function guard(b) {
  frame(b, 36, [8, 27]); planks(b, 7, 13, 27, 19, RED); roof(b, 1, 8, 35, IRON);
  pane(b, 11, 17, 5, 6); pane(b, 26, 17, 5, 6); b.r(18, 15, 6, 17, RED[1]).r(18, 15, 6, 1, RED[3]).r(22, 24, 1, 2, BRASS[2]);
  b.r(28, 4, 3, 4, IRON[1]).r(27, 3, 5, 1, IRON[2]);   // the stove's pipe
  b.r(2, 13, 1, 19, IRON[2]).r(2, 23, 5, 1, IRON[2]).r(2, 30, 5, 2, OAK[2]).r(4, 24, 1, 6, IRON[1]).r(0, 26, 2, 3, '#e2503a').dot(0, 26, '#ffb09a');   // the platform and its tail lamp
}

// Front to back: each car's width, its wheels ([x, radius]) and its picture.
export const CARS = [
  { id: 'engine', w: 48, wheels: [[9, 6], [23, 6], [38, 4]], art: engine },
  { id: 'tender', w: 26, wheels: [[7, 4], [18, 4]], art: tender },
  { id: 'coal', w: 36, wheels: [[8, 4], [27, 4]], art: coal },
  { id: 'logs', w: 38, wheels: [[8, 4], [29, 4]], art: logs },
  { id: 'van', w: 38, wheels: [[8, 4], [29, 4]], art: van },
  { id: 'crates', w: 36, wheels: [[8, 4], [27, 4]], art: crates },
  { id: 'guard', w: 36, wheels: [[8, 4], [27, 4]], art: guard },
];
export const LONG = CARS.reduce((n, c) => n + c.w, 0);
// One car as a picture, 1 px of outline round it; snow lies on whatever faces the sky.
export function carPicture(car, snow = false) { const b = new Brush(car.w + 2, HIGH), o = new Brush(car.w, HIGH); car.art(o); for (let y = 0; y < HIGH; y++) for (let x = 0; x < car.w; x++) b.dot(x + 1, y, o.at(x, y)); if (snow) b.snow(2); return b.outline(); }
// A wheel of radius rad at a quarter turn's step k of 4.
export function wheelPicture(rad, k) {
  const n = rad * 2 + 1, b = new Brush(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = x - rad, c = y - rad, d = Math.hypot(a, c); if (d > rad + 0.3) continue;
    b.dot(x, y, d > rad - 0.8 ? (a + c < 0 ? IRON[3] : IRON[2]) : d > rad - 1.8 ? IRON[1] : IRON[0]);
  }
  const reach = rad - 1.5, turn = (k / 4) * (Math.PI / 2);
  for (let s = 0; s < 4; s++) b.line(rad, rad, Math.round(rad + Math.cos(turn + (s * Math.PI) / 2) * reach), Math.round(rad + Math.sin(turn + (s * Math.PI) / 2) * reach), RED[2]);
  return b.r(rad, rad, 1, 1, BRASS[2]);
}

const kept = new Map();
const stamp = (key, make) => {
  if (!kept.has(key)) { const b = make(), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); kept.set(key, cv); }
  return kept.get(key);
};
// The train with its tail at x (px) and its wheels on the rail at y; t: seconds, for the smoke.
export function drawGoodsTrain(c, x, y, snow, t) {
  const top = y - RAIL; let X = Math.round(x) + LONG;
  const nose = X;
  r(c, Math.round(x) + 2, y - 1, LONG - 4, 3, 'rgba(20,16,14,.35)');
  for (const car of CARS) {
    X -= car.w;
    for (const [wx, rad] of car.wheels) {
      const k = ((Math.floor((X / rad) / (Math.PI / 8)) % 4) + 4) % 4;
      c.drawImage(stamp(`wheel${rad}${k}`, () => wheelPicture(rad, k)), X + wx - rad, y - rad * 2);
    }
    c.drawImage(stamp(`${car.id}${snow ? 's' : ''}`, () => carPicture(car, snow)), X - 1, top);
    if (car.id === 'engine') {   // the rod that joins its driving wheels
      const a = X / 6, dx = Math.round(Math.cos(a) * 3), dy = Math.round(Math.sin(a) * 3);
      r(c, X + 9 + dx, y - 6 + dy, 15, 2, IRON[3]); r(c, X + 9 + dx, y - 5 + dy, 15, 1, IRON[2]);
    }
  }
  for (let i = 0; i < 8; i++) {   // smoke, left behind and thinning
    const k = (t / 1.8 + i / 8) % 1, s = 2 + k * 6, px = nose - 9 - Math.round(k * 74), py = top + 3 - Math.round(k * 16 + Math.sin(i * 2.4 + t) * 1.5);
    c.globalAlpha = 0.6 * (1 - k) * Math.min(1, k * 8);
    for (let j = -Math.round(s); j <= Math.round(s); j++) { const half = Math.round(Math.sqrt(Math.max(0, s * s - j * j))); r(c, px - half, py + j, half * 2 + 1, 1, j < -s * 0.2 ? '#f6f2ea' : '#cfcac2'); }
  }
  c.globalAlpha = 1;
}

// 352: what the goods train sheds: a crate landed a little askew, roped, a label on it. (X, Y): its tile's top left.
let parcels = null;
export function drawParcel(c, X, Y, snow) {
  parcels ||= [false, true].map((white) => {
    const b = new Brush(16, 17), W = ['#5c3a20', '#8a5a32', '#b0804a', '#d0a468'];
    b.r(2, 7, 12, 8, W[1]).r(2, 4, 12, 4, W[2]).r(2, 4, 12, 1, W[3]).r(2, 7, 12, 1, W[0]);   // its lid, its front
    b.r(2, 11, 12, 1, W[0]).r(12, 8, 2, 7, W[0]).r(3, 8, 1, 7, W[2]);
    b.r(7, 4, 2, 11, '#d8c48c').r(7, 10, 2, 1, '#a08c5c').r(6, 7, 4, 1, '#f0e0b0');   // the rope and its knot
    b.r(9, 9, 3, 2, '#f4ecd8').dot(10, 10, '#5a5048');
    if (white) b.snow(1);
    b.outline();
    const cv = Object.assign(document.createElement('canvas'), { width: 16, height: 17 });
    b.paint(cv.getContext('2d'), 0, 0);
    return cv;
  });
  c.fillStyle = 'rgba(20,24,16,.28)'; c.fillRect(X + 1, Y + 14, 14, 2); c.fillRect(X + 3, Y + 16, 10, 1);
  c.drawImage(parcels[snow ? 1 : 0], X, Y - 1);
}
