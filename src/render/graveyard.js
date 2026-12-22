// Roadmap 204: Mournfield's own art (data/mournfield.js): what lies on the ground as tiles (render/tiles.js PROP_ART), and
// what stands taller than its tile (yews, the stone mourners, the chapel's walls), drawn sorted with everyone
// (systems/graveyard.js). Original art, drawn in code.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { YEW, RUIN, YARD_WALL, MOURNER, GRAVE_LAMP, OPEN_GRAVE, COURT_GATE, COURT_GATE_OPEN, TOMB, TOMB_OPEN, NAMED, MOUND, FLAGS } from '../data/mournfield.js';

const at = (f) => (g, x, y, p) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), rng(x * 193 + y * 401 + 7), x, y, p);
const S = ['#c9c4b8', '#9c968a', '#767066', '#514c45', '#34302c'];   // stone, lit to deep
const SHADE = 'rgba(0,0,0,.32)';
const slab = (d, x, y, w, h) => { d(x, y, w, h, S[1]); d(x, y, w, 1, S[0]); d(x, y, 1, h, S[0]); d(x + w - 1, y, 1, h, S[3]); d(x, y + h - 1, w, 1, S[3]); };

const yewFoot = at((d) => { d(1, 12, 14, 3, SHADE); d(6, 9, 4, 6, '#4a3528'); d(6, 9, 1, 6, '#6e503c'); });
const ruinFoot = at((d) => { d(0, 14, 16, 2, SHADE); d(0, 0, 16, 14, S[2]); });
const yardWall = at((d, R) => {
  d(0, 14, 16, 2, SHADE); d(0, 1, 16, 13, S[2]); d(0, 1, 16, 3, S[1]); d(0, 1, 16, 1, S[0]); d(0, 4, 16, 1, S[4]);
  for (const [y, o] of [[5, 0], [9, 4]]) for (let x = o - 8; x < 16; x += 8) { d(Math.max(0, x), y, 1, 4, S[3]); d(0, y + 3, 16, 1, S[3]); }
  if (R() < 0.4) d(2 + (R() * 9 | 0), 1, 4, 2, '#5f7040'); if (R() < 0.25) for (let i = 0; i < 6; i++) d(3 + i, 4 + i % 3 * 2, 1, 4, '#44562f');
});
const plinth = at((d) => { d(1, 13, 14, 3, SHADE); slab(d, 2, 7, 12, 8); d(4, 10, 8, 1, S[3]); d(5, 12, 6, 1, S[3]); });
const graveLamp = at((d) => { d(4, 14, 8, 2, SHADE); d(7, 6, 2, 9, '#33323a'); d(7, 6, 1, 9, '#5e5d66'); d(5, 14, 6, 1, '#33323a'); d(5, 0, 6, 7, '#33323a'); d(6, 1, 4, 5, '#5a4a26'); d(7, 2, 2, 3, '#b8923e'); d(6, 0, 4, 1, '#6a6870'); });
const openGrave = at((d) => {
  d(1, 1, 14, 14, '#4a3626'); d(1, 1, 14, 1, '#6e5238'); d(3, 2, 10, 12, '#0c0908'); d(3, 2, 10, 2, '#2c1f16'); d(0, 9, 3, 5, '#6e5238'); d(0, 9, 2, 1, '#8c6a48'); d(12, 4, 4, 3, '#5e4530'); d(6, 11, 4, 1, '#3a2a1e');
});
const gate = (open) => at((d) => {
  if (open) { d(0, 2, 2, 13, '#33323a'); d(14, 2, 2, 13, '#33323a'); d(2, 13, 12, 1, 'rgba(0,0,0,.2)'); return; }
  d(0, 14, 16, 2, SHADE); for (let i = 1; i < 16; i += 3) { d(i, 1, 1, 14, '#5e5d66'); d(i + 1, 1, 1, 14, '#2b2a2e'); d(i, 0, 1, 1, '#9a98a2'); } d(0, 4, 16, 2, '#4a4950'); d(0, 11, 16, 2, '#4a4950'); d(5, 7, 6, 3, '#6e4a30');
});
const tomb = (open) => at((d) => {
  d(0, 14, 16, 2, SHADE); slab(d, 0, 5, 16, 10); for (let i = 2; i < 15; i += 4) d(i, 8, 2, 5, S[3]);
  if (open) { d(2, 3, 12, 5, '#0c0a0a'); slab(d, 7, 0, 9, 4); d(4, 6, 2, 1, '#d9a43a'); } else { slab(d, 0, 1, 16, 5); d(7, 2, 2, 3, S[3]); d(5, 3, 6, 1, S[3]); }
});
const named = at((d) => {
  d(2, 14, 12, 2, SHADE); d(4, 2, 8, 1, S[0]); slab(d, 3, 3, 10, 11); d(7, 4, 2, 5, S[3]); d(6, 5, 4, 1, S[3]); d(5, 10, 6, 1, S[3]);
  d(12, 10, 2, 4, '#efe8d0'); d(12, 8, 2, 2, '#ffb84a'); d(12, 7, 1, 2, '#fff1b8'); d(11, 13, 4, 1, '#c8bf9e');
});
const mound = at((d, R, x, y, p) => {
  d(3, 1, 10, 13, '#4e3c2c'); d(2, 3, 12, 9, '#5c4735'); d(4, 1, 7, 1, '#75593f'); d(3, 3, 1, 8, '#75593f'); d(3, 13, 10, 1, '#33261b');
  for (let i = 0; i < 6; i++) d(3 + (R() * 9 | 0), 2 + (R() * 10 | 0), 2, 1, i % 2 ? '#3f3023' : '#6d5440');
  const c = p?.snow ? '#dfe7ea' : '#54663a'; for (let i = 0; i < 4; i++) d(2 + (R() * 11 | 0), 1 + (R() * 12 | 0), 2, 1, c);
});
const flags = at((d, R) => {
  d(0, 0, 16, 16, '#6c675c'); d(0, 0, 16, 1, '#454138'); d(0, 0, 1, 16, '#454138'); d(1, 1, 15, 1, '#878173');
  if (R() < 0.5) { d(8, 1, 1, 15, '#4c483e'); d(9, 1, 1, 15, '#7c7668'); } else { d(1, 8, 15, 1, '#4c483e'); d(1, 9, 15, 1, '#7c7668'); }
  for (let i = 0; i < 3; i++) d((R() * 14 | 0), (R() * 15 | 0), 2, 1, '#55663c'); d(2 + (R() * 10 | 0), 3 + (R() * 9 | 0), 3, 1, '#57534a');
});
export const YARD_ART = { [YEW]: yewFoot, [RUIN]: ruinFoot, [YARD_WALL]: yardWall, [MOURNER]: plinth, [GRAVE_LAMP]: graveLamp, [OPEN_GRAVE]: openGrave,
  [COURT_GATE]: gate(false), [COURT_GATE_OPEN]: gate(true), [TOMB]: tomb(false), [TOMB_OPEN]: tomb(true), [NAMED]: named, [MOUND]: mound, [FLAGS]: flags };

// ---- what stands ----
const kept = new Map();
const picture = (key, w, h, draw) => {
  let cv = kept.get(key);
  if (!cv) { cv = Object.assign(document.createElement('canvas'), { width: w, height: h }); const c = cv.getContext('2d'); draw((a, b, x, y, k) => r(c, a, b, x, y, k)); kept.set(key, cv); }
  return cv;
};
// A yew: a dark, close cone, one of four, three tiles tall.
export function drawYew(c, x, y, snow) {
  const v = (x * 7 + y * 13) % 4, cv = picture(`yew${v}${snow ? 's' : ''}`, 24, 46, (d) => {
    const R = rng(v * 97 + 3), tall = 38 + v;
    for (let i = 0; i < tall; i++) {   // rows from the top, widening
      const w = Math.min(10, 1.5 + i * 0.36) + (i % 5 === 4 ? 1.5 : 0), a = Math.round(12 - w), b = Math.round(w * 2), Y = 44 - tall + i;
      d(a, Y, b, 1, '#14201a'); d(a + 1, Y, Math.max(1, b - 3), 1, '#1f3126'); if (b > 5) d(a + 2, Y, Math.floor(b * 0.4), 1, '#2c4433');
      for (let k = 0; k < b / 5; k++) d(a + (R() * b | 0), Y, 1, 2, R() < 0.5 ? '#3b5a40' : '#101a15');
      if (snow && i % 5 === 3) d(a + 1, Y, Math.floor(b * 0.6), 1, '#dce6ea');
    }
    for (let k = 0; k < 4; k++) d(5 + (R() * 13 | 0), 22 + (R() * 18 | 0), 1, 1, '#a8404a');   // its berries
  });
  c.drawImage(cv, x * T - 4, y * T + 12 - 44);
}
// A piece of the chapel's wall: broken at a height of its own, a pointed window in some where it runs across. across: the
// wall runs left and right here, so its face shows.
export function drawRuin(c, x, y, across, snow) {
  const cv = picture(`ruin${across ? 1 : 0}${x},${y}${snow ? 's' : ''}`, 16, 48, (d) => {
    const R = rng(x * 311 + y * 71), tall = 16 + (R() * 16 | 0) + (across && y < 25 ? 12 : 0), top = 46 - tall;
    d(0, top, 16, tall, S[2]);
    for (let i = 0; i < 4; i++) { const e = R() * 4 | 0; d(i * 4, top - e, 4, e + 1, S[2]); d(i * 4, top - e, 4, 1, snow ? '#eef3f5' : S[0]); }
    for (let v = top + 4; v < 46; v += 5) { d(0, v, 16, 1, S[3]); const o = (v / 5 | 0) % 2 * 5; d(3 + o, v - 4, 1, 4, S[3]); d(11 + (o ? 2 : 0), v - 4, 1, 4, S[3]); d(4 + o, v - 4, 5, 1, S[1]); }
    if (across && tall > 26 && x % 3 === 0) { d(4, top + 8, 8, tall - 18, '#15161c'); d(5, top + 6, 6, 2, '#15161c'); d(7, top + 5, 2, 1, '#15161c'); d(3, top + 8, 1, tall - 18, S[0]); d(8, top + 6, 1, tall - 16, S[3]); }
    d(0, 42, 16, 4, S[4]); if (R() < 0.5) for (let i = 0; i < 9; i++) d((R() * 14 | 0), top + 2 + (R() * (tall - 6) | 0), 2, 3, i % 2 ? '#3d5231' : '#56703f');   // ivy
  });
  c.drawImage(cv, x * T, (y + 1) * T - 47);
}
// A stone mourner on its plinth, wings folded, its bowed head toward `side`; turning: 0 to 1 while it grinds round.
export function drawMourner(c, x, y, side, turning) {
  const cv = picture(`mourner${side}`, 20, 34, (d) => {
    const back = side === 'north', lean = side === 'east' ? 2 : side === 'west' ? -2 : 0;
    d(2, 9, 4, 19, S[2]); d(14, 9, 4, 19, S[2]); d(1, 11, 1, 14, S[1]); d(18, 11, 1, 14, S[3]); d(3, 7, 3, 3, S[1]); d(14, 7, 3, 3, S[1]);   // the wings
    d(6, 11, 8, 21, S[1]); d(5, 22, 10, 10, S[1]); d(6, 11, 2, 21, S[0]); d(12, 13, 2, 19, S[3]); for (const i of [8, 11]) d(i, 18, 1, 13, S[2]);   // the robe
    d(7 + lean, 3, 6, 7, S[1]); d(7 + lean, 3, 6, 1, S[0]); d(6 + lean, 5, 1, 5, S[2]); d(13 + lean, 5, 1, 5, S[2]);
    if (back) { d(8, 5, 4, 6, S[2]); d(6, 12, 3, 16, S[0]); d(11, 12, 3, 16, S[2]); }
    else { const f = lean ? (lean > 0 ? 10 : 6) : 8; d(f + (lean > 0 ? 1 : 0), 6, lean ? 3 : 4, 3, S[4]); d(8 + lean, 13, 4, 3, S[0]); d(9 + lean, 12, 2, 1, S[0]); }   // the face in shade, hands together
    d(5, 31, 10, 1, S[4]);
  });
  const j = turning ? Math.round(Math.sin(turning * 40)) : 0;
  c.drawImage(cv, x * T - 2 + j, y * T + 9 - 32);
}
