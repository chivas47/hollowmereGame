// Roadmap 263: the art of the guardians' lairs (systems/lairs.js): the pieces that help you, the ground marked for a blow,
// and how a guardian stands. In code, 16 px tiles, as the mines' other pieces are. PIECES by boss, LOOKS by mark: a new
// fight adds a row to each (tests/lairs.test.mjs fails until its piece has one).
import { r } from './pixel.js';
import { drawDazed } from './sprites.js';
import { headOf } from './guardianArt.js';

const now = () => performance.now() / 1000;
const O = '#1a1410';
// A glint over a piece that can be used: a small gold spark, so it reads across a dark room.
const glint = (c, x, y, t) => { const p = Math.round(Math.sin(t * 4)); r(c, x - 1, y - p, 2, 2, '#fff1b8'); r(c, x, y - 1 - p, 1, 4, '#ffd25a'); r(c, x - 2, y - p, 4, 1, '#ffd25a'); };

// Each: (c, x, y, k, t): x the middle, y the foot, k how far it has recovered (1: ready), t seconds.
export const PIECES = {
  rootgnawer(c, x, y, k) {   // a thick root down from the roof, stones caught in it; cut, a stub growing back
    const len = Math.round(6 + 24 * k), top = y - 36;
    r(c, x - 5, top, 10, 4, '#2c1e12'); r(c, x - 3, top, 6, len, O); r(c, x - 2, top, 4, len - 1, '#6a4a30'); r(c, x - 2, top, 1, len - 1, '#8a6644');
    for (let i = 5; i < len - 3; i += 6) { r(c, x + (i % 4 ? 2 : -5), top + i, 3, 1, '#6a4a30'); r(c, x - 1, top + i, 2, 1, '#4a3220'); }
    if (k >= 1) { r(c, x - 7, top + 4, 6, 6, O); r(c, x - 6, top + 5, 4, 4, '#8a8078'); r(c, x - 6, top + 5, 3, 1, '#b0a69a'); r(c, x + 2, top + 9, 6, 6, O); r(c, x + 3, top + 10, 4, 4, '#7a7068'); r(c, x + 3, top + 10, 2, 1, '#b0a69a'); }
    r(c, x - 6, y - 5, 12, 5, O); r(c, x - 5, y - 4, 10, 3, '#5a4028'); r(c, x - 4, y - 5, 3, 1, '#8a6644');   // where it goes into the floor
  },
  mossmother(c, x, y, k, t) {   // an iron wheel on a stone post; it creeps back round as the sluice fills
    r(c, x - 4, y - 9, 8, 9, O); r(c, x - 3, y - 8, 6, 7, '#5a7470'); r(c, x - 3, y - 8, 6, 1, '#8aa8a0');
    const a = (1 - k) * Math.PI * 2;
    for (let i = 0; i < 16; i++) { const b = (i / 16) * Math.PI * 2; r(c, Math.round(x + Math.cos(b) * 7) - 1, Math.round(y - 15 + Math.sin(b) * 7) - 1, 3, 3, O); }
    for (let i = 0; i < 16; i++) { const b = (i / 16) * Math.PI * 2; r(c, Math.round(x + Math.cos(b) * 7), Math.round(y - 15 + Math.sin(b) * 7), 1, 1, k >= 1 ? '#d89a5a' : '#8a6a4a'); }
    for (let i = 0; i < 3; i++) for (let n = -6; n <= 6; n++) r(c, Math.round(x + Math.cos(a + i * Math.PI / 3) * n), Math.round(y - 15 + Math.sin(a + i * Math.PI / 3) * n), 1, 1, '#b0744a');
    if (k >= 1) r(c, x - 1, y - 4 + Math.floor(t * 3) % 4, 1, 2, '#8ad0e0');   // it drips: there is water behind it
  },
  rimehorn(c, x, y, k) {   // a pillar of blue stone, the icicles on it growing back
    r(c, x - 8, y - 34, 16, 35, '#1c2a3a'); r(c, x - 7, y - 33, 14, 33, '#6a86a4'); r(c, x - 7, y - 33, 3, 33, '#8aa8c4'); r(c, x + 4, y - 33, 3, 33, '#4c6480');
    r(c, x - 8, y - 35, 16, 4, '#1c2a3a'); r(c, x - 7, y - 34, 14, 3, '#8aa8c4'); r(c, x - 8, y - 3, 16, 3, '#4c6480');
    if (k < 1) { r(c, x - 3, y - 24, 1, 9, '#1c2a3a'); r(c, x - 2, y - 16, 3, 1, '#1c2a3a'); r(c, x + 1, y - 16, 1, 6, '#1c2a3a'); }
    for (const [dx, n] of [[-8, 13], [-5, 18], [-2, 11], [1, 20], [4, 14], [7, 17]]) { const h = Math.round(n * k * (k < 1 ? 0.6 : 1)); if (h > 0) { r(c, x + dx - 1, y - 31, 3, Math.ceil(h * 0.5), '#b8d8f0'); r(c, x + dx, y - 31, 1, h, '#ffffff'); } }
  },
  boneabbot(c, x, y, k) {   // a tall candle on an iron stand
    r(c, x - 5, y - 2, 10, 2, O); r(c, x - 1, y - 14, 2, 13, '#3a3438'); r(c, x - 4, y - 15, 8, 2, '#5a5258');
    const h = 4 + Math.round(7 * k); r(c, x - 3, y - 15 - h, 6, h, O); r(c, x - 2, y - 14 - h, 4, h - 1, '#e8dcc0'); r(c, x - 2, y - 14 - h, 1, h - 1, '#fff8e4');
  },
  emberwyrm(c, x, y, k) {   // a wide stone basin, filling from a drip
    r(c, x - 8, y - 11, 16, 11, O); r(c, x - 7, y - 10, 14, 9, '#6a4a44'); r(c, x - 7, y - 4, 14, 3, '#4e3430'); r(c, x - 8, y - 13, 16, 4, O); r(c, x - 7, y - 12, 14, 2, '#8a645a');
    if (k > 0.15) { const w = Math.round(12 * Math.min(1, k)); r(c, x - w / 2, y - 12, w, 2, '#3a8aa8'); r(c, x - w / 2, y - 12, Math.round(w / 2), 1, k >= 1 ? '#c8f0ff' : '#5ab0c8'); }
  },
  prismgolem(c, x, y, k, t) {   // a clear crystal as tall as you, clouded once it has bent the light
    const [lo, md, hi] = k >= 1 ? ['#9ab8e8', '#d8e8ff', '#ffffff'] : ['#4a4460', '#6a6088', '#8a80a8'];
    for (let i = 0; i < 26; i++) { const w = i < 7 ? 2 + i : i > 21 ? 9 - (i - 21) : 9; r(c, x - Math.ceil(w / 2) - 1, y - 28 + i, w + 2, 1, O); r(c, x - Math.ceil(w / 2), y - 28 + i, w, 1, md); r(c, x - Math.ceil(w / 2), y - 28 + i, Math.max(1, w >> 2), 1, hi); r(c, x + Math.floor(w / 2) - 2, y - 28 + i, 2, 1, lo); }
    r(c, x - 7, y - 3, 14, 3, '#4a3e6a'); if (k >= 1) r(c, x - 2, y - 24 + Math.floor(t * 8) % 18, 4, 1, ['#ffd0f0', '#d0ffe8', '#fff0c0'][Math.floor(t * 2) % 3]);
  },
  tombking(c, x, y, k) {   // a bronze plate in the floor, spear holes in it; sunk until it rises again
    const up = k >= 1; r(c, x - 7, y - 13, 14, 13, '#5a4224'); r(c, x - 6, y - (up ? 13 : 12), 12, 11, up ? '#c89a4a' : '#8a6a3a'); if (up) { r(c, x - 6, y - 13, 12, 1, '#f0d088'); r(c, x - 6, y - 3, 12, 1, '#8a6428'); }
    for (const [a, b] of [[-4, -10], [2, -10], [-1, -8], [-4, -5], [2, -5]]) r(c, x + a, y + b, 2, 2, '#2a1c10');
  },
  drownedregent(c, x, y, k, t) {   // a green bronze bell in a stone frame
    r(c, x - 8, y - 25, 3, 25, O); r(c, x + 5, y - 25, 3, 25, O); r(c, x - 7, y - 24, 1, 24, '#7a9088'); r(c, x + 6, y - 24, 1, 24, '#7a9088'); r(c, x - 9, y - 27, 18, 4, O); r(c, x - 8, y - 26, 16, 2, '#6a7e72');
    const s = k < 1 && k > 0 ? Math.round(Math.sin(t * 9) * 2 * (1 - k)) : 0, X = x + s, m = k >= 1 ? '#4aa890' : '#3a6a60';
    r(c, X - 2, y - 23, 4, 2, O); r(c, X - 3, y - 21, 6, 4, m); r(c, X - 4, y - 17, 8, 5, m); r(c, X - 5, y - 12, 10, 2, O); r(c, X - 4, y - 12, 8, 1, m); r(c, X - 3, y - 20, 1, 7, k >= 1 ? '#a8f0d8' : '#5a8a80'); r(c, X - 1, y - 10, 2, 2, '#c8a860');
  },
  thornback(c, x, y, k, t) {   // a paper nest on a dead branch; built again a wall at a time
    r(c, x - 1, y - 32, 3, 32, O); r(c, x, y - 32, 1, 32, '#6a5644'); r(c, x - 8, y - 31, 10, 2, O); r(c, x - 7, y - 31, 9, 1, '#6a5644'); r(c, x - 4, y - 2, 9, 2, O);
    const n = Math.round(13 * k); for (let i = 0; i < n; i++) { const w = Math.round(Math.sin(((i + 1) / 14) * Math.PI) * 10) + 1; r(c, x - 5 - Math.ceil(w / 2), y - 29 + i, w, 1, i % 3 ? '#c8a870' : '#8a6a40'); }
    if (k >= 1) { r(c, x - 7, y - 20, 3, 2, O); for (let i = 0; i < 3; i++) r(c, Math.round(x - 5 + Math.cos(t * 5 + i * 2.1) * 9), Math.round(y - 22 + Math.sin(t * 7 + i * 2.1) * 6), 1, 1, '#ffd25a'); }
  },
  gravewarden(c, x, y, k, t) {   // an iron winch, its chain going down through the floor
    r(c, x - 7, y - 14, 3, 14, O); r(c, x + 4, y - 14, 3, 14, O); r(c, x - 6, y - 13, 1, 13, '#7a7480'); r(c, x + 5, y - 13, 1, 13, '#7a7480');
    r(c, x - 4, y - 13, 8, 7, O); for (let i = 0; i < 3; i++) r(c, x - 3 + i * 2 + (i > 1 ? 1 : 0), y - 12, 1, 5, '#a89a88'); r(c, x - 1, y - 6, 2, 6, '#6a6470');
    const a = k >= 1 ? -0.8 : t * 6; r(c, x + 7, y - 11, 2, 2, '#a89a88'); r(c, Math.round(x + 8 + Math.cos(a) * 3), Math.round(y - 10 + Math.sin(a) * 4), 2, 2, k >= 1 ? '#ffd25a' : '#a89a88');
  },
};
const GLINT = { rootgnawer: 40, boneabbot: 32, mossmother: 28, emberwyrm: 20, drownedregent: 33, gravewarden: 20, thornback: 37 };   // those worked by hand (the others show it themselves)
export function drawPiece(c, kind, px, py, k, t, lit = true) {   // lit: there is a fight to use it in
  const x = Math.round(px), y = Math.round(py);
  PIECES[kind](c, x, y, k, t);
  if (lit && k >= 1 && GLINT[kind]) glint(c, x, y - GLINT[kind], t);
}

// ---- marks (systems/lairKit.js) ----
// warn: the colour of the ground while the blow is on its way; stay: what it leaves, [fill, specks]; art: more, over it.
export const LOOKS = {
  dust: { warn: '226,88,74' }, shadow: { warn: '20,30,20', edge: '226,88,74' }, stones: { warn: '255,200,90' }, ice: { warn: '30,50,90', edge: '226,88,74' }, bones: { warn: '216,204,176', small: true },
  bone: { warn: '226,88,74', stay: ['#e8dcc0', '#fff8e4'], spikes: true }, spears: { warn: '232,200,112', stay: ['#b8955e', '#fff1c8'], spikes: true },
  fire: { warn: '255,140,40', stay: ['#e8601e', '#ffd98a'], rise: true }, beam: { warn: '240,232,255', stay: ['#f0e8ff', '#ffffff'] },
  moss: { warn: '122,170,74', stay: ['#4a7030', '#8aba5a'] }, water: { warn: '120,200,230', stay: ['#3a8aa8', '#e0f8ff'], flow: 3 }, tide: { warn: '90,170,190', stay: ['#2a6a78', '#c8fff0'], flow: 3 },
  light: { warn: '255,224,138', stay: ['#ffd98a', '#fff6d8'], faint: 0.22, rise: true }, steam: { warn: '255,255,255', stay: ['#e8f0f4', '#ffffff'], faint: 0.3, rise: true },
  briar: { warn: '90,110,50', stay: ['#3e5a24', '#a85a5a'], spikes: true }, wasps: { warn: '255,210,90', stay: ['#6a5020', '#ffd25a'], faint: 0.12, buzz: true },
  grave: { warn: '150,220,170', stay: ['#120e16', '#4a4030'] }, chain: { warn: '180,170,190', stay: ['#5a5464', '#c8c0d0'], links: true }, seal: { warn: '170,150,210', stay: ['#8a78b8', '#d8c8ff'], hollow: true },
};
function trace(c, s, grow = 1) {
  c.beginPath();
  if (s.circle) { const [x, y, rad] = s.circle; c.ellipse(Math.round(x), Math.round(y), rad * grow, rad * grow, 0, 0, Math.PI * 2); }
  else if (s.rect) { const [x0, y0, x1, y1] = s.rect.map(Math.round); c.rect(x0, y0, x1 - x0, y1 - y0); }
  else { const [x0, y0, x1, y1, h] = s.line, d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / d) * h, ny = ((x1 - x0) / d) * h; c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx, y1 + ny); c.lineTo(x1 - nx, y1 - ny); c.lineTo(x0 - nx, y0 - ny); c.closePath(); }
}
// Set points inside a shape, the same every frame: [x, y, i].
function points(s, n) {
  const out = [], h = (i, m) => { const v = Math.sin(i * 127.1 + m * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) {
    const a = h(i, 1), b = h(i, 2);
    if (s.circle) { const q = Math.sqrt(a) * s.circle[2] * 0.92, w = b * Math.PI * 2; out.push([s.circle[0] + Math.cos(w) * q, s.circle[1] + Math.sin(w) * q, i]); }
    else if (s.rect) out.push([s.rect[0] + a * (s.rect[2] - s.rect[0]), s.rect[1] + b * (s.rect[3] - s.rect[1]), i]);
    else { const [x0, y0, x1, y1, half] = s.line, d = Math.hypot(x1 - x0, y1 - y0) || 1, o = (b - 0.5) * 1.6 * half; out.push([x0 + (x1 - x0) * a - ((y1 - y0) / d) * o, y0 + (y1 - y0) * a + ((x1 - x0) / d) * o, i]); }
  }
  return out;
}
const area = (s) => (s.circle ? Math.PI * s.circle[2] ** 2 : s.rect ? (s.rect[2] - s.rect[0]) * (s.rect[3] - s.rect[1]) : Math.hypot(s.line[2] - s.line[0], s.line[3] - s.line[1]) * s.line[4] * 2);
export function drawMark(c, k, over = false) {
  const L = LOOKS[k.look] || LOOKS.dust, s = k.shape, t = now();
  c.save();
  if (!k.down) {   // on its way: the shape filling from its middle, its edge plain to see (over the dark, the edge alone)
    const p = Math.max(0, Math.min(1, 1 - k.t / k.of)), rgb = L.edge || L.warn;
    if (!over) { c.fillStyle = `rgba(${L.warn},${L.small ? 0.1 : 0.16 + 0.2 * p})`; trace(c, s); c.fill(); if (s.circle) { trace(c, s, p); c.fill(); } }
    c.strokeStyle = `rgba(${rgb},${over ? 0.35 + 0.3 * p : 0.5 + 0.5 * p})`; c.lineWidth = 1; trace(c, s); c.stroke();
    if (L.small && !over) { const [x, y] = s.circle.map(Math.round), j = p > 0.75 ? Math.floor(t * 20) % 2 : 0; r(c, x - 4 + j, y - 2, 8, 2, '#e8dcc0'); r(c, x - 2 - j, y - 5, 4, 3, '#fff8e4'); r(c, x - 1 - j, y - 4, 1, 1, O); r(c, x + 1 - j, y - 4, 1, 1, O); }
    c.restore(); return;
  }
  if (L.links) { const [x0, y0, x1, y1] = s.line, n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4)); for (const dark of [true, false]) for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 - 4 + (y1 - y0) * i / n), [w, h] = i % 2 ? [5, 3] : [4, 5]; if (dark) r(c, x - 3, y - 3, w + 2, h + 2, O); else { r(c, x - 2, y - 2, w, h, L.stay[0]); r(c, x - 2, y - 2, w - 1, 1, L.stay[1]); } } c.restore(); return; }
  if (!L.stay) { c.restore(); return; }
  const [fill, spec] = L.stay, last = Math.min(1, k.t / 0.6);   // it fades in its last moments
  if (L.hollow) { c.globalAlpha = k.lit ? 0.55 + 0.2 * Math.sin(t * 3) : 0.3; c.strokeStyle = fill; c.lineWidth = 2; trace(c, s); c.stroke(); trace(c, s, 0.8); c.lineWidth = 1; c.stroke(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; r(c, Math.round(s.circle[0] + Math.cos(a) * s.circle[2] * 0.9) - 1, Math.round(s.circle[1] + Math.sin(a) * s.circle[2] * 0.9) - 1, 3, 3, spec); } c.restore(); return; }
  c.globalAlpha = (L.faint ?? 0.55) * last; c.fillStyle = fill; trace(c, s); c.fill();
  c.globalAlpha = 0.9 * last;
  for (const [x, y, i] of points(s, Math.min(90, Math.ceil(area(s) / (L.spikes ? 45 : 90))))) {
    if (L.spikes) { r(c, Math.round(x), Math.round(y) - 6, 1, 6, spec); r(c, Math.round(x) - 1, Math.round(y) - 3, 3, 3, fill); continue; }
    if (L.buzz) { r(c, Math.round(x + Math.sin(t * 9 + i) * 5), Math.round(y - 6 + Math.cos(t * 11 + i * 2) * 5), 2, 1, i % 3 ? spec : O); continue; }
    const lift = L.rise ? ((t * 18 + i * 5) % 12) : 0, along = L.flow ? ((t * 140 + i * 17) % 24) * (k.right ? 1 : -1) : 0;
    r(c, Math.round(x + along), Math.round(y - lift), L.flow || 1, L.rise ? 2 : 1, i % 3 ? spec : fill);
  }
  c.restore();
}

// ---- how a guardian stands, over its health bar ----
const barTop = (m, open) => Math.round(m.y - headOf(m, open) - (open ? 4 : 7));   // 266: over its own art
export function drawGuard(c, m) {   // on its guard: a small shield by its bar
  const x = Math.round(m.x) - 28, y = barTop(m) - 1;
  r(c, x, y, 6, 4, O); r(c, x + 1, y + 4, 4, 1, O); r(c, x + 2, y + 5, 2, 1, O); r(c, x + 1, y + 1, 4, 2, '#9ab0c8'); r(c, x + 2, y + 3, 2, 1, '#9ab0c8'); r(c, x + 1, y + 1, 1, 2, '#e0ecf8');
}
export function drawOpen(c, m, t) {   // thrown open: stars over it, and its bar edged in gold
  const x = Math.round(m.x - 21), y = barTop(m, true) - 1;
  if (Math.floor(t * 6) % 2) { r(c, x, y - 1, 42, 1, '#ffd25a'); r(c, x, y + 6, 42, 1, '#ffd25a'); }
  drawDazed(c, m.x, y - 6, t);
}

// ---- 264: a guardian's room (systems/lairMood.js) ----
// The shadow of something coming down, tightening as it nears (k 0 to 1).
export function drawLanding(c, x, y, k) {
  const w = Math.round(44 - 18 * k), X = Math.round(x), Y = Math.round(y);
  c.save(); c.globalAlpha = 0.15 + 0.45 * k;
  r(c, X - w / 2, Y - 3, w, 6, '#0c0806'); r(c, X - w / 2 + 4, Y - 5, w - 8, 10, '#0c0806');
  c.restore();
}
// What floats in the air: a small bright point with its own faint light.
export function drawAir(c, air) {
  c.save();
  for (const m of air) {
    const a = Math.max(0, Math.min(1, m.t / 0.4, (m.life - m.t) / 0.5)), x = Math.round(m.x), y = Math.round(m.y);
    c.globalAlpha = a * 0.8; r(c, x, y, m.size, m.size, m.c);
    c.globalAlpha = a * 0.2; r(c, x - 1, y - 1, m.size + 2, m.size + 2, m.c);
  }
  c.restore();
}
