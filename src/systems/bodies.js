// Roadmap 283: the space a creature takes up, all of it measured from its art (data/monsterSheet.js, data/guardianSheet.js),
// so a redrawn creature needs nothing changed here: where a blow lands on it, and how much room others leave it.
import { MONSTERS, SPLIT, CROWD } from '../data/monsters.js';
import { MONSTERS as SHEET } from '../data/sprites.js';
import { GUARDIAN_ART } from '../data/guardianSheet.js';
import { MONSTER_ART } from '../data/monsterSheet.js';
import { BLOW_TOP } from '../data/animation.js';
import { boxOf } from './world.js';

const NONE = { body: [0, 0], tall: [0, 0] };
// Its art's measures and how many times over it is drawn. A boss entry's own body (270) is already at its full size.
export const artOf = (kind) => GUARDIAN_ART[kind] || MONSTER_ART[SHEET.kinds[kind]?.shape || kind];   // what its art was measured for
function measures(m) {
  const kind = m.kind || 'slime', own = GUARDIAN_ART[kind], art = artOf(kind) || NONE;
  return [MONSTERS[kind].boss?.body, art, own ? 1 : MONSTERS[kind].move === 'split' && !m.small ? SPLIT.scale : m.scale || 1];
}
// [front, back]: px from its middle toward its face, and away from it.
export function bodyOf(m) { const [set, art, k] = measures(m); return set || art.body.map((n) => n * k); }
// Where on it a blow from x (or from anywhere between x and x1) would land: it is as wide as it is drawn, whichever way it
// faces. less: px of its width already counted (a stab's line allows CHOP.hit.foot round its feet).
export const bodyAt = (m, x, x1 = x, less = 0) => {
  const [front, back] = bodyOf(m).map((n) => Math.max(0, n - less)), [left, right] = m.face ? [front, back] : [back, front];
  return Math.max(m.x - left, Math.min(m.x + right, Math.max(Math.min(x, x1), Math.min(Math.max(x, x1), m.x))));
};
// 296: how far (x, y) is from what of it hurts to touch, px: `reach` or less is a touch. A creature is touched round its
// middle; one drawn in art of its own (the guardians) along its whole body, from tail to jaws, and no deeper than before.
export const touchGap = (m, x, y, reach) => Math.hypot(x - (GUARDIAN_ART[m.kind] ? bodyAt(m, x, x, reach) : m.x), y - m.y);
// Its body as drawn, [left, top, right, bottom] on the map. Only as high as a blow reaches (BLOW_TOP), so a guardian's head
// is not struck by someone standing well behind it.
export function bodyBox(m) {
  const [, art, k] = measures(m), [front, back] = bodyOf(m), [left, right] = m.face ? [front, back] : [back, front], up = m.lift || 0;
  return [m.x - left, m.y - up - Math.min(BLOW_TOP, art.tall[1] * k), m.x + right, m.y - up - Math.min(BLOW_TOP, art.tall[0] * k)];
}
// Whether a blade's line [x0, y0, x1, y1, half] crosses its body (half: half the line's width).
export function touches(m, [x0, y0, x1, y1, pad]) {
  const [l, t, r, b] = bodyBox(m);
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[x0, x1 - x0, l - pad, r + pad], [y0, y1 - y0, t - pad, b + pad]]) {
    if (!d) { if (p < lo || p > hi) return false; continue; }
    const q = [(lo - p) / d, (hi - p) / d].sort((u, v) => u - v);
    from = Math.max(from, q[0]); to = Math.min(to, q[1]);
  }
  return from <= to;
}

// How far creature m moves this frame, [dx, dy] px, to stop standing inside the others: two creatures keep their two
// bodies' widths (CROWD.share of them) side by side and CROWD.deep of that one behind the other. A guardian makes room
// for nobody. Chasing you, a pack so spreads round you instead of piling into what looks like one.
const half = (m) => { const [a, b] = bodyOf(m), box = boxOf(m); return Math.max((a + b) / 2, (box.l + box.r) / 2); };   // a thin one's feet need as much
export function giveWay(m, others, dt) {
  if (m.boss) return [0, 0];
  let x = 0, y = 0;
  for (const o of others) {
    if (o === m) continue;
    const room = (half(m) + half(o)) * CROWD.share, dx = m.x - o.x, dy = (m.y - o.y) / CROWD.deep, d = Math.hypot(dx, dy);
    if (d >= room) continue;
    const a = d > 0.01 ? Math.atan2(dy, dx) : others.indexOf(m) * 2.4;   // on the very same spot: each its own way
    x += Math.cos(a) * (room - d); y += Math.sin(a) * (room - d) * CROWD.deep;
  }
  const far = Math.hypot(x, y), k = far ? Math.min(1, CROWD.speed * dt / far) : 0;
  return [x * k, y * k];
}
