// The Tomb King's judgement: spears of sand along your whole row and column at once, stopped only by a column. The spear
// plates in the floor are the tomb's own traps, and will take its King as soon as you.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { defineLair, mark, throwOpen, hold, inside, mid, solidPx } from '../lairKit.js';
import { burst, shake } from '../animation.js';

const SAND = ['#e8c870', '#d9c39a', '#b8955e'];
const run = (F, x, y, dx, dy) => { let n = 0; while (n < 60 * T && !solidPx(F.map, x + dx * n, y + dy * n)) n += 4; return n; };
defineLair('tombking', {
  attack(F, f) {
    const m = F.m, M = F.D.move, x = f.x, y = f.y - 2, land = () => emit('sfx', 'shellClang');
    hold(F, M.cast); emit('monster:windup', { x: m.x, y: m.y, kind: F.kind });
    mark(F, { shape: { rect: [x - run(F, x, y, -1, 0), y - M.half, x + run(F, x, y, 1, 0), y + M.half] }, warn: M.warn, dmg: M.dmg, stay: 0.25, look: 'spears', land });
    mark(F, { shape: { rect: [x - M.half, y - run(F, x, y, 0, -1), x + M.half, y + run(F, x, y, 0, 1)] }, warn: M.warn, dmg: M.dmg, stay: 0.25, look: 'spears', land });
  },
  step(F, p) {
    const P = F.D.piece, { x, y } = mid(p);
    emit('sfx', 'door');
    mark(F, { shape: { circle: [x, y, P.r] }, warn: P.spring, dmg: P.hurt, type: 'environmental', stay: 0.35, look: 'spears', keep: true, land(k) {
      shake(2, 0.2); emit('sfx', 'shellClang'); burst(x, y, SAND, 14, { speed: 60, up: 40, size: 2, life: 0.4, shrink: true });
      if (inside(k.shape, F.m)) throwOpen(F, P.open);
    } });
    return true;
  },
});
