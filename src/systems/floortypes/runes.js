// v380 (roadmap 121d; v378): a rune floor. `count` runes spread across the floor light as you step onto them (not
// while you stand there) and fade after `lasts` seconds; all lit at once opens the way down by the last, with a chest.
import { mapNow } from '../../core/game.js';
import { emit, changed, notify, retile } from '../../core/events.js';
import { r } from '../../render/pixel.js';
import { FLOORS, RUNE } from '../../data/floors.js';
import { playerTile, mover } from '../world.js';
import { everyoneOn } from '../partner.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, along, finish } from '../floorKit.js';

const U = FLOORS.runes;
defineFloor('runes', {
  layout({ g, spots, roll }) {
    if (spots.length < U.count * 2) return;
    const chosen = [along(spots, 0.6, roll)];
    while (chosen.length < U.count) {   // spread out: each the farthest of a few tries from those already chosen
      let best = null;
      for (let i = 0; i < 12; i++) {
        const s = spots[Math.floor(roll() * spots.length)], far = Math.min(...chosen.map(([x, y]) => Math.abs(x - s[0]) + Math.abs(y - s[1])));
        if (!best || far > best[1]) best = [s, far];
      }
      chosen.push(best[0]);
    }
    state().runes = chosen.map(([x, y]) => { g[y][x] = RUNE.off; return { x, y, lit: 0 }; });
  },
  update(dt) {
    const st = state(), runes = st.runes;
    if (!runes?.length || st.done || mapNow() !== 'mine') return;
    const g = grid(), steps = [], redraw = [], on = (st.on ||= {});
    everyoneOn('mine', () => { const p = playerTile(), at = `${p.tx},${p.ty}`; if (on[mover()] !== at) steps.push(at); on[mover()] = at; });   // 449: either farmer's step lights one
    for (const u of runes) {
      if (u.lit > 0 && (u.lit -= dt) <= 0) { u.lit = 0; g[u.y][u.x] = RUNE.off; redraw.push([u.x, u.y]); notify('A rune fades and goes dark.'); }
      if (!u.lit && steps.includes(`${u.x},${u.y}`)) { st.last = u; u.lit = U.lasts; g[u.y][u.x] = RUNE.on; redraw.push([u.x, u.y]); emit('sfx', 'chime'); }
    }
    if (runes.every((u) => u.lit > 0)) {
      st.done = true;
      const last = st.last || runes[0];
      finish(last.x, last.y, 'Every rune blazes at once. The floor opens onto a ladder down!');
      return;
    }
    if (redraw.length) { retile('mine', redraw); changed(); }
  },
  ready: () => (state().runes?.length || 0) >= U.count,
  goal: () => { const runes = state().runes || [], lit = runes.filter((u) => u.lit > 0); return lit.length ? `${lit.length} of ${runes.length} lit. First fades in ${Math.ceil(Math.min(...lit.map((u) => u.lit)))} s.` : `Light every rune: 0 of ${runes.length} lit.`; },
  icon: (c, x, y) => { r(c, x, y - 3, 1, 6, '#9fe8f0'); r(c, x - 3, y, 7, 1, '#9fe8f0'); r(c, x - 1, y - 1, 3, 3, '#9fe8f0'); },   // a rune
});
