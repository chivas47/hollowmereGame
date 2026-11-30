// v380 (roadmap 121d): the plain floor (find the ladder under a rock) and the busy floor (every creature must fall;
// systems/monsters.js opens the ladder; a chest waits by it). data/floors.js plain, clear.
import { r } from '../../render/pixel.js';
import { FLOORS } from '../../data/floors.js';
import { MINE } from '../mine.js';
import { slimes } from '../monsters.js';
import { defineFloor } from '../floorTypes.js';
import { rewardChest } from '../floorKit.js';

defineFloor('plain', {
  icon: (c, x, y) => { r(c, x - 2, y - 2, 4, 3, '#a8a29a'); r(c, x - 1, y - 3, 2, 1, '#c8c2b8'); },   // a rock
});
defineFloor('clear', {
  onCleared: () => { if (MINE.exits[0]) rewardChest(MINE.exits[0].x, MINE.exits[0].y); },
  goal: () => `Defeat every creature: ${slimes.length} left.`,
  icon: (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#e8e0d0'); r(c, x - 1, y - 2, 1, 1, '#2b211a'); r(c, x + 1, y - 2, 1, 1, '#2b211a'); r(c, x - 1, y, 3, 1, '#e8e0d0'); },   // a skull
});
