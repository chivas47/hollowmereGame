// v383 (roadmap 122b): a shaft ladder in the Sunken Cavern. It is never a floor of its own: taking a ladder marked
// with it drops you its floors at its cost (data/floors.js shaft drop; systems/mine.js). This module is its sign.
import { r } from '../../render/pixel.js';
import { defineFloor } from '../floorTypes.js';

defineFloor('shaft', {
  icon: (c, x, y) => { r(c, x - 3, y - 3, 6, 6, '#0a0705'); r(c, x - 3, y - 3, 6, 1, '#6a4c2e'); r(c, x, y - 1, 1, 3, '#e9c46a'); r(c, x - 1, y + 1, 3, 1, '#e9c46a'); },   // a hole, an arrow down
});
