// The Mossmother leaps at where you stand and leaves a slick of moss. Each sluice wheel drains the
// galleries' water across the room along its own rows, toward the wheel: it strips the moss off her and drags her to you.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { defineLair, mark, throwOpen, hold, later, nearest, inside } from '../lairKit.js';
import { creaturesOn, hitMonster } from '../monsters.js';
import { blocked, CREATURE_BOX } from '../world.js';
import { sizeOf } from '../../data/maps.js';
import { shake } from '../animation.js';

const LIFT = 30;
// 268: where the current leaves her: `stop` px short of the wheel at x, or the first open floor back from there, never in a
// pool. Nearer than that already, she stays, if she is not in one (caught in the middle of a leap).
function landing(F, x, right) {
  const m = F.m, away = right ? -1 : 1, near = Math.abs(x - m.x) <= F.D.piece.stop;
  let at = near ? m.x : x + away * F.D.piece.stop;
  while (blocked(at, m.y, CREATURE_BOX, F.map) && at > T && at < sizeOf(F.map).w * T - T) at += away * 2;
  return at;
}
function leap(F, f) {
    const m = F.m, M = F.D.move;
    m.face = f.x < m.x; m.leap = 0;   // 284: how far through it she is (render/guardianArt.js), 1 as she lies where she landed
    F.own.leap = { from: [m.x, m.y], to: [f.x, f.y], t: 0 }; hold(F, M.warn + 0.4);
    emit('monster:windup', { x: m.x, y: m.y, map: F.map, kind: F.kind });
    mark(F, { shape: { circle: [f.x, f.y, M.r] }, warn: M.warn, dmg: M.dmg, look: 'shadow', land() {
      shake(3, 0.25); emit('sfx', 'splash');
      mark(F, { shape: { circle: [f.x, f.y, M.slickR] }, stay: M.slick, status: 'slimed', look: 'moss' });
    } });
}
defineLair('mossmother', {
  attack(F, f) { F.own.more = (F.D.move.leaps || 1) - 1; leap(F, f); },
  update(F, dt) {
    const L = F.own.leap, m = F.m;
    if (!L) { if (!(m.still > 0)) m.leap = undefined; return; }
    const k = m.leap = Math.min(1, (L.t += dt) / F.D.move.warn);
    m.x = L.from[0] + (L.to[0] - L.from[0]) * k; m.y = L.from[1] + (L.to[1] - L.from[1]) * k; m.lift = Math.sin(k * Math.PI) * LIFT;
    if (k >= 1) { m.lift = 0; F.own.leap = null; if (F.own.more-- > 0) later(F, 0.35, () => { const f = nearest(F.map, m.x, m.y); if (f) leap(F, f); }); }
  },
  use(F, p) {
    const P = F.D.piece, x = p.x * T + 8, y = p.y * T + 8, right = x > P.reach[1] / 2;   // the way the water runs: to the wheel
    emit('sfx', 'door');
    mark(F, { shape: { rect: [P.reach[0], y - P.half, P.reach[1], y + P.half] }, warn: P.gush, stay: P.flow, look: 'water', keep: true, right, land(k) {
      emit('sfx', 'splash');
      for (const o of creaturesOn(F.map)) if (o !== F.m && inside(k.shape, o)) hitMonster(o, o.hp * P.wash, right ? 160 : -160, 0);
      if (inside(k.shape, F.m) && throwOpen(F, P.open)) k.to = landing(F, x, right);
    }, during(k, dt) {
      if (k.to === undefined) return;
      const left = k.to - F.m.x; F.m.x += Math.sign(left) * Math.min(Math.abs(left), P.pull * dt);
    } });
    return true;
  },
  opened(F) { F.own.leap = null; F.m.leap = undefined; F.own.more = 0; },
});
