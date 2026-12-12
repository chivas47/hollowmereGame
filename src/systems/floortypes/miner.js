// v380 (roadmap 121d; v378): a lost miner. No ladder rock; the miner (drawn as a person, systems/floors.js) is far
// off, the goal says which way their voice comes from; found, they show the way down and give you something.
import { G, mapNow } from '../../core/game.js';
import { T } from '../../core/constants.js';
import { emit, changed, notify } from '../../core/events.js';
import { addEntities } from '../../core/registry.js';
import { drawPerson } from '../../render/sprites.js';
import { here } from '../floorKit.js';
import { r } from '../../render/pixel.js';
import { FLOORS, MINER } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { playerTile } from '../world.js';
import { defineFloor } from '../floorTypes.js';
import { state, along, openExits, nearOpen, giveLoot } from '../floorKit.js';
import { casterOf } from '../castshadows.js';   // roadmap 179: the shadow under it

function voice() {
  const m = state().miner, p = playerTile();
  if (!m) return '';
  const dx = m.x - p.tx, dy = m.y - p.ty;
  if (Math.abs(dx) + Math.abs(dy) < 5) return 'close by';
  const ns = dy < -2 ? 'north' : dy > 2 ? 'south' : '', ew = dx < -2 ? 'west' : dx > 2 ? 'east' : '';
  return `to the ${ns}${ns && ew ? '-' : ''}${ew}`;
}
defineFloor('miner', {
  layout({ g, spots, roll }) { if (!spots.length) return; const [x, y] = along(spots, 0.88, roll); g[y][x] = MINER; state().miner = { x, y }; },
  tiles: {
    [MINER]: {
      use() {
        const st = state(), m = st.miner;
        // v384: the way down opens on the nearest open floor, however far (it was only within 2 steps: among rocks there
        // could be none, and the floor had no way on: found by tools/delve.mjs); asked again with no way open, it opens
        const way = () => { const spot = nearOpen(m.x, m.y, 1, 2) || nearOpen(m.x, m.y, 1, 99); if (spot) openExits(spot[0], spot[1]); };
        if (st.found) { if (!MINE.exits.length) way(); notify('"Go on ahead. I\'ll follow the rope marks back up, now I know where I am."'); return; }
        st.found = true;
        notify('"Oh, thank the stones! My lamp went out hours ago. The way down is right here, I marked it. And take this, for finding me."');
        way();
        giveLoot(); emit('sfx', 'chime'); changed();
      },
      prompt: () => (state().found ? 'Talk to the miner' : 'Help the lost miner'),
    },
  },
  ready: () => !!state().miner,
  goal: () => (state().miner ? `A voice calls ${voice()}.` : FLOORS.miner.goal),
  icon: (c, x, y) => { r(c, x - 3, y - 1, 7, 2, '#c8a040'); r(c, x - 2, y - 3, 5, 2, '#c8a040'); r(c, x, y - 4, 1, 1, '#fff3c4'); },   // a miner's hat
});
// The miner, drawn among the floor's people and creatures.
addEntities(() => {
  const m = here.type === 'miner' && mapNow() === 'mine' ? state().miner : null;
  return m ? [{ y: m.y * T + 12, shadow: casterOf('person', m.x * T + 8, m.y * T + 12), draw: (c) => drawPerson(c, m.x * T + 8, m.y * T + 12, state().found ? 'down' : 'left', false, 0, FLOORS.miner.look) }] : [];
});
