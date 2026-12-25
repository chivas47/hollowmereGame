// 273: the pictures of everything indoors, painted in art/rooms/ (art/README.md, "Rooms") and packed on rooms.png by
// tools/sprites/room_sheet.py. A picture is painted once, in ordinary colours; a map beside it (rooms-dye.png) says which
// of its pixels take a room's first and second colour. What a room is furnished with: render/interiors.js.
import { T } from '../core/constants.js';
import { ROOM_ART } from '../data/roomArt.js';
import { ROOM_SHEETS } from '../data/sprites.js';
import { ready, sheet } from './sheets.js';

const W = 0, H = 1, FRAMES = 2, FIRST = 9, SECOND = 10, GLASS = 11;   // an entry of ROOM_ART
export const has = (name) => Object.hasOwn(ROOM_ART, name);

// The picture for a thing at w x h tiles: the one painted at that size, or else the nearest (the larger of two as near).
export function pictureFor(name, w, h) {
  const off = (e) => Math.abs(e[W] - w) + Math.abs(e[H] - h);
  return ROOM_ART[name].reduce((a, b) => (off(b) - off(a) || a[W] * a[H] - b[W] * b[H]) < 0 ? b : a);
}

// ---- Sizes nobody painted: both ends stay as they are and the middle tile is repeated, or left out ----
// The strips [from, length] of a side n tiles long (and the clear tile at each end) that make one w tiles long.
export function strips(n, w) {
  if (n === w) return [[0, (n + 2) * T]];
  if (w < n) return [[0, T + (w * T) / 2], [T + n * T - (w * T) / 2, T + (w * T) / 2]];
  const half = T / 2, mid = T + n * half - half;   // the middle tile of the side
  return [[0, mid], ...Array.from({ length: w - n + 1 }, () => [mid, T]), [mid + T, (n + 2) * T - mid - T]];
}

// ---- Colours ----
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lift = (v, k) => (k >= 0 ? v + (255 - v) * k : v * (1 + k));   // k: -1 black, 0 the colour itself, 1 white
// A pixel painted as a shade of one colour, as the same shade of another. What is not quite a shade keeps its difference.
export function reshade(p, from, to) {
  const up = p[0] + p[1] + p[2] >= from[0] + from[1] + from[2];
  let over = 0, under = 0;
  for (let i = 0; i < 3; i++) { const room = up ? 255 - from[i] : from[i]; over += (up ? p[i] - from[i] : p[i]) * room; under += room * room; }
  const s = under ? Math.min(1, Math.max(0, over / under)) : up ? 0 : 1, k = up ? s : s - 1;
  return to.map((v, i) => Math.max(0, Math.min(255, Math.round(lift(v, k) + p[i] - lift(from[i], k)))));
}
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; };
function dyed([, , n, sx, sy, cw, ch, , , first, second], to) {
  const [cv, g] = canvas(cw * n, ch), [, m] = canvas(cw, ch);
  g.drawImage(sheet(ROOM_SHEETS.art).img, sx, sy, cw * n, ch, 0, 0, cw * n, ch); m.drawImage(sheet(ROOM_SHEETS.dye).img, sx, sy, cw, ch, 0, 0, cw, ch);
  const img = g.getImageData(0, 0, cw * n, ch), px = img.data, map = m.getImageData(0, 0, cw, ch).data, from = [first, second].map((c) => c && rgb(c)), into = to.map((c) => c && rgb(c));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw * n; x++) {
    const q = (y * cw + (x % cw)) * 4, i = (y * cw * n + x) * 4;
    if (!map[q + 3] || !px[i + 3]) continue;
    const which = map[q] ? 0 : 1; if (!into[which]) continue;   // red: the first colour, blue: the second
    const c = reshade([px[i], px[i + 1], px[i + 2]], from[which], into[which]); px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
  }
  g.putImageData(img, 0, 0);
  return cv;
}
function resized(e, src, w, h) {   // every frame laid out whole, with its clear tile all round
  const [, , n, , , cw, ch, dx, dy] = e, [whole, a] = canvas((e[W] + 2) * T, (e[H] + 2) * T), fw = (w + 2) * T, [cv, g] = canvas(fw * n, (h + 2) * T);
  for (let f = 0; f < n; f++) {
    a.clearRect(0, 0, whole.width, whole.height); a.drawImage(src.img, src.x + f * cw, src.y, cw, ch, T + dx, T + dy, cw, ch);
    let y = 0; for (const [v, hh] of strips(e[H], h)) { let x = f * fw; for (const [u, ww] of strips(e[W], w)) { g.drawImage(whole, u, v, ww, hh, x, y, ww, hh); x += ww; } y += hh; }
  }
  return { img: cv, x: 0, y: 0, cw: fw, ch: (h + 2) * T, dx: -T, dy: -T, n };
}

// Each picture in each pair of colours and at each size it is wanted is made once, then kept.
const kept = new Map(), KEEP = 800;
function made(name, w, h, first, second) {
  const key = `${name}|${w}|${h}|${first || ''}|${second || ''}`, had = kept.get(key);
  if (had) return had;
  if (!ready(ROOM_SHEETS.art) || !ready(ROOM_SHEETS.dye)) return null;
  const e = pictureFor(name, w, h), [, , n, sx, sy, cw, ch, dx, dy] = e;
  const to = [first, second].map((c, i) => (c && e[FIRST + i] && c.toLowerCase() !== e[FIRST + i] ? c : 0));
  let out = { img: sheet(ROOM_SHEETS.art).img, x: sx, y: sy, cw, ch, dx, dy, n };
  if (to[0] || to[1]) out = { ...out, img: dyed(e, to), x: 0, y: 0 };
  if (e[W] !== w || e[H] !== h) out = resized(e, out, w, h);
  if (kept.size >= KEEP) kept.delete(kept.keys().next().value);
  kept.set(key, out);
  return out;
}

// Draws the picture `name` for a block of w x h tiles whose top-left pixel is X, Y. colours: the room's first and second
// (none: as painted). frame: which of its movement's frames. Until the sheet arrives nothing is drawn.
export function drawArt(c, name, X, Y, { w = 1, h = 1, colours = [], frame = 0 } = {}) {
  const m = made(name, w, h, colours[0], colours[1]);
  if (m) c.drawImage(m.img, m.x + (frame % m.n) * m.cw, m.y, m.cw, m.ch, X + m.dx, Y + m.dy, m.cw, m.ch);
}
export const framesOf = (name) => ROOM_ART[name][0][FRAMES];
// The glass of a window, or the picture house's screen: [x, y, w, h] from the block's corner, where the painter marked it.
export function glassOf(name, w, h) {
  const e = pictureFor(name, w, h), [x, y, gw, gh] = e[GLASS];
  return [x, y, gw + (w - e[W]) * T, gh + (h - e[H]) * T];
}
