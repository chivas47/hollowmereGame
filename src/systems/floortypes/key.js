// v380 (roadmap 121d; v376): a locked floor. One creature carries the key (a key floats over it, systems/floors.js);
// its fall gives the key, the key opens the hatch onto the ladders, and a chest stands by it. data/floors.js key.
import { mapNow } from '../../core/game.js';
import { emit, changed, notify } from '../../core/events.js';
import { addLayer } from '../../core/registry.js';
import { drawBig } from '../../render/mineArt.js';
import { r } from '../../render/pixel.js';
import { FLOORS, KEY } from '../../data/floors.js';
import { MONSTERS } from '../../data/monsters.js';
import { creaturesOn } from '../monsters.js';
import { defineFloor } from '../floorTypes.js';
import { state, grid, along, openExits, rewardChest } from '../floorKit.js';

export const keyIcon = (c, x, y) => { r(c, x - 3, y - 2, 3, 3, KEY.glow); r(c, x - 2, y - 1, 1, 1, '#2b211a'); r(c, x, y - 1, 3, 1, KEY.glow); r(c, x + 2, y, 1, 1, KEY.glow); };
defineFloor('key', {
  layout({ g, spots, roll }) { if (!spots.length) return; const [x, y] = along(spots, 0.75, roll); g[y][x] = KEY.hatch; state().hatch = { x, y }; },
  onFloor() {   // the bearer: never one asleep as a rock, under the floor, or in a pack
    const there = creaturesOn('mine'), fit = there.filter((m) => !m.hidden && !m.bs && !MONSTERS[m.kind]?.pack), m = fit[Math.floor(Math.random() * fit.length)] || there[0];
    if (m) m.key = true; else state().key = true;   // nobody to carry it: the hatch is open to you
  },
  onSlain({ key }) { if (!key) return; state().key = true; emit('sfx', 'chime'); notify('It dropped a heavy iron key! Now for the locked hatch.'); changed(); },
  tiles: {
    [KEY.hatch]: {
      use() {
        const st = state(), h = st.hatch;
        if (!st.key) { notify('A hatch in the floor, locked fast. One of the creatures here carries its key.'); return; }
        st.hatch = null; emit('sfx', 'door');
        openExits(h.x, h.y);
        notify('The key turns. The hatch swings open onto a ladder down.');
        rewardChest(h.x, h.y);
        changed();
      },
      prompt: () => (state().key ? 'Unlock the hatch' : 'A locked hatch'),
    },
  },
  ready: () => !!state().hatch && (state().key || creaturesOn('mine').some((m) => m.key)) && grid()[state().hatch.y]?.[state().hatch.x] === KEY.hatch,
  goal: () => (state().key ? 'You have the key: find the hatch.' : FLOORS.key.goal),
  icon: keyIcon,
});
// The key floating over its bearer, bright even in the dark (over the darkness, 95).
addLayer(96, (c) => {
  if (mapNow() !== 'mine') return;
  for (const m of creaturesOn('mine')) if (m.key) drawBig(c, Math.round(m.x), Math.round(m.y - 20 - Math.sin(performance.now() / 300) * 2), keyIcon);
});
