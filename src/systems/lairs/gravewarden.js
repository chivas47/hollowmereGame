// The Gravewarden opens graves under your feet, three in a row. The chains of its own binding still lie under the seal in
// the middle of the apse: haul on any winch while it stands there and they take hold of it.
import { emit, notify } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, later, nearest, mid, dist } from '../lairKit.js';
import { burst } from '../animation.js';
import { IMPACT } from '../../data/animation.js';

defineLair('gravewarden', {
  attack(F) {
    const m = F.m, M = F.D.move;
    hold(F, M.cast); emit('monster:windup', { x: m.x, y: m.y, kind: F.kind });
    const grave = () => {
      const f = nearest(F.map, m.x, m.y);
      if (f) mark(F, { shape: { circle: [f.x, f.y, M.r] }, warn: M.warn, dmg: M.dmg, stay: 0.5, look: 'grave', land: (k) => { burst(k.shape.circle[0], k.shape.circle[1], IMPACT.dirt, 12, { speed: 40, up: 50, size: 2, life: 0.5, shrink: true }); emit('sfx', 'burrowRise'); } });
    };
    grave();
    for (let i = 1; i < M.graves; i++) later(F, i * M.apart, grave);
  },
  use(F, p) {
    const P = F.D.piece;
    emit('sfx', 'shellClang');
    if (dist(F.m, P.seal) > P.seal.r || !throwOpen(F, P.open)) { notify('The chains drag across an empty seal. It has to be standing on it.'); return false; }
    for (const q of F.pieces) { const at = mid(q); mark(F, { shape: { line: [at.x, at.y, F.m.x, F.m.y, 2] }, stay: P.open, look: 'chain', keep: true }); }
    return true;
  },
});
