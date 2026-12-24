// The Prism Golem gathers light, follows you with it, then looses it in a beam. Anything solid stops the beam; a clear
// crystal bends it back, and the golem's sheen (data/statuses.js prismsheen) fails while it stands open.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { defineLair, mark, throwOpen, hold, spend, ready, mid, solidPx } from '../lairKit.js';
import { apply, remove } from '../status/index.js';
import { burst, shake } from '../animation.js';

const LIGHT = ['#ffffff', '#f0e8ff', '#b8a8e8', '#ffd0f0'];
// The beam from the golem toward (tx, ty): its line, and the tile that stopped it.
function beam(F, tx, ty) {
  const { x, y } = F.m, M = F.D.move, d = Math.hypot(tx - x, ty - y) || 1, ux = (tx - x) / d, uy = (ty - y) / d;
  let n = 0;
  while (n < M.length && !solidPx(F.map, x + ux * n, y + uy * n)) n += 2;
  return { line: [x, y, x + ux * n, y + uy * n, M.half], end: [Math.floor((x + ux * n) / T), Math.floor((y + uy * n) / T)] };
}
defineLair('prismgolem', {
  attack(F, f) {
    const m = F.m, M = F.D.move;
    hold(F, M.warn + 0.4); emit('monster:aim', { x: m.x, y: m.y, kind: F.kind });
    const at = beam(F, f.x, f.y);
    F.own.aim = { f, end: at.end, k: mark(F, { shape: { line: at.line }, warn: M.warn, dmg: M.dmg, type: 'arcane', stay: 0.25, look: 'beam', land() {
      const [x, y] = F.own.aim.end, p = F.pieces.find((q) => q.x === x && q.y === y && ready(q));
      F.own.aim = null; shake(2, 0.2); emit('sfx', 'crit');
      if (!p) return;
      const c = mid(p);
      burst(c.x, c.y - 8, LIGHT, 24, { speed: 90, up: 30, size: 2, life: 0.6, shrink: true });
      spend(F, p); throwOpen(F, F.D.piece.open);
    } }) };
  },
  update(F) {
    const A = F.own.aim;
    if (!A || A.k.t <= F.D.move.lock) return;   // the last moment it no longer follows you
    const at = beam(F, A.f.x, A.f.y); A.k.shape.line = at.line; A.end = at.end; F.m.face = A.f.x < F.m.x;
  },
  opened(F) { F.own.aim = null; remove(F.m, 'prismsheen'); },
  closed(F) { apply(F.m, 'prismsheen', { source: 'innate' }); },
});
