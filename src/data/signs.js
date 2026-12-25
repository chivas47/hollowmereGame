// v107: signs out in the world, drawn only by systems/signs.js but solid (their tile gets SIGN when a game loads,
// only where the tile is open grass or sand). Facing one and pressing Use reads it. Posts point toward a map edge
// (dir), notices are handmade boards with a paper pinned on. {farm} is the player's farm name. A sign with `after`
// changes its words once that shortcut is cut (data/shortcuts.js). None on the farm: that ground is the player's.
import { DUSK_SIGNS } from './duskmarch.js';
import { DUNE_SIGNS } from './dunes.js';   // 276
import { TILE } from './tiles.js';
export const SIGN = TILE.sign;

export const SIGNS = {
  village: [
    { x: 37, y: 9, kind: 'post', dir: 'right', text: 'East: {farm} Farm.' },   // v159: the village's new edges
    { x: 37, y: 19, kind: 'post', dir: 'right', text: 'East: the mere.' },   // v160
    { x: 12, y: 25, kind: 'post', dir: 'down', text: 'South: Saltreach Beach.' },
    { x: 11, y: 1, kind: 'post', dir: 'up', text: 'North: Hollowmere Town.' },
    { x: 18, y: 7, kind: 'notice', text: 'Whoever keeps borrowing the bucket from the fountain: please bring it back. It is not yours.' },
  ],
  town: [
    { x: 11, y: 21, kind: 'post', dir: 'down', text: 'South: the village.' },   // v159: the town's new edges
    { x: 36, y: 3, kind: 'post', dir: 'right', text: 'East: the old ridge path to the mountain lake. A tree came down across it years ago.',
      after: { shortcut: 'ridge', text: 'East: the ridge path to the mountain lake. Open again, thanks to someone with a good axe.' } },
    { x: 13, y: 9, kind: 'notice', text: 'Lost: one grey cat, answers to Pudding, ignores everyone else. Reward at the tavern.' },
  ],
  wilds: [
    { x: 1, y: 5, kind: 'post', dir: 'left', text: 'West: {farm} Farm.' },
    { x: 20, y: 1, kind: 'post', dir: 'up', text: 'North: Cragmoor and its lake.' },
    { x: 22, y: 4, kind: 'post', dir: 'right', text: 'East: the railway.' },
    { x: 10, y: 3, kind: 'notice', text: 'The Hollow. Deep tunnels below. Bring food, and tell someone where you went.' },
  ],
  forest: [
    { x: 11, y: 1, kind: 'post', dir: 'up', text: 'North: {farm} Farm.' },
    { x: 2, y: 11, kind: 'post', dir: 'left', text: 'West: the ... (the rest has worn away).' },
    { x: 12, y: 7, kind: 'notice', text: 'Mushrooms: if in doubt, leave it out.' },
  ],
  beach: [
    { x: 12, y: 1, kind: 'post', dir: 'up', text: 'North: the village.' },
    { x: 31, y: 12, kind: 'post', dir: 'right', text: 'East: the point and the light. Mind the edge after dark.' },   // 210
    { x: 3, y: 1, kind: 'notice', text: 'No swimming past the rocks. The tide is quicker than you are.' },
  ],
  island: [   // 274: past the old landing, where the farm's things may stand
    { x: 23, y: 11, kind: 'post', dir: 'right', text: 'East: the falls, the fig, the old bridge. South, by the sand: the long strand.' },
    { x: 28, y: 21, kind: 'notice', text: 'The stones to the islet are bare from 1 pm to 6 pm. The rest of the day, admire it from here.' },
    { x: 42, y: 13, kind: 'post', dir: 'down', text: 'South: the Pilots\' Court. Shut. Ask the birds.' },
  ],
  railway: [{ x: 1, y: 4, kind: 'post', dir: 'left', text: 'West: the Wilds.' }],
  grove: [{ x: 37, y: 11, kind: 'post', dir: 'right', text: 'East: Brackenwood.' }],
  mere: [   // v160: the plots wait for the lakeside homes (75e)
    { x: 2, y: 19, kind: 'post', dir: 'left', text: 'West: the village.' },
    { x: 13, y: 21, kind: 'notice', text: "Garrow's boathouse: bait and tackle. 9 till 5, shut Thursdays." },   // v161
  ],
  mountain: [
    { x: 20, y: 14, kind: 'post', dir: 'down', text: 'South: the Wilds.' },
    { x: 21, y: 6, kind: 'post', dir: 'right', text: 'East: the quarry, over the ravine bridge.' },   // 77q: off the ravine
    { x: 2, y: 11, kind: 'post', dir: 'left', text: 'West: an old path to town, under a fallen tree.',
      after: { shortcut: 'ridge', text: 'West: the ridge path to Hollowmere Town.' } },
    { x: 13, y: 4, kind: 'notice', text: 'Fish from the bank only. The ice is never as thick as it looks.' },
  ],
};
// v303: the Duskmarch's signs, at its ways in (data/duskmarch.js).
for (const [id, list] of Object.entries(DUNE_SIGNS)) (SIGNS[id] ||= []).push(...list);   // 276
for (const [id, list] of Object.entries(DUSK_SIGNS)) (SIGNS[id] ||= []).push(...list);
