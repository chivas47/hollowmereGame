// The Thornback sows briar behind its rushes and shakes its thorns off in a ring (shots, which a sword's block sends
// back). A wasp nest knocked down stings whoever stays by it: the Thornback (they
// go into its bristles after it, and leave you be), or you.
import { emit } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, later, volley, inside, lift, mid } from '../lairKit.js';
import { shots } from '../monsters.js';
import { shake } from '../animation.js';

defineLair('thornback', {
  attack(F) {
    const m = F.m, M = F.D.move;
    const n = M.rings || 1; hold(F, M.warn + 0.3 + (n - 1) * 0.6); emit('monster:windup', { x: m.x, y: m.y, map: F.map, kind: F.kind }); shake(1, M.warn);
    mark(F, { shape: { circle: [m.x, m.y, 26] }, warn: M.warn, look: 'dust' });
    const first = Math.random() * Math.PI;
    later(F, M.warn, () => volley(F, n, 0.6, (k) => {
      const turn = first + (k * Math.PI) / M.thorns;   // 264: each ring comes through the gaps of the last
      for (let i = 0; i < M.thorns; i++) { const a = turn + (i / M.thorns) * Math.PI * 2; shots.push({ map: F.map, x: m.x, y: m.y - 8, vx: Math.cos(a) * M.speed, vy: Math.sin(a) * M.speed, t: M.life, dmg: m.dmg * M.dmg, color: '#8a9a4a', back: false, owner: m }); }
      emit('monster:spit', { x: m.x, y: m.y, map: F.map });
    }));
  },
  update(F, dt) {   // the briar it sows as it rushes
    const m = F.m, M = F.D.move;
    if (m.cs !== 'charge') { F.own.sow = 0; return; }
    if ((F.own.sow = (F.own.sow || 0) - dt) > 0) return;
    F.own.sow = M.sow;
    mark(F, { shape: { circle: [m.x, m.y, M.briarR] }, warn: 0.5, stay: M.briar, stayDmg: M.briarDmg, status: 'thorned', look: 'briar' });
  },
  use(F, p) {
    const P = F.D.piece, { x, y } = mid(p);
    emit('sfx', 'bugAlert');
    mark(F, { shape: { circle: [x, y, P.r] }, warn: P.grace, stay: P.swarm, stayDmg: P.sting, look: 'wasps', keep: true, during(k) { if (inside(k.shape, F.m) && throwOpen(F, P.open)) lift(k); } });
    return true;
  },
});
