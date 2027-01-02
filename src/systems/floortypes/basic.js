// v380 (roadmap 121d): the plain floor (find the ladder under a rock) and the busy floor (every creature must fall;
// systems/monsters.js opens the ladder; a chest waits by it). data/floors.js plain, clear.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { creaturesOn } from '../monsters.js';
import { defineFloor } from '../floorTypes.js';
import { rewardChest } from '../floorKit.js';

defineFloor('plain', {
  icon: (c, x, y) => { r(c, x - 2, y - 2, 4, 3, '#a8a29a'); r(c, x - 1, y - 3, 2, 1, '#c8c2b8'); },   // a rock
});
defineFloor('clear', {
  onCleared: () => { if (MINE.exits[0]) rewardChest(MINE.exits[0].x, MINE.exits[0].y); },
  goal: () => `Defeat every creature: ${creaturesOn('mine').length} left.`,
  icon: (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#e8e0d0'); r(c, x - 1, y - 2, 1, 1, '#2b211a'); r(c, x + 1, y - 2, 1, 1, '#2b211a'); r(c, x - 1, y, 3, 1, '#e8e0d0'); },   // a skull
});
// v383 (roadmap 122b): a shaft ladder in the Sunken Cavern. It is never a floor of its own: taking a ladder marked
// with it drops you its floors at its cost (data/floors.js shaft drop; systems/mine.js). This is only its sign.
defineFloor('shaft', {
  icon: (c, x, y) => { r(c, x - 3, y - 3, 6, 6, '#0a0705'); r(c, x - 3, y - 3, 6, 1, '#6a4c2e'); r(c, x, y - 1, 1, 3, '#e9c46a'); r(c, x - 1, y + 1, 3, 1, '#e9c46a'); },   // a hole, an arrow down
});
