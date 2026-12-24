// The Rootgnawer digs under, chases you as a mound and bursts up beneath you. The roots that hang in its lair hold up
// loose stone: cut one while it is close and what it held comes down, on you too if you stay.
import { emit } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, nearest, inside, mid, solidPx } from '../lairKit.js';
import { quake, shake } from '../animation.js';

defineLair('rootgnawer', {
  attack(F) {
    const m = F.m, M = F.D.move;
    m.bs = 'under'; F.own.dig = M.dig; hold(F, M.dig + M.warn + 1);
    emit('monster:dig', { x: m.x, y: m.y, kind: F.kind });
  },
  update(F, dt) {
    if (!(F.own.dig > 0)) return;
    const m = F.m, M = F.D.move, f = nearest(F.map, m.x, m.y), dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, go = Math.min(d, M.speed * dt);
    m.x += (dx / d) * go; m.y += (dy / d) * go;
    F.own.dig -= dt;
    if (d > 6 && F.own.dig > 0) return;
    if (solidPx(F.map, m.x, m.y - 2)) { F.own.dig = Math.max(F.own.dig, dt); return; }   // never up through a pillar
    F.own.dig = 0; m.bs = 'rise'; m.bt = M.warn;
    emit('monster:rise', { x: m.x, y: m.y, kind: F.kind });
    mark(F, { shape: { circle: [m.x, m.y, M.r] }, warn: M.warn, dmg: M.dmg, look: 'dust', land() {
      m.bs = undefined; m.still = 0.4; shake(3, 0.25);
      emit('monster:surface', { x: m.x, y: m.y, kind: F.kind });
    } });
  },
  use(F, p) {
    const P = F.D.piece, { x, y } = mid(p);
    emit('sfx', 'axe');
    mark(F, { shape: { circle: [x, y, P.r] }, warn: P.fall, dmg: P.hurt, type: 'environmental', look: 'stones', keep: true, land(k) {
      quake(x, y, P.r); shake(3, 0.3); emit('sfx', 'boom');
      if (inside(k.shape, F.m)) throwOpen(F, P.open);
    } });
    return true;
  },
  opened(F) { F.own.dig = 0; },
});
