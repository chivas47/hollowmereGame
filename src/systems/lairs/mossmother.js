// The Mossmother leaps at where you stand and leaves a slick of moss. Each sluice wheel drains the
// galleries' water across the room along its own rows, toward the wheel: it strips the moss off her and drags her to you.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { defineLair, mark, throwOpen, hold, later, nearest, inside } from '../lairKit.js';
import { slimes, hitMonster } from '../monsters.js';
import { shake } from '../animation.js';

const LIFT = 30;
function leap(F, f) {
    const m = F.m, M = F.D.move;
    F.own.leap = { from: [m.x, m.y], to: [f.x, f.y], t: 0 }; hold(F, M.warn + 0.4);
    emit('monster:windup', { x: m.x, y: m.y, kind: F.kind });
    mark(F, { shape: { circle: [f.x, f.y, M.r] }, warn: M.warn, dmg: M.dmg, look: 'shadow', land() {
      shake(3, 0.25); emit('sfx', 'splash');
      mark(F, { shape: { circle: [f.x, f.y, M.slickR] }, stay: M.slick, status: 'slimed', look: 'moss' });
    } });
}
defineLair('mossmother', {
  attack(F, f) { F.own.more = (F.D.move.leaps || 1) - 1; leap(F, f); },
  update(F, dt) {
    const L = F.own.leap, m = F.m;
    if (!L) return;
    const k = Math.min(1, (L.t += dt) / F.D.move.warn);
    m.x = L.from[0] + (L.to[0] - L.from[0]) * k; m.y = L.from[1] + (L.to[1] - L.from[1]) * k; m.lift = Math.sin(k * Math.PI) * LIFT;
    if (k >= 1) { m.lift = 0; F.own.leap = null; if (F.own.more-- > 0) later(F, 0.35, () => { const f = nearest(F.map, m.x, m.y); if (f) leap(F, f); }); }
  },
  use(F, p) {
    const P = F.D.piece, x = p.x * T + 8, y = p.y * T + 8, right = x > P.reach[1] / 2;   // the way the water runs: to the wheel
    emit('sfx', 'door');
    mark(F, { shape: { rect: [P.reach[0], y - P.half, P.reach[1], y + P.half] }, warn: P.gush, stay: P.flow, look: 'water', keep: true, right, land(k) {
      emit('sfx', 'splash');
      for (const o of [...slimes]) if (o !== F.m && inside(k.shape, o)) hitMonster(o, o.hp * P.wash, right ? 160 : -160, 0);
      if (inside(k.shape, F.m)) k.caught = throwOpen(F, P.open);
    }, during(k, dt) {
      const m = F.m, left = Math.abs(x - m.x) - P.stop;
      if (k.caught && left > 0) m.x += (right ? 1 : -1) * Math.min(left, P.pull * dt);
    } });
    return true;
  },
  opened(F) { F.own.leap = null; F.own.more = 0; },
});
