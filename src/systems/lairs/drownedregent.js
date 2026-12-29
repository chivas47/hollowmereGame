// The Drowned Regent calls a wall of water across the hall with one gap in it. 357: one great
// bell stands at the far end, and the tide rises there, so the way to it is through the gap. Rung while the water rolls it
// breaks the tide, and the Regent with it wherever it stands; otherwise the Regent is only thrown by it from close by.
import { emit, notify } from '../../core/events.js';
import { defineLair, mark, marks, throwOpen, hold, volley, roomOf, liftAll, mid, dist } from '../lairKit.js';
import { ring } from '../animation.js';

const tide = (F, rolling) => marks.some((k) => k.F === F && k.look === 'tide' && k.down === rolling);
defineLair('drownedregent', {
  attack(F, f) {
    const M = F.D.move, box = roomOf(F.map).box, half = (box[0] + box[2]) / 2, bell = F.pieces[0], far = bell ? mid(bell).x < half : f.x > half;   // from the bell's end (from the far side of you, where there is none), and the next from the other
    volley(F, M.walls || 1, 2.8, (i) => this.wall(F, i % 2 ? !far : far));
  },
  wall(F, right) {
    const M = F.D.move, { rows: room, box: [x0, y0, x1, y1], wide } = roomOf(F.map);   // 295: every floor of the hall, the landing by the ladder too
    const mids = [wide[0] + M.gap, wide[1] - M.gap], gy = mids[0] + Math.random() * (mids[1] - mids[0]);
    hold(F, 0.8); emit('sfx', 'thunder');
    for (const [a, b] of [[y0, gy - M.gap / 2], [gy + M.gap / 2, y1]]) mark(F, { shape: { rect: [x0, a, x1, b], room }, warn: M.warn, look: 'tide', land() {
      emit('sfx', 'splash');
      mark(F, { shape: { rect: right ? [x0, a, x0 + M.deep, b] : [x1 - M.deep, a, x1, b], room }, stay: (x1 - x0 - M.deep) / M.speed, stayDmg: M.dmg, type: 'frost', look: 'tide', right,
        during(k, dt) { const s = (right ? 1 : -1) * M.speed * dt; k.shape.rect[0] += s; k.shape.rect[2] += s; } });
    } });
  },
  use(F, p) {
    const P = F.D.piece, at = mid(p), up = tide(F, true);
    emit('sfx', 'chime'); ring(at.x, at.y - 6, '#8ae0d0', up ? 160 : P.r, 0.6);
    if (up) { throwOpen(F, P.broken); return true; }
    if (dist(F.m, at) <= P.r) { throwOpen(F, P.open); return true; }
    notify(tide(F, false) ? 'The bell is full of water. Ring it once the tide has left it and is on its way down the hall.' : 'The bell tolls, dull with water. The Regent is too far off to feel it, and there is no tide to break.');
    return false;
  },
  opened(F) { liftAll(F, (k) => k.look === 'tide'); },
});
