// The Drowned Regent calls a wall of water across the hall with one gap in it. A drowned bell rung while the tide is up
// breaks the tide, and the Regent with it wherever it stands; otherwise it is only thrown by a bell close by.
import { emit, notify } from '../../core/events.js';
import { defineLair, mark, marks, throwOpen, hold, volley, liftAll, mid, dist } from '../lairKit.js';
import { ring } from '../animation.js';

const tide = (F) => marks.some((k) => k.F === F && k.look === 'tide');
defineLair('drownedregent', {
  attack(F, f) {
    const M = F.D.move, far = f.x > (M.hall[0] + M.hall[2]) / 2;   // it comes from the far side of you, and the next from the other
    volley(F, M.walls || 1, 2.8, (i) => this.wall(F, i % 2 ? !far : far));
  },
  wall(F, right) {
    const M = F.D.move, [x0, y0, x1, y1] = M.hall;
    const mids = [y0 + M.gap, y1 - M.gap], gy = mids[0] + Math.random() * (mids[1] - mids[0]);
    hold(F, 0.8); emit('sfx', 'thunder');
    for (const [a, b] of [[y0, gy - M.gap / 2], [gy + M.gap / 2, y1]]) mark(F, { shape: { rect: [x0, a, x1, b] }, warn: M.warn, look: 'tide', land() {
      emit('sfx', 'splash');
      mark(F, { shape: { rect: right ? [x0, a, x0 + M.deep, b] : [x1 - M.deep, a, x1, b] }, stay: (x1 - x0 - M.deep) / M.speed, stayDmg: M.dmg, type: 'frost', look: 'tide', right,
        during(k, dt) { const s = (right ? 1 : -1) * M.speed * dt; k.shape.rect[0] += s; k.shape.rect[2] += s; } });
    } });
    // 295: the floor beside the hall (the landing by the ladder): the same wave, as it passes there. No gap reaches it.
    for (const [a, b, c, d] of M.nooks) mark(F, { shape: { rect: [a, b, c, d] }, warn: M.warn, look: 'tide', land() {
      let x = right ? x0 : x1 - M.deep;
      if (right) x = Math.min(x, a);
      const past = right ? c - x : x + M.deep - a, front = () => { const l = Math.max(a, x), r = Math.min(c, x + M.deep); return l < r ? [l, b, r, d] : [0, 0, 0, 0]; };
      mark(F, { shape: { rect: front() }, stay: past / M.speed, stayDmg: M.dmg, type: 'frost', look: 'tide', right, during(k, dt) { x += (right ? 1 : -1) * M.speed * dt; k.shape.rect = front(); } });
    } });
  },
  use(F, p) {
    const P = F.D.piece, at = mid(p), up = tide(F);
    emit('sfx', 'chime'); ring(at.x, at.y - 6, '#8ae0d0', up ? 160 : P.r, 0.6);
    if (up) { throwOpen(F, P.broken); return true; }
    if (dist(F.m, at) <= P.r) { throwOpen(F, P.open); return true; }
    notify('The bell tolls, dull with water. The Regent is too far off to feel it, and there is no tide to break.');
    return false;
  },
  opened(F) { liftAll(F, (k) => k.look === 'tide'); },
});
