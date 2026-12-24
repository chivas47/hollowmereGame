// v380 (roadmap 121d; v379): a sealed seam (the Rootways). Both ladders and a chest walled in by cracked rock far off.
import { r } from '../../render/pixel.js';
import { CRACK } from '../../data/hollow.js';
import { MINE } from '../mine.js';
import { placeChest } from '../treasure.js';
import { defineFloor } from '../floorTypes.js';
import { along, placeExits, openExits } from '../floorKit.js';
import { TILE } from '../../data/tiles.js';

defineFloor('seam', {
  layout({ g, spots, roll }) {
    if (!spots.length) return;
    for (let tries = 0; tries < 30; tries++) {
      const [x, y] = along(spots, 0.7, roll), cells = [[x, y]];
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (cells.length < 3 && g[y + b]?.[x + a] === TILE.caveFloor) cells.push([x + a, y + b]);
      if (cells.length < 3) continue;
      const inside = new Set(cells.map(([a, b]) => `${a},${b}`));
      for (const [cx, cy] of cells) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const k = `${cx + a},${cy + b}`, t = g[cy + b]?.[cx + a];
        if (inside.has(k) || !t || t === TILE.caveWall || t === TILE.ladderUp || t === CRACK) continue;
        g[cy + b][cx + a] = CRACK; MINE.cracks[k] = { hp: 3 }; delete MINE.rocks[k];
      }
      placeExits(cells, roll);
      const [chx, chy] = cells[cells.length - 1];
      if (!MINE.exits.some((e) => e.x === chx && e.y === chy)) placeChest(chx, chy);
      return;
    }
    const [x, y] = along(spots, 0.7, roll); openExits(x, y, roll);   // no room for a seam: a plain way down
  },
  openGoal: true,
  icon: (c, x, y) => { r(c, x - 3, y - 3, 6, 6, '#5a4a3a'); r(c, x - 1, y - 3, 1, 2, '#1a120a'); r(c, x, y - 1, 1, 2, '#1a120a'); r(c, x + 1, y + 1, 1, 2, '#1a120a'); },   // cracked rock
});
