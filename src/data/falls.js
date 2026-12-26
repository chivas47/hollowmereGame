// Where water falls, and what it falls over (roadmap 304c). render/falls.js draws it, systems/atmosphere.js lays it on the
// ground, audio follows WATERFALLS. This file imports only the tiles.
import { TILE } from './tiles.js';

// x, y, w, h in tiles: the water, from the map's edge down to its pond (the sound's middle is its foot); rock: ROCKS below.
export const WATERFALLS = {
  mountain: [{ x: 7, y: 0, w: 2, h: 3, rock: 'crag' }],
  grove: [{ x: 6, y: 0, w: 2, h: 4, rock: 'bank' }],
  island: [{ x: 51, y: 0, w: 2, h: 3, rock: 'isle' }],   // 274: into the pool in the jungle (data/isle.js)
};
// The painted rock: gap: where in its picture the water shows, px; drop: how far the water falls, px; solid: the rock beside
// the water, a list a row from the top, in tiles from the water's left edge (its own two are 0 and 1). isle: isle.png's own.
export const ROCKS = {
  crag: { row: 0, gap: 64, drop: 50, solid: [[-3, -2, -1, 0, 1, 2, 3, 4], [-3, -2, -1, 2, 3, 4], [-3, -2, -1, 2, 3, 4]] },
  bank: { row: 1, gap: 64, drop: 64, solid: [[-3, -2, -1, 0, 1, 2, 3, 4], [-3, -2, -1, 2, 3, 4], [-2, -1, 2, 3], [-1, 2]] },
  isle: { gap: 48, drop: 50 },
};
// falls-rock.png: a row for each rock, a column for each season.
export const ROCK_SHEET = { sheet: 'falls-rock', w: 160, h: 96, seasons: ['Spring', 'Summer', 'Autumn', 'Winter'] };
// falls-water.png: columns of falling water that run on from foot to top: the body, the threads over it (px a second each
// slides), then the same in winter; under them the foam where it lands, four frames and four in winter.
export const WATER_SHEET = { sheet: 'falls-water', w: 32, h: 64, speed: [46, 84], foam: { y: 64, w: 48, h: 16, frames: 4, rate: 7, up: 7 } };

// Stands the rock on a map's grid as it is built (data/maps.js). The island plants its own.
export function raiseFalls(grid, mapId) {
  for (const f of WATERFALLS[mapId] || []) (ROCKS[f.rock].solid || []).forEach((row, y) => row.forEach((x) => { grid[f.y + y][f.x + x] = TILE.fallsCliff; }));
}
