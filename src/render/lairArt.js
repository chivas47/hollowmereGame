// Roadmap 263, redrawn in 272: the art of the guardians' lairs (systems/lairs.js): the pieces that help you, the ground
// marked for a blow and what the blow leaves, the chains, and how a guardian stands. The pictures are painted sheets,
// lair.png and lair-fx.png (data/sprites.js LAIR_SHEET, LAIR_FX; tools/sprites/lairs.py); here is which one is shown and
// where. A new fight adds a row to lair.png and, for a mark of its own, one to LOOKS (tests/lairs.test.mjs).
import { r } from './pixel.js';
import { drawDazed } from './sprites.js';
import { T } from '../core/constants.js';
import { headOf, blowFrom } from './guardianArt.js';
import { sheet, ready } from './sheets.js';
import { LAIR_SHEET, LAIR_FX } from '../data/sprites.js';

const now = () => performance.now() / 1000;
// A glint over a piece that can be used: a small gold spark, so it reads across a dark room.
const glint = (c, x, y, t) => { const p = Math.round(Math.sin(t * 4)); r(c, x - 1, y - p, 2, 2, '#fff1b8'); r(c, x, y - 1 - p, 1, 4, '#ffd25a'); r(c, x - 2, y - p, 4, 1, '#ffd25a'); };

// ---- the pieces ----
const GLINT = { rootgnawer: 52, boneabbot: 50, mossmother: 44, emberwyrm: 28, drownedregent: 54, gravewarden: 32, thornback: 50 };   // px over the foot; those worked by hand (the others show it themselves)
export const pieceTop = (kind) => GLINT[kind] ?? 46;   // px it stands over its foot
const HALF = { boneabbot: 0.75 };   // how far recovered it must be to look so (the candle burns 9 s of its 12: data/lairs.js); else 0.5
// k: how far it has recovered (1: ready), t: seconds. The column of lair.png it is drawn from.
export const pieceFrame = (kind, k, t) => (k >= 1 ? LAIR_SHEET.ready[Math.floor(t * 1.6) % 2] : k >= (HALF[kind] ?? 0.5) ? LAIR_SHEET.half : LAIR_SHEET.used[Math.floor(t * 5) % 2]);
export function drawPiece(c, kind, px, py, k, t, lit = true) {   // px the middle, py the foot; lit: there is a fight to use it in
  const S = LAIR_SHEET, x = Math.round(px), y = Math.round(py);
  if (ready(S.sheet)) c.drawImage(sheet(S.sheet).img, pieceFrame(kind, k, t) * S.w, S.rows.indexOf(kind) * S.h, S.w, S.h, x - S.x, y - S.y, S.w, S.h);
  if (lit && k >= 1 && GLINT[kind]) glint(c, x, y - GLINT[kind], t);
}

// One picture of lair-fx.png, its foot at x, y.
function fx(c, name, col, px, py, flip = false) {
  const F = LAIR_FX, n = F.size, x = Math.round(px), y = Math.round(py);
  if (!ready(F.sheet)) return;
  const sx = col * n, sy = F.rows.indexOf(name) * n, img = sheet(F.sheet).img;
  if (!flip) { c.drawImage(img, sx, sy, n, n, x - F.x, y - F.y, n, n); return; }
  c.save(); c.translate(x + F.x, y - F.y); c.scale(-1, 1); c.drawImage(img, sx, sy, n, n, 0, 0, n, n); c.restore();
}

// ---- a chain from (x0, y0) to (x1, y1), px, age seconds after it was hauled ----
// Links laid nose to tail along the line, flat on and edge on by turns, each turned to the way the chain runs there. It
// runs out, jerks taut and shivers, and is made fast at the far end.
const PITCH = 5, RUN = 0.18;
export function chainLinks(x0, y0, x1, y1, age) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(1, Math.round(d / PITCH)), out = [], ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  const sag = 3 + 7 * Math.max(0, 1 - age / 0.3), shake = age < 1 ? Math.sin(age * 55) * 1.6 * (1 - age) : 0, shown = Math.min(1, age / RUN);
  const at = (q) => { const b = 4 * q * (1 - q), w = shake * Math.sin(q * Math.PI * 3); return [x0 + (x1 - x0) * q - uy * w, y0 + (y1 - y0) * q + sag * b + ux * w]; };
  for (let i = 0; i <= n && i / n <= shown; i++) {
    const q = i / n, [x, y] = at(q), a = at(Math.max(0, q - 0.02)), b = at(Math.min(1, q + 0.02));
    out.push({ x, y, turn: ((Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 8)) % 8) + 8) % 8, flat: i % 2 === 0 });
  }
  return out;
}
export function drawChain(c, x0, y0, x1, y1, age) {
  const F = LAIR_FX, links = chainLinks(x0, y0, x1, y1, age), mid = F.size / 2;
  c.save(); c.globalAlpha *= 0.3; for (const l of links) r(c, Math.round(l.x) - 2, Math.round(l.y) + 11, 5, 2, '#000000'); c.restore();   // on the floor under it
  for (const flat of [true, false]) for (const l of links) if (l.flat === flat) fx(c, flat ? 'linkFlat' : 'linkEdge', l.turn, l.x + F.x - mid, l.y + F.y - mid);   // the edge on ones pass through the rest
  if (age >= RUN) {
    fx(c, 'shackle', 0, x1 + F.x - mid, y1 + F.y - mid);
    if (age < 0.5) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, q = (age - RUN) * 40; r(c, Math.round(x1 + Math.cos(a) * q), Math.round(y1 + Math.sin(a) * q), 1, 1, i % 2 ? '#ffd25a' : '#fff1b8'); }
  }
}

// 321: his dark over a thing that stands at (px, py), its foot: hands of it, holding on, one behind and two before.
export function drawHeld(c, px, py, t) {
  for (const [i, dx, dy] of [[0, 0, -6], [1, -5, 1], [2, 5, 2]]) fx(c, 'dark', 2 + (Math.floor(t * 2 + i) % 2) + (i % 2) * 4, px + dx, py + dy);
}

// ---- marks (systems/lairKit.js) ----
// warn: the colour of the ground while the blow is on its way, edge: its outline's if another; stands: what stands there
// meanwhile, falls: what comes down on it. stay: what the blow leaves: ground [colour, how solid], art (a row of
// lair-fx.png), gap (px between two), rate (pictures a second; none: it comes up and goes down once), fade: how solid the art is.
export const LOOKS = {
  dust: { warn: '226,88,74' }, shadow: { warn: '20,30,20', edge: '226,88,74' }, stones: { warn: '255,200,90', falls: 'boulder' }, ice: { warn: '30,50,90', edge: '226,88,74', falls: 'icicle' }, bones: { warn: '216,204,176', stands: 'bones' },
  bone: { warn: '226,88,74', stay: { ground: ['40,28,24', 0.4], art: 'bone', gap: 11 } }, spears: { warn: '232,200,112', stay: { ground: ['50,34,18', 0.35], art: 'spear', gap: 12 } },
  fire: { warn: '255,140,40', stay: { ground: ['120,30,14', 0.55], art: 'flame', gap: 9, rate: 9 } }, beam: { warn: '240,232,255', stay: { ground: ['240,232,255', 0.95], glow: '#d8b8ff' } },
  moss: { warn: '122,170,74', stay: { ground: ['58,84,38', 0.6], art: 'moss', gap: 13, rate: 3 } }, water: { warn: '120,200,230', stay: { ground: ['44,118,152', 0.5], art: 'crest', gap: 17, rate: 10, flow: 150 } }, tide: { warn: '90,170,190', stay: { ground: ['44,118,152', 0.4], art: 'tide', gap: 11, rate: 7, column: true } },
  light: { warn: '255,224,138', stay: { ground: ['255,217,138', 0.2], art: 'light', gap: 17, rate: 4, rim: '255,240,200' } }, spentlight: { warn: '255,224,138', stay: { ground: ['255,217,138', 0.07] } }, steam: { warn: '255,255,255', stay: { ground: ['232,240,244', 0.18], art: 'steam', gap: 24, rate: 8, fade: 0.75 } },
  briar: { warn: '90,110,50', stay: { ground: ['34,46,24', 0.5], art: 'thorn', gap: 11 } }, wasps: { warn: '255,210,90', stay: { ground: ['106,80,32', 0.14], art: 'wasps', gap: 17, rate: 10 } },
  dark: { warn: '24,14,56', edge: '222,204,255', stay: { ground: ['14,8,34', 0.75], art: 'dark', gap: 19, rim: '124,96,208' } },   // 321: the Sunless King's
  grave: { warn: '150,220,170', stay: { art: 'grave', one: true } }, chain: { links: true }, seal: { seal: true },
};
// The rows of whole pixels a shape covers: [y, x from, x to]. Everything on the ground is filled and edged by them, so it
// is drawn in the game's own pixels.
export function spans(s, grow = 1) {
  const out = [];
  if (s.circle) { const [x, y, q] = s.circle, R = q * grow; for (let j = -Math.floor(R); j <= Math.floor(R); j++) { const w = Math.sqrt(Math.max(0, R * R - j * j)); out.push([Math.round(y) + j, Math.round(x - w), Math.round(x + w)]); } return out; }
  if (s.rect) { const [x0, y0, x1, y1] = s.rect.map(Math.round); for (let y = y0; y < y1; y++) { const [a, b] = s.room ? s.room[Math.floor(y / T)] || [0, 0] : [x0, x1], l = Math.max(x0, a), q = Math.min(x1, b); if (l < q) out.push([y, l, q]); } return out; }   // room: only as far as its floor goes (295)
  const [x0, y0, X1, Y1, h] = s.line, x1 = x0 + (X1 - x0) * grow, y1 = y0 + (Y1 - y0) * grow, d = Math.hypot(X1 - x0, Y1 - y0) || 1, nx = (-(Y1 - y0) / d) * h, ny = ((X1 - x0) / d) * h;
  const P = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], ys = P.map((p) => p[1]);
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    P.forEach(([ax, ay], i) => { const [bx, by] = P[(i + 1) % 4]; if ((ay > y) !== (by > y)) xs.push(ax + ((bx - ax) * (y - ay)) / (by - ay)); });
    if (xs.length > 1) out.push([y, Math.round(Math.min(...xs)), Math.round(Math.max(...xs))]);
  }
  return out;
}
function fill(c, rows, style, s) {
  c.fillStyle = style;
  if (s?.rect && !s.room && rows.length) { c.fillRect(rows[0][1], rows[0][0], rows[0][2] - rows[0][1], rows.length); return; }
  for (const [y, a, b] of rows) c.fillRect(a, y, b - a, 1);
}
function edge(c, rows, style) {
  c.fillStyle = style;
  rows.forEach(([y, a, b], i) => {
    const up = rows[i - 1], down = rows[i + 1];
    if (!up || !down) { c.fillRect(a, y, b - a, 1); return; }
    const l = Math.max(a + 1, Math.min(b, Math.max(up[1], down[1]))), q = Math.min(b - 1, Math.max(a, Math.min(up[2], down[2])));   // as far in as its neighbours reach, so no gap shows
    c.fillRect(a, y, l - a, 1); c.fillRect(q, y, b - q, 1);
  });
}
// Where the art of a shape stands: a grid `gap` apart, each nudged off it, furthest back first. Kept per shape (a mark's never changes but the tide's, which moves whole).
const kept = new WeakMap();
function places(s, gap, column) {
  if (kept.has(s) && !column) return kept.get(s);
  const out = [], h = (i, m) => { const v = Math.sin(i * 127.1 + m * 311.7) * 43758.5453; return v - Math.floor(v); };
  if (column) { const [x0, y0, x1, y1] = s.rect; for (let y = y0 + gap, i = 0; y < y1 + gap; y += gap, i++) { const Y = Math.min(y, y1), X = (x0 + x1) / 2, on = s.room?.[Math.floor((Y - 1) / T)]; if (!on || (X >= on[0] && X <= on[1])) out.push([X, Y, i]); } return out; }
  if (s.line) {
    const [x0, y0, x1, y1, half] = s.line, d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, n = Math.max(1, Math.floor((half * 2) / gap));
    for (let a = gap / 2, i = 0; a < d; a += gap) for (let j = 0; j < n; j++, i++) { const o = n > 1 ? ((j + 0.5) / n - 0.5) * 2 * half : (h(i, 2) - 0.5) * half * 0.8, q = a + (h(i, 1) - 0.5) * gap * 0.5; out.push([x0 + ux * q - uy * o, y0 + uy * q + ux * o + 3, i]); }
  } else {
    const [x0, y0, x1, y1] = s.rect || [s.circle[0] - s.circle[2], s.circle[1] - s.circle[2], s.circle[0] + s.circle[2], s.circle[1] + s.circle[2]];
    const nx = Math.max(1, Math.round((x1 - x0) / gap)), ny = Math.max(1, Math.round((y1 - y0) / gap));
    for (let j = 0, i = 0; j < ny; j++) for (let k = 0; k < nx; k++, i++) {
      const x = x0 + ((k + 0.5 + (h(i, 1) - 0.5) * 0.6) / nx) * (x1 - x0), y = y0 + ((j + 0.5 + (h(i, 2) - 0.5) * 0.6) / ny) * (y1 - y0);
      if (!s.circle || Math.hypot(x - s.circle[0], y - s.circle[1]) < s.circle[2] * 0.92) out.push([x, y + 3, i]);
    }
  }
  out.sort((a, b) => a[1] - b[1]); kept.set(s, out);
  return out;
}
// The seal cut in the apse's floor: two rings, an eight-pointed star between them and a rune at each point. Drawn once.
const seals = new Map();
function sealArt(R) {
  if (seals.has(R)) return seals.get(R);
  const n = R * 2 + 3, cv = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = cv.getContext('2d'), m = R + 1;
  const dot = (x, y) => { r(g, Math.round(x), Math.round(y) + 1, 1, 1, '#1a1626'); r(g, Math.round(x), Math.round(y), 1, 1, '#a898d8'); };
  const ring = (q) => { for (let i = 0; i < q * 7; i++) { const a = (i / (q * 7)) * Math.PI * 2; dot(m + Math.cos(a) * q, m + Math.sin(a) * q); } };
  ring(R); ring(R - 2); ring(R * 0.74); ring(R * 0.24);
  const at = (i, q) => [m + Math.cos(i * Math.PI / 4 - Math.PI / 2) * q, m + Math.sin(i * Math.PI / 4 - Math.PI / 2) * q];
  for (let i = 0; i < 8; i++) { const [a, b] = at(i, R * 0.74), [x, y] = at(i + 3, R * 0.74), d = Math.hypot(x - a, y - b); for (let k = 0; k < d; k++) dot(a + ((x - a) * k) / d, b + ((y - b) * k) / d); }
  const RUNES = ['101111101', '010111010', '110011110', '011110011', '111010111', '100111001', '010101111', '111101010'];   // 3 x 3, each px doubled
  RUNES.forEach((q, i) => { const [x, y] = at(i, R * 0.87); [...q].forEach((on, k) => { if (+on) r(g, Math.round(x) - 3 + (k % 3) * 2, Math.round(y) - 3 + Math.floor(k / 3) * 2, 2, 2, '#d8c8ff'); }); });
  seals.set(R, cv);
  return cv;
}

export function drawMark(c, k, over = false) {   // over: once more over the dark, only what must never be missed
  const L = LOOKS[k.look] || LOOKS.dust, s = k.shape, t = now();
  if (L.links) return;   // stands up with everyone: drawChainMark
  c.save();
  if (L.seal) { const [x, y, R] = s.circle; c.globalAlpha = k.lit ? 0.6 + 0.2 * Math.sin(t * 3) : 0.3; c.drawImage(sealArt(R), Math.round(x) - R - 1, Math.round(y) - R - 1); c.restore(); return; }
  if (!k.down) {   // on its way: the shape filling, its edge plain to see (over the dark, the edge alone)
    const p = Math.max(0, Math.min(1, 1 - k.t / k.of)), rows = spans(s), [mx, my] = s.circle || [0, 0];
    if (!over) { fill(c, rows, `rgba(${L.warn},${L.stands ? 0.1 : 0.14 + 0.14 * p})`, s); if (!s.rect) fill(c, spans(s, p), `rgba(${L.warn},${L.stands ? 0.08 : 0.2})`); }
    edge(c, rows, `rgba(${L.edge || L.warn},${over ? 0.35 + 0.3 * p : 0.5 + 0.5 * p})`);
    if (L.stands && !over) fx(c, L.stands, Math.floor(t * (p > 0.75 ? 16 : 3)) % 4 + (p > 0.75 ? 4 : 0), mx, my + 3);
    if (L.falls && over && p > 0.6) fx(c, L.falls, Math.floor(t * 12) % 4, mx, my + 6 - ((1 - p) / 0.4) * 110);
    c.restore(); return;
  }
  if (!L.stay) { c.restore(); return; }
  const A = L.stay, age = 1 - k.t / (k.stay || 1), solid = Math.min(1, k.t / Math.min(0.6, (k.stay || 1) * 0.4));   // it fades in its last moments
  if (A.ground) {
    const rows = spans(s), [rgb, a] = A.ground;
    if (A.glow) { c.globalAlpha = 0.45 * solid; const [x0, y0, x1, y1, h] = s.line; fill(c, spans({ line: [x0, y0, x1, y1, h * 1.8] }), A.glow); c.globalAlpha = 1; }
    fill(c, rows, `rgba(${rgb},${a * solid})`, s);
    if (!A.glow && !A.column) edge(c, rows, `rgba(${A.rim || rgb},${Math.min(1, a + 0.25) * solid})`);
  }
  c.globalAlpha = (A.fade ?? 1) * solid;
  if (A.one) fx(c, A.art, Math.min(3, Math.floor(age * 4)), s.circle[0], s.circle[1] + 8);
  else if (A.art) {
    const [w0, , w1] = s.rect || [], wide = w1 - w0;
    for (const [x, y, i] of places(s, A.gap, A.column)) {
      const f = A.rate ? Math.floor(t * A.rate + i * 1.7) % 4 : age < 0.15 ? 0 : age < 0.3 ? 1 : age < 0.85 ? 2 : 3;
      const X = A.flow ? w0 + ((((x - w0 + t * A.flow * (k.right ? 1 : -1)) % wide) + wide) % wide) : x;
      fx(c, A.art, f + (i % 2) * 4, X, y, (A.flow || A.column) && !k.right);
    }
  }
  c.restore();
}
// A mark that is a chain: it stands up among the creatures, its near half before them and its far half behind.
export const isChain = (k) => !!LOOKS[k.look]?.links;
export const drawChainMark = (c, k) => { const [x0, y0, x1, y1] = k.shape.line; drawChain(c, x0, y0 - 14, x1, y1 - 14, (k.stay || 1) - k.t); };

// Thrown open: stars over it (what its health bar shows of it: sprites.js drawBossBar, ui/bossCard.js).
export const drawOpen = (c, m, t) => drawDazed(c, m.x, Math.round(m.y - headOf(m, true)) - 11, t);

// 295: what a blow looks like between the guardian and the ground it strikes: from the place on its art it leaves
// (guardianArt.js blowFrom) to the marked ground, for the moment it lands. Drawn over the guardian.
const JET = 0.35, REACH = { breath: 46, beam: 26 };   // seconds it is seen; px along the ground to where it meets it: short, so it never looks like a second blow
export function drawJet(c, k) {
  const age = k.stay - k.t, A = LOOKS[k.look]?.stay, m = k.F.m;
  if (!k.jet || !k.down || age > JET || !A) return;
  const at = blowFrom(m);
  if (!at) return;
  const [x0, y0, x1, y1] = k.shape.line, d = Math.hypot(x1 - x0, y1 - y0) || 1, q = Math.min(1, (A.glow ? REACH.beam : REACH.breath) / d);
  const [X, Y] = at, tx = x0 + (x1 - x0) * q, ty = y0 + (y1 - y0) * q;
  c.save(); c.globalAlpha *= 1 - (age / JET) ** 2;
  if (A.glow) { fill(c, spans({ line: [X, Y, tx, ty, 5] }), A.glow); fill(c, spans({ line: [X, Y, tx, ty, 3] }), `rgb(${A.ground[0]})`); }
  else for (let i = 0, n = Math.max(2, Math.round(Math.hypot(tx - X, ty - Y) / 7)); i <= n; i++) fx(c, A.art, (Math.floor(now() * 14) + i) % 4 + (i % 2) * 4, X + ((tx - X) * i) / n, Y + ((ty - Y) * i) / n + 6);
  c.restore();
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
