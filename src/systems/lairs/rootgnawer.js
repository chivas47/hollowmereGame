// The Rootgnawer digs under, chases you as a mound and bursts up beneath you. The roots that hang in its lair hold up
// loose stone: cut one while it is close and what it held comes down, on you too if you stay. 355: they hang nowhere for
// long: each time it comes up to stay it shakes another down close by, and one that was cut is gone.
import { emit } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, later, nearest, inside, letDown, mid, solidPx } from '../lairKit.js';
import { burst, quake, shake } from '../animation.js';

function dive(F, secs) {
  const m = F.m, M = F.D.move;
  m.bs = 'under'; F.own.dig = secs; hold(F, secs + M.warn + 1);
  emit('monster:dig', { x: m.x, y: m.y, map: F.map, kind: F.kind });
}
// 264: stones shaken out of the roof about the place it came up.
function shed(F, x, y) {
  const M = F.D.move, turn = Math.random() * Math.PI * 2;
  for (let i = 0; i < (M.loose || 0); i++) {
    const a = turn + (i / M.loose) * Math.PI * 2, sx = x + Math.cos(a) * 42, sy = y + Math.sin(a) * 34;
    if (!solidPx(F.map, sx, sy)) mark(F, { shape: { circle: [sx, sy, 12] }, warn: 0.9, dmg: 0.6, type: 'environmental', look: 'stones', land: () => { quake(sx, sy, 12); emit('sfx', 'shellCrack'); } });
  }
}
// 355: a root comes down out of the roof near where it stands.
function hang(F, x, y) {
  const p = letDown(F, x, y);
  if (!p) return;
  const at = mid(p);
  burst(at.x, at.y + 4, F.mood.stuff, 14, { speed: 45, up: 35, size: 2, life: 0.6, shrink: true }); emit('sfx', 'burrowRise');
}
defineLair('rootgnawer', {
  attack(F) { F.own.more = (F.D.move.digs || 1) - 1; dive(F, F.D.move.dig); },
  update(F, dt) {
    if (F.m.bs === 'rise') F.m.bt = Math.max(0, F.m.bt - dt);   // 419: its mound shakes and splits as it comes
    if (!(F.own.dig > 0)) return;
    const m = F.m, M = F.D.move, f = nearest(F.map, m.x, m.y), dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1, go = Math.min(d, M.speed * dt);
    m.x += (dx / d) * go; m.y += (dy / d) * go;
    F.own.dig -= dt;
    if (d > 6 && F.own.dig > 0) return;
    if (solidPx(F.map, m.x, m.y - 2)) { F.own.dig = Math.max(F.own.dig, dt); return; }   // never up through a pillar
    F.own.dig = 0; m.bs = 'rise'; m.bt = M.warn;
    emit('monster:rise', { x: m.x, y: m.y, map: F.map, kind: F.kind });
    mark(F, { shape: { circle: [m.x, m.y, M.r] }, warn: M.warn, dmg: M.dmg, look: 'dust', land() {
      m.bs = undefined; m.still = 0.4; shake(3, 0.25);
      emit('monster:surface', { x: m.x, y: m.y, map: F.map, kind: F.kind }); shed(F, m.x, m.y);
      if (F.own.more-- > 0) { hold(F, 0.8); later(F, 0.6, () => dive(F, M.dig * 0.6)); }
      else hang(F, m.x, m.y);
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
  opened(F) { F.own.dig = F.own.more = 0; },
});
