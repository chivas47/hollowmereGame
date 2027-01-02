// The Gravewarden opens graves under your feet, three in a row. The chains of its own binding still run from two winches to
// the seal in the middle of the apse: haul on one, then on the other before the first slips, and they drag it there.
import { emit } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, volley, nearest, mid, dist, lift, isOpen } from '../lairKit.js';
import { burst } from '../animation.js';
import { wayTo } from '../chase.js';
import { blocked, boxOf } from '../world.js';
import { IMPACT } from '../../data/animation.js';

// A chain from winch p to it, wherever it goes, for `stay` seconds.
function chainOn(F, p, stay) {
  const at = mid(p), line = () => [at.x, at.y, F.m.x + Math.sign(at.x - F.m.x) * 9, F.m.y, 2];
  return mark(F, { shape: { line: line() }, stay, look: 'chain', keep: true, during(k) { k.shape.line = line(); } });
}
function loose(F) { if (F.own.chain) lift(F.own.chain.k); F.own.chain = null; }
// Drags it `left` px of the way to the seal, round what stands between (systems/chase.js); false once that is done.
function pull(F, D, dt) {
  const m = F.m, { seal, pull: speed } = F.D.piece, d = Math.hypot(seal.x - m.x, seal.y - m.y), go = Math.min(d, D.left, speed * dt);
  if (go < 0.5 && (d < 1 || D.left < 0.5)) return false;
  const [ux, uy] = wayTo(F.map, m, seal), x = m.x + ux * go, y = m.y + uy * go, free = (a, b) => !blocked(a, b, boxOf(m), F.map);
  D.left -= go; D.t -= dt;
  if (free(x, m.y)) m.x = x;
  if (free(m.x, y)) m.y = y;
  return D.t > 0;
}
defineLair('gravewarden', {
  attack(F) {
    const m = F.m, M = F.D.move;
    hold(F, M.cast); emit('monster:windup', { x: m.x, y: m.y, map: F.map, kind: F.kind });
    const open = (x, y) => mark(F, { shape: { circle: [x, y, M.r] }, warn: M.warn, dmg: M.dmg, stay: 0.5, look: 'grave', land: (k) => { burst(k.shape.circle[0], k.shape.circle[1], IMPACT.dirt, 12, { speed: 40, up: 50, size: 2, life: 0.5, shrink: true }); emit('sfx', 'burrowRise'); } });
    volley(F, M.graves, M.apart, () => {
      const f = nearest(F.map, m.x, m.y);
      if (!f) return;
      open(f.x, f.y);
      if (M.flank) { const a = Math.atan2(f.y - m.y, f.x - m.x) + Math.PI / 2; for (const s of [-1, 1]) open(f.x + Math.cos(a) * M.flank * s, f.y + Math.sin(a) * M.flank * s); }   // 264: and either side of you
    });
  },
  // 358: a winch on either side of the seal. The first hauled puts a chain on it and drags it part of the way; the other,
  // before that chain slips, drags it onto the seal and binds it there.
  update(F, dt) {
    const C = F.own.chain, D = F.own.drag;
    if (D && !pull(F, D, dt)) F.own.drag = null;
    if (C && (C.t -= dt) <= 0) { loose(F); C.p.rest = F.D.piece.slip; emit('sfx', 'shellClang'); }
  },
  use(F, p) {
    const P = F.D.piece, C = F.own.chain, m = F.m;
    emit('sfx', 'shellClang');
    if (!C) {
      if (isOpen(F)) return false;
      F.own.chain = { p, t: P.grip, k: chainOn(F, p, P.grip) };
      F.own.drag = { left: dist(m, P.seal) * P.first, t: 1.2 };
      hold(F, 0.5);
      return true;
    }
    if (!throwOpen(F, P.open)) return false;
    F.own.drag = { left: Infinity, t: 2 };
    for (const q of F.pieces) { q.rest = P.rest; chainOn(F, q, P.open); }
    return true;
  },
  opened(F) { loose(F); },
});
