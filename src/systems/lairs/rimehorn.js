// The Rimehorn stamps and ice falls from the roof, one on you and the rest about. Its hide cracks only when its own rush
// carries it into a pillar still hung with icicles.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { defineLair, mark, throwOpen, hold, volley, nearest, spend, ready, mid, dist, solidPx } from '../lairKit.js';
import { burst, shake } from '../animation.js';

const ICE = ['#e8f4ff', '#b8d8f0', '#88b0d8'];
defineLair('rimehorn', {
  attack(F) {
    const n = F.D.move.stamps || 1;
    hold(F, F.D.move.stamp + (n - 1) * 1.1);
    volley(F, n, 1.1, () => { const f = nearest(F.map, F.m.x, F.m.y); if (f) this.stamp(F, f); });
  },
  stamp(F, f) {
    const m = F.m, M = F.D.move, spots = [[f.x, f.y]];
    emit('monster:stomp', { x: m.x, y: m.y, map: F.map, kind: F.kind }); emit('sfx', 'boom'); shake(2, 0.4);
    for (let i = 0; i < 40 && spots.length < M.falls; i++) {
      const x = f.x + (Math.random() - 0.5) * 2 * M.near * T, y = f.y + (Math.random() - 0.5) * 2 * M.near * T;
      if (!solidPx(F.map, x, y) && spots.every(([a, b]) => Math.hypot(a - x, b - y) > M.r * 1.6)) spots.push([x, y]);
    }
    spots.forEach(([x, y], i) => mark(F, { shape: { circle: [x, y, M.r] }, warn: M.warn + i * 0.12, dmg: M.dmg, type: 'frost', look: 'ice',
      land: () => { burst(x, y, ICE, 10, { speed: 55, up: 35, size: 2, life: 0.4, shrink: true }); emit('sfx', 'shellCrack'); } }));
  },
  bump(F, at) {
    const P = F.D.piece, p = F.pieces.filter(ready).sort((a, b) => dist(mid(a), at) - dist(mid(b), at))[0];
    if (!p || dist(mid(p), at) > P.reach || !throwOpen(F, P.open)) return;
    const { x, y } = mid(p);
    burst(x, y - 10, ICE, 26, { speed: 85, up: 30, size: 3, life: 0.7, shrink: true });
    spend(F, p); emit('sfx', 'boom'); emit('sfx', 'shellCrack');
  },
});
