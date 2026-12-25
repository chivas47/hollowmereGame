// The Gravewarden opens graves under your feet, three in a row. The chains of its own binding still lie under the seal in
// the middle of the apse: haul on any winch while it stands there and they take hold of it.
import { emit, notify } from '../../core/events.js';
import { defineLair, mark, throwOpen, hold, volley, nearest, mid, dist } from '../lairKit.js';
import { burst } from '../animation.js';
import { IMPACT } from '../../data/animation.js';

defineLair('gravewarden', {
  attack(F) {
    const m = F.m, M = F.D.move;
    hold(F, M.cast); emit('monster:windup', { x: m.x, y: m.y, kind: F.kind });
    const open = (x, y) => mark(F, { shape: { circle: [x, y, M.r] }, warn: M.warn, dmg: M.dmg, stay: 0.5, look: 'grave', land: (k) => { burst(k.shape.circle[0], k.shape.circle[1], IMPACT.dirt, 12, { speed: 40, up: 50, size: 2, life: 0.5, shrink: true }); emit('sfx', 'burrowRise'); } });
    volley(F, M.graves, M.apart, () => {
      const f = nearest(F.map, m.x, m.y);
      if (!f) return;
      open(f.x, f.y);
      if (M.flank) { const a = Math.atan2(f.y - m.y, f.x - m.x) + Math.PI / 2; for (const s of [-1, 1]) open(f.x + Math.cos(a) * M.flank * s, f.y + Math.sin(a) * M.flank * s); }   // 264: and either side of you
    });
  },
  use(F, p) {
    const P = F.D.piece;
    emit('sfx', 'shellClang');
    if (dist(F.m, P.seal) > P.seal.r || !throwOpen(F, P.open)) { notify('The chains drag across an empty seal. It has to be standing on it.'); return false; }
    for (const q of F.pieces) { const at = mid(q); mark(F, { shape: { line: [at.x, at.y, F.m.x + Math.sign(at.x - F.m.x) * 9, F.m.y, 2] }, stay: P.open, look: 'chain', keep: true }); }
    return true;
  },
});
