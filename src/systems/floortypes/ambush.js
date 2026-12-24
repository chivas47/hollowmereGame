// v380 (roadmap 121d; v376): a cursed chest. Quiet, the ladder in sight; opening the chest calls FLOORS.ambush.waves
// waves of the floor's creatures round it, and when the last falls it is a chest of riches, with more besides.
import { G, mapNow } from '../../core/game.js';
import { emit, changed, notify, retile } from '../../core/events.js';
import { r } from '../../render/pixel.js';
import { FLOORS, CURSED } from '../../data/floors.js';
import { kindsFor, pickKind, MONSTER_COUNT, MONSTERS } from '../../data/monsters.js';
import { MINE } from '../mine.js';
import { slimes, spawnFloor } from '../monsters.js';
import { placeChest } from '../treasure.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, along, openExits, giveLoot } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

const A = FLOORS.ambush;
function wave() {
  const st = state(), c = st.cursed, g = grid(), kinds = kindsFor('hollow', MINE.eff).filter((k) => MONSTERS[k].move !== 'mimic'), spots = [];
  g.forEach((row, y) => row.forEach((t, x) => { const d = Math.hypot(x - c.x, y - c.y); if (t === TILE.caveFloor && d >= 3 && d <= 7) spots.push([x, y]); }));
  st.foes = [];
  for (let i = 0, n = A.wave(MONSTER_COUNT(MINE.eff)); i < n && spots.length; i++) {
    const [x, y] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    const m = spawnFloor(pickKind(kinds, 'hollow', Math.random, MINE.floor), x, y, MINE.eff);
    m.ambush = true; m.alerted = true; st.foes.push(m);
  }
  if (!st.foes.length) turn();
}
function turn() {
  const st = state();
  if (!st.waves || st.waves > A.waves || st.foes.some((m) => slimes.includes(m))) return;
  if (st.waves < A.waves) { st.waves++; notify('More of them come!'); wave(); return; }
  st.waves = A.waves + 1;   // done
  const c = st.cursed;
  grid()[c.y][c.x] = TILE.caveFloor; placeChest(c.x, c.y);
  giveLoot();
  emit('sfx', 'levelup'); retile('mine', [[c.x, c.y]]);
  notify('The last of them falls, and the curse lifts. The chest is yours.');
  changed();
}
defineFloor('ambush', {
  layout({ g, spots, roll }) {
    if (spots.length < 3) return;
    const [cx, cy] = along(spots, 0.45, roll); g[cy][cx] = CURSED; state().cursed = { x: cx, y: cy };
    const [lx, ly] = along(spots, 0.85, roll); if (g[ly][lx] === TILE.caveFloor) openExits(lx, ly, roll);
  },
  onSlain: ({ ambush }) => { if (ambush) turn(); },
  update: () => { if (mapNow() === 'mine') turn(); },
  tiles: {
    [CURSED]: {
      use() { const st = state(); if (st.waves) return; notify('The lid creaks. Something stirs in the dark all round you!'); emit('sfx', 'boom'); st.waves = 1; st.foes = []; wave(); },
      prompt: () => (state().waves ? null : 'Open the cursed chest'),
    },
  },
  openGoal: true,
  goal: () => { const st = state(); return st.waves > A.waves ? 'Curse lifted. Take the ladder.' : st.waves ? `Survive! Wave ${st.waves} of ${A.waves}, ${st.foes.filter((m) => slimes.includes(m)).length} left` : A.goal; },
  icon: (c, x, y) => { r(c, x - 3, y - 2, 6, 4, '#7a2a6a'); r(c, x - 3, y - 2, 6, 1, '#b04aa0'); r(c, x, y - 1, 1, 1, '#ffd98a'); },   // the cursed chest
});
