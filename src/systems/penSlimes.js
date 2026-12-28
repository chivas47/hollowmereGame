// 339: the slimes in the pen (data/ponds.js SLIME_PEN) are alive, every one of them: they sit, hop to a free spot nearby and
// doze in the evening. Looks only: no rule reads it, nothing is saved, and it rolls its own dice (systems/beastLife.js).
import { G, mapNow } from '../core/game.js';
import { addUpdater } from '../core/registry.js';
import { onBuilding } from '../render/buildings.js';
import { drawPenPiece } from '../render/sprites.js';
import { drawPenSlime } from '../render/penSlimes.js';
import { SLIME_LIFE as L } from '../data/penSlimes.js';
import { T } from '../core/constants.js';
import { roll } from './beastLife.js';

const dice = { seed: 20261 }, herd = [];
const between = ([a, b]) => a + roll(dice) * (b - a);
export const inPen = (x, y) => x >= L.left && x <= L.right && y >= L.top && y <= L.bottom && !L.keep.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
const apart = (x, y, who) => Math.min(...herd.map((o) => (o === who ? Infinity : Math.hypot(o.tx - x, (o.ty - y) * L.deep))));
const late = () => (G.S.time >= L.late.from);

// As many of them as live there. A new one takes the roomiest of a few spots.
export function penSlimes() {
  const n = G.S.slimes.n;
  if (herd.length > n) herd.length = n;
  while (herd.length < n) {
    let best = null, most = -1;
    for (let i = 0; i < 60; i++) { const x = between([L.left, L.right]), y = between([L.top, L.bottom]), d = inPen(x, y) ? Math.min(99, apart(x, y)) : -1; if (d > most) { most = d; best = [x, y]; } }
    const [x, y] = best || [L.left, L.top];
    herd.push({ x, y, fx: x, fy: y, tx: x, ty: y, hop: 0, wait: between(L.wait) });
  }
  return herd;
}
export function stepSlimes(dt) {
  for (const s of penSlimes()) {
    if (s.hop > 0) {
      s.hop = Math.max(0, s.hop - dt / L.hop);
      const k = 1 - s.hop; s.x = s.fx + (s.tx - s.fx) * k; s.y = s.fy + (s.ty - s.fy) * k;
      if (!s.hop) s.wait = between(late() ? L.late.wait : L.wait);
      continue;
    }
    s.wait -= dt;
    if (s.wait > 0) continue;
    let to = null;
    for (let i = 0; i < 8 && !to; i++) { const a = roll(dice) * Math.PI * 2, d = between(L.far), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d / L.deep; if (inPen(x, y) && apart(x, y, s) >= Math.min(L.room, apart(s.x, s.y, s) + 0.5)) to = [x, y]; }
    Object.assign(s, { fx: s.x, fy: s.y, hop: 1 }); [s.tx, s.ty] = to || [s.x, s.y];   // no room: a hop on the spot
  }
}
addUpdater((dt) => { if (mapNow() === 'farm' && G.S.built?.slimepen === true && G.S.slimes.n) stepSlimes(dt); });

const shapeOf = (s) => (!s.hop ? (late() && s.wait > 1 ? 'doze' : 'rest') : s.hop > 0.85 || s.hop < 0.15 ? 'flat' : 'long');
onBuilding((o) => o.art === 'slimepen', (c, o, X, Y) => {
  const S = G.S.slimes, h = o.h * T, w = o.w * T, list = penSlimes().map((s, i) => [s, i]).sort((a, b) => a[0].y - b[0].y);
  for (const [s, i] of list) drawPenSlime(c, X + s.x, Y + s.y, shapeOf(s), i, Math.sin(s.hop * Math.PI) * L.lift);
  if (S.trough === G.S.day) drawPenPiece(c, 'water', X + 7, Y + h - 13);
  const n = Math.min(S.balls, 9);   // a heap: five, three on them, one on top
  for (let i = 0; i < n; i++) { const [a, b] = i < 4 ? [i * 4, 0] : i < 7 ? [2 + (i - 4) * 4, -3] : [4 + (i - 7) * 4, -6]; drawPenPiece(c, 'ball', X + w - 21 + a, Y + h - 12 + b); }
});
