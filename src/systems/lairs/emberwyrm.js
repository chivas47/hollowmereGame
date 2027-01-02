// The Ember Wyrm breathes a line of fire that goes on burning. A tipped cistern goes up in steam: it puts out the fires
// it reaches and brings the Wyrm down, for longest if it was drawing breath.
import { emit } from '../../core/events.js';
import { defineLair, mark, marks, throwOpen, hold, inside, lift, mid, dist } from '../lairKit.js';
import { burst } from '../animation.js';

const breath = (F) => marks.some((k) => k.F === F && k.look === 'fire' && !k.down);
defineLair('emberwyrm', {
  attack(F, f) {
    const m = F.m, M = F.D.move, a = Math.atan2(f.y - m.y, f.x - m.x);
    hold(F, M.warn + 0.3); m.face = f.x < m.x; emit('monster:aim', { x: m.x, y: m.y, map: F.map, kind: F.kind });
    const n = M.breaths || 1;   // 264: it forks: two lines either side of you, then three
    for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.62; mark(F, { shape: { line: [m.x, m.y, m.x + Math.cos(b) * M.length, m.y + Math.sin(b) * M.length, M.half] }, warn: M.warn, dmg: M.dmg, stay: M.burn, stayDmg: M.burnDmg, type: 'fire', look: 'fire', jet: true, land: () => { if (!i) emit('sfx', 'boom'); } }); }
  },
  use(F, p) {
    const P = F.D.piece, at = mid(p), caught = breath(F);
    emit('sfx', 'splash');
    for (const k of marks.filter((o) => o.F === F && o.look === 'fire' && o.down)) { const l = [...k.shape.line]; l[4] += P.r; if (inside({ line: l }, at)) lift(k); }
    burst(at.x, at.y, ['rgba(255,255,255,.7)', 'rgba(220,232,240,.6)'], 30, { speed: 90, up: 30, size: 3, life: 0.9, gravity: -20, drag: 2, shrink: true });
    mark(F, { shape: { circle: [at.x, at.y, P.r] }, stay: 0.7, look: 'steam', keep: true });
    if (dist(F.m, at) <= P.r) throwOpen(F, caught ? P.caught : P.open);
    return true;
  },
});
