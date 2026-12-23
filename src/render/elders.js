// 206: the great trees' art (data/elders.js): a wide old trunk on spread roots under a deep crown, in the season's own
// greens, with a second picture of only what glows (buds, a vein in the bark, strands that hang under the crown), so
// it can swell, fade and shine over the dark. Each look is drawn once into a stamp and copied after.
import { Brush } from './brush.js';
import { rng } from './pixel.js';
import { ELDER } from '../data/elders.js';

const ch = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = ch(a), q = ch(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const LOOKS = 3;

// Crowns as clumps [cx, cy, r] in fractions of the picture's size, back to front.
const CROWNS = [
  [[0.5, 0.42, 0.34], [0.24, 0.5, 0.23], [0.77, 0.5, 0.22], [0.36, 0.27, 0.24], [0.65, 0.25, 0.23], [0.5, 0.56, 0.24]],
  [[0.48, 0.4, 0.33], [0.74, 0.44, 0.24], [0.25, 0.44, 0.23], [0.45, 0.22, 0.23], [0.7, 0.57, 0.19], [0.32, 0.6, 0.19]],
  [[0.52, 0.44, 0.33], [0.27, 0.38, 0.24], [0.74, 0.36, 0.24], [0.54, 0.22, 0.22], [0.22, 0.58, 0.17], [0.78, 0.58, 0.17]],
];

// The two pictures of a look: { tree, glow } brushes. p: the season's palette; shine: the zone's glow.
export function elderBrushes(size, look, p, shine) {
  const { w, h } = ELDER[size], b = new Brush(w, h), glow = new Brush(w, h), R = rng(look * 131 + w), cx = w / 2;
  const half = size === 'grand' ? 6 : 4, top = Math.round(h * 0.55), foot = h - 2;
  // trunk: flared at the foot, lit from the left, with roots reaching out
  const bark = p.snow ? ['#33291f', '#54442f', '#75614a', '#95816a'] : ['#33231a', '#543a26', '#75543a', '#977252'];
  for (let y = top; y <= foot; y++) {
    const k = Math.max(0, y - (foot - 5)), wide = half + Math.round(k * k * 0.2);
    for (let x = -wide; x < wide; x++) b.dot(cx + x, y, bark[x < -wide + 1 ? 2 : x < -wide * 0.25 ? 3 : x < wide * 0.45 ? 1 : 0]);
    if (y % 3 === look % 3) b.dot(cx + 1 - (y % 2) * 2, y, bark[0]);
  }
  b.r(cx - half - 6, foot, 5, 1, bark[1]).r(cx + half + 1, foot, 5, 1, bark[0]).r(cx - half - 4, foot - 1, 3, 1, bark[2]);
  // crown
  const tones = [mix(p.trd, '#101c26', 0.5), mix(p.trd, '#101c26', 0.2), p.tr, mix(p.trl, shine.leaf, 0.15), mix(p.trl, shine.leaf, 0.6)];
  const clumps = CROWNS[look].map(([x, y, r]) => [x * w, y * h * 0.94 + 1, r * w * 0.86]);
  for (const [i, c] of clumps.entries()) {
    b.leaves([[c[0], c[1] + 1.4, c[2] + 0.4]], tones.slice(0, 2), look * 17 + i).leaves([c], tones, look * 29 + i + 3);
    if (p.snow) b.drift(c, look * 29 + i + 3);   // 221: on every clump, as on the small trees beside them; before, only a line along the top
  }
  b.outline(0.5);
  if (p.snow) b.snow(2);
  // what glows: buds among the leaves, each with a soft cross of light
  const leaf = (x, y) => b.at(x, y) && y < h * 0.7, buds = size === 'grand' ? 14 : 9, put = [];
  for (let n = 0; n < 200 && put.length < buds; n++) {
    const x = 4 + Math.floor(R() * (w - 8)), y = 5 + Math.floor(R() * (h * 0.62));
    if (!leaf(x - 2, y) || !leaf(x + 2, y) || !leaf(x, y + 2) || put.some(([a, c]) => Math.abs(a - x) + Math.abs(c - y) < 7)) continue;
    put.push([x, y]);
    if (put.length % 3 === 0) glow.r(x - 1, y, 4, 2, shine.mid).r(x, y - 1, 2, 4, shine.mid).r(x, y, 2, 2, shine.core);   // a full bloom
    else glow.dots([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], shine.mid).dot(x, y, shine.core);
  }
  // a vein up the bark, forking once
  let vx = cx - 1;
  for (let y = foot - 2; y > top + 6; y--) { if (R() < 0.4) vx = Math.max(cx - 2, Math.min(cx + 1, vx + (R() < 0.5 ? -1 : 1))); glow.dot(vx, y, y % 4 === 0 ? shine.core : shine.mid); }
  // strands under the crown, a drop of light at the end of each
  for (const s of [-1, 1]) {
    const x = Math.round(cx + s * w * (0.24 + look * 0.02));
    let y = h - 3;
    while (y > 0 && !b.at(x, y)) y--;
    const len = 3 + ((look + (s > 0 ? 1 : 0)) % 3);
    if (y < h * 0.5 || y + len > h - 4) continue;
    b.r(x, y + 1, 1, len, tones[1]);
    glow.dot(x, y + len, shine.mid).dot(x, y + len + 1, shine.core);
  }
  return { tree: b, glow };
}

const stamps = new Map();
const canvas = (b) => { const cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); return cv; };
export function elderStamp(size, look, p, shine) {
  const key = `${size}${look}|${p.tr}|${p.snow ? 1 : 0}|${shine.mid}`;
  let s = stamps.get(key);
  if (!s) {
    const { tree, glow } = elderBrushes(size, look, p, shine);
    s = { tree: canvas(tree), glow: canvas(glow) };
    if (stamps.size > 48) stamps.delete(stamps.keys().next().value);
    stamps.set(key, s);
  }
  return s;
}
// Draws a stamp with its feet at (fx, fy): the trunk still, the crown leaning in two bands ([top, lower] px).
export function drawLeaning(c, cv, fx, fy, [hi, lo]) {
  const X = Math.round(fx - cv.width / 2), Y = fy - cv.height + 1, a = Math.round(cv.height * 0.34), b = Math.round(cv.height * 0.72);
  c.drawImage(cv, 0, b, cv.width, cv.height - b, X, Y + b, cv.width, cv.height - b);
  c.drawImage(cv, 0, a, cv.width, b - a, X + lo, Y + a, cv.width, b - a);
  c.drawImage(cv, 0, 0, cv.width, a, X + hi, Y, cv.width, a);
}

// The soft light round a crown, one sprite a colour, laid over the world.
const halos = new Map();
export function drawHalo(c, rgb, x, y, r, a) {
  let cv = halos.get(rgb);
  if (!cv) {
    cv = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const g = cv.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    k.addColorStop(0, `rgba(${rgb},1)`); k.addColorStop(0.45, `rgba(${rgb},.45)`); k.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = k; g.fillRect(0, 0, 64, 64);
    halos.set(rgb, cv);
  }
  c.globalAlpha = a; c.drawImage(cv, x - r, y - r, r * 2, r * 2);
}
