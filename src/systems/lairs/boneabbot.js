// The Bone Abbot splits the floor toward you in three lines, and the dead you fell get up again once. A lit vigil candle
// breaks its ward if it comes into the light, scorches the dead, and whoever falls in the light stays down.
import { emit } from '../../core/events.js';
import { T } from '../../core/constants.js';
import { hasTag, statAt } from '../../data/monsters.js';
import { defineLair, mark, marks, throwOpen, hold, volley, inside, lift, mid } from '../lairKit.js';
import { slimes, hitMonster, rise } from '../monsters.js';

const lights = (F) => marks.filter((k) => k.F === F && k.look === 'light');
defineLair('boneabbot', {
  attack(F, f) {
    const m = F.m, M = F.D.move, a = Math.atan2(f.y - m.y, f.x - m.x), n = M.lines || 3, fans = M.fans || 1;
    hold(F, M.cast + (fans - 1) * 0.9); emit('monster:windup', { x: m.x, y: m.y, kind: F.kind });
    volley(F, fans, 0.9, (fan) => {   // 264: the second fan comes up between the lines of the first
      for (let i = 0; i < n - fan; i++) {
        const off = i - (n - fan - 1) / 2, b = a + off * M.spread;
        mark(F, { shape: { line: [m.x, m.y, m.x + Math.cos(b) * M.length, m.y + Math.sin(b) * M.length, M.half] }, warn: M.warn + Math.abs(off) * 0.12, dmg: M.dmg, stay: 0.25, look: 'bone', land: () => emit('sfx', 'shellCrack') });
      }
    });
  },
  slain(F, ev) {
    if (!hasTag(ev.kind, 'undead')) return;
    const risen = (F.own.risen ||= []), again = risen.findIndex((o) => !slimes.includes(o));
    if (again >= 0) { risen.splice(again, 1); return; }   // the dead get up once
    if (lights(F).some((k) => inside(k.shape, ev))) return;
    mark(F, { shape: { circle: [ev.x, ev.y, 7] }, warn: F.D.move.again, look: 'bones', keep: true, land(k) {
      if (lights(F).some((l) => inside(l.shape, ev)) || !slimes.includes(F.m)) return;
      risen.push(...(rise(F.map, [[ev.kind, Math.floor(ev.x / T), Math.floor(ev.y / T)]], [Math.floor(F.m.x / T), Math.floor(F.m.y / T)]) || []));
      emit('monster:rise', { x: ev.x, y: ev.y, kind: ev.kind });
    } });
  },
  use(F, p) {
    const P = F.D.piece, { x, y } = mid(p);
    emit('sfx', 'chime');
    let beat = 0;
    mark(F, { shape: { circle: [x, y, P.r] }, stay: P.burns, look: 'light', keep: true, during(k, dt) {
      if (inside(k.shape, F.m) && throwOpen(F, P.open)) { lift(k); return; }   // the ward breaks, and puts the candle out with it
      if ((beat -= dt) > 0) return;
      beat = 1;
      for (const o of [...slimes]) if (o !== F.m && hasTag(o.kind, 'undead') && inside(k.shape, o)) hitMonster(o, statAt(o.kind, 'hp', o.floor || 1) * P.scorch);
    } });
    return true;
  },
});
