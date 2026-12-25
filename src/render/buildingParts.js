// What buildings are drawn from (render/tiles.js, render/houses.js): roofs, walls, windows, doors and chimneys.
import { r } from './pixel.js';

export const SNOW = '#f2f6f8';

// v201: shared building parts, so homes and shops share one look: shingled gable roofs lit from the top left, board
// walls with a shadow under the eaves and a stone footing, trimmed windows with a sill, panelled doors on a step, and
// brick chimneys. tone(hex, k): k under 1 darkens, over 1 lightens toward white.
export function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, '0')).join('');
}
// A gable roof seen from the front: rows from y, the top row `top` wide centred on cx, one pixel wider each side per
// row. Shingle courses every 3 rows with staggered tabs, a lit ridge, a dark eave and fascia. snow: drifts on top.
export function roofGable(g, cx, y, top, rows, col, snow) {
  const lite = tone(col, 1.18), dark = tone(col, 0.78), deep = tone(col, 0.6), edge = tone(col, 0.5);
  for (let j = 0; j < rows; j++) {
    const half = top / 2 + j, x0 = Math.round(cx - half), w = Math.round(2 * half);
    const course = j % 3, c = j === 0 ? lite : course === 2 ? dark : col;
    r(g, x0, y + j, w, 1, c);
    if (course === 0 && j) for (let x = x0 + ((j / 3) % 2 ? 2 : 0); x < x0 + w - 1; x += 4) r(g, x, y + j, 1, 2, dark);
    if (course === 1) r(g, x0 + 1, y + j, Math.max(1, Math.round(w * 0.3)), 1, tone(col, 1.08));
    r(g, x0, y + j, 1, 1, edge); r(g, x0 + w - 1, y + j, 1, 1, edge);
  }
  const half = top / 2 + rows, x0 = Math.round(cx - half), w = Math.round(2 * half);
  r(g, x0, y + rows, w, 1, deep); r(g, x0 + 1, y + rows + 1, w - 2, 1, edge);
  if (snow) {
    for (let j = 0; j < 3; j++) { const hh = top / 2 + j; r(g, Math.round(cx - hh), y + j, Math.round(2 * hh), 1, j === 2 ? '#d6e2ea' : SNOW); }
    for (let x = Math.round(cx - top / 2 - 2); x < cx + top / 2 + 2; x += 3) r(g, x, y + 3, 1, 1 + (x % 2), SNOW);
    r(g, x0, y + rows, w, 1, SNOW);
  }
}
// Board walls: lines every 4 rows with a lit board below each, the eave's shadow on top, corner posts, a stone footing.
export function boardWall(g, x, y, w, h, col, line) {
  r(g, x, y, w, h, col);
  for (let j = y + 4; j < y + h - 2; j += 4) { r(g, x, j, w, 1, line || tone(col, 0.82)); r(g, x, j + 1, w, 1, tone(col, 1.07)); }
  r(g, x, y, w, 2, tone(col, 0.7)); r(g, x, y + 2, w, 1, tone(col, 0.85));
  r(g, x, y, 1, h, tone(col, 0.78)); r(g, x + w - 1, y, 1, h, tone(col, 0.62));
  r(g, x, y + h - 2, w, 2, '#8d877e'); r(g, x, y + h - 1, w, 1, '#6f6a62');
  for (let i = x + 2; i < x + w - 1; i += 5) r(g, i, y + h - 2, 1, 1, '#6f6a62');
}
// A window: dark outline, light trim, two panes of sky with a glint, a sill under it. box: a flower box below.
export function windowArt(g, x, y, w, h, trim, box) {
  trim = trim || '#efe6d0';
  r(g, x - 1, y - 1, w + 2, h + 2, '#3f2f22'); r(g, x, y, w, h, trim);
  r(g, x + 1, y + 1, w - 2, h - 2, '#5e9cc4'); r(g, x + 1, y + 1, w - 2, Math.ceil((h - 2) / 2), '#8fc8e8');
  r(g, x + 2, y + 2, 1, 2, '#e4f4fb'); r(g, x + 3, y + 2, 1, 1, '#e4f4fb');
  r(g, x + Math.floor(w / 2), y + 1, 1, h - 2, trim); r(g, x + 1, y + Math.floor(h / 2), w - 2, 1, trim);
  r(g, x - 2, y + h, w + 4, 1, tone(trim, 0.92)); r(g, x - 2, y + h + 1, w + 4, 1, 'rgba(0,0,0,.22)');
  if (box) {
    r(g, x - 1, y + h + 1, w + 2, 3, '#7a4e2c'); r(g, x - 1, y + h + 1, w + 2, 1, '#9a6a3c');
    for (let i = 0; i < w + 2; i += 2) r(g, x - 1 + i, y + h, 1, 1, i % 4 ? '#e2707a' : '#f0c850');
    for (let i = 1; i < w + 2; i += 2) r(g, x - 1 + i, y + h, 1, 1, '#5da34a');
  }
}
// A panelled door in a dark frame, with a brass knob and a stone step.
export function doorArt(g, x, y, w, h, col) {
  r(g, x - 1, y - 1, w + 2, h + 1, '#3a2a1e'); r(g, x, y, w, h, col);
  const pw = Math.floor((w - 3) / 2), ph = Math.floor((h - 4) / 2);
  [[x + 1, y + 1], [x + 2 + pw, y + 1], [x + 1, y + 2 + ph], [x + 2 + pw, y + 2 + ph]].forEach(([a, b]) => {
    r(g, a, b, pw, ph, tone(col, 0.8)); r(g, a, b, pw, 1, tone(col, 0.65)); r(g, a, b + ph - 1, pw, 1, tone(col, 1.15));
  });
  r(g, x + w - 1, y, 1, h, tone(col, 0.7));
  r(g, x + w - 3, y + Math.floor(h / 2), 1, 2, '#e9b44c'); r(g, x + w - 3, y + Math.floor(h / 2), 1, 1, '#fff0a0');
  r(g, x - 2, y + h, w + 4, 1, '#a8a196'); r(g, x - 2, y + h - 1, w + 4, 1, '#c4bdb0');
}
// A brick chimney with a cap; snow on the cap in winter.
export function chimneyArt(g, x, y, w, h, snow) {
  r(g, x - 1, y, w + 2, h, '#3f302a'); r(g, x, y, w, h, '#8a6656');
  for (let j = y + 2; j < y + h; j += 2) { r(g, x, j, w, 1, '#6e5044'); r(g, x + ((j / 2) % 2 ? 1 : w - 2), j - 1, 1, 1, '#6e5044'); }
  r(g, x, y, 1, h, '#a07868');
  r(g, x - 1, y - 1, w + 2, 2, '#5a4a44'); r(g, x - 1, y - 1, w + 2, 1, '#7a6a62');
  if (snow) r(g, x - 1, y - 2, w + 2, 2, SNOW);
}

// v202: walls of upright planks (barns, sheds, the coop): a lit and a shaded edge on each plank, a top rail under the
// eaves' shadow and a stone footing.
export function plankWall(g, x, y, w, h, col, step) {
  step = step || 5;
  r(g, x, y, w, h, col);
  for (let i = x; i < x + w; i += step) { r(g, i, y, 1, h, tone(col, 0.72)); r(g, i + 1, y, 1, h, tone(col, 1.1)); }
  for (let i = x + 3; i < x + w; i += step * 2) r(g, i, y + Math.floor(h / 2), 1, 1, tone(col, 0.6));
  r(g, x, y, w, 2, tone(col, 0.6)); r(g, x, y + 2, w, 1, tone(col, 0.8));
  r(g, x, y, 1, h, tone(col, 0.75)); r(g, x + w - 1, y, 1, h, tone(col, 0.55));
  r(g, x, y + h - 2, w, 2, '#8d877e'); r(g, x, y + h - 1, w, 1, '#6f6a62');
  for (let i = x + 2; i < x + w - 1; i += 5) r(g, i, y + h - 2, 1, 1, '#6f6a62');
}
// A barn-style door: a dark frame, plank leaves with a white X brace and trim.
export function braceDoor(g, x, y, w, h, col, trim) {
  r(g, x - 1, y - 1, w + 2, h + 1, '#2f241a'); r(g, x, y, w, h, col);
  for (let i = x + 2; i < x + w; i += 3) r(g, i, y, 1, h, tone(col, 0.75));
  const mid = x + Math.floor(w / 2);
  // One X per leaf, drawn as unbroken diagonals from corner to corner.
  [[x, mid - 1], [mid + 1, x + w - 1]].forEach(([a, b]) => {
    const lw = b - a, n = Math.max(lw, h - 1);
    for (let t = 0; t <= n; t++) {
      const dx = Math.round(t * lw / n), dy = Math.round(t * (h - 1) / n);
      r(g, a + dx, y + dy, 1, 1, trim); r(g, b - dx, y + dy, 1, 1, trim);
    }
  });
  r(g, x, y, w, 1, trim); r(g, x, y + h - 1, w, 1, trim); r(g, x, y, 1, h, trim); r(g, x + w - 1, y, 1, h, trim); r(g, mid - 1, y, 2, h, trim);
  r(g, x - 2, y + h, w + 4, 1, '#a8a196');
}
