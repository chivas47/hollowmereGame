// 210: Saltreach Beach as a bay (data/maps.js beachGrid): the old strand in the west where the village path comes down,
// Rook's shed and the pier; the shore bending south past a wreck and the rock pools; the point in the east, grassed
// over, with the light at its end. Grown east and south, so everything saved on the old beach keeps its tile.

import { TILE } from './tiles.js';
export const BAY = { w: 40, h: 26 };
// The first row of sea in each column. The strand under the pier is straight (the Lantern Float lines up on row 9).
export const SEA_FROM = [...Array(21).fill(10), 11, 11, 12, 12, 13, 13, 14, 14, 15, 15, 16, 17, 19, 20, 21, 21, 21, 19, 16];

export const PIER = TILE.pier;       // planks on piles, walkable, the sea running on under them (the island's jetty too)
export const SEA_ROCK = TILE.seaRock;   // a rock standing in the sea, solid
export const BOAT_TILE = TILE.boat;  // Rook's boat, moored: solid, 3 x 2 tiles
export const PIERS = [[6, 10, 7, 13], [5, 14, 8, 15]];   // the walk out, then the wide end
export const SEA_ROCKS = [[1, 15], [11, 17], [12, 17], [18, 20], [24, 16], [28, 18], [31, 20], [32, 20], [25, 23], [38, 21], [35, 23], [14, 23], [20, 14], [3, 21]];
// The point: grass from this column on, down to two rows above the sea; the thicket behind the light; the trodden path.
export const POINT = { from: 33, top: 11, thicket: [35, 9, 38, 13], path: [[32, 13], [33, 13], [33, 14], [34, 14], [34, 15], [35, 15], [36, 15], [37, 15]] };

// Rook's boat where she lies (tiles of her row's left end), by map.
export const MOORED = { beach: { x: 3, y: 12 }, island: { x: 8, y: 15 } };
export const SWELL = { px: 1, secs: 3.4 };   // how far she rides the swell, and how slowly

// The light on the point turns all night; the driftwood fire burns from dusk until midnight on dry nights. lamp and
// heart: where each shines from, px from its first tile's top left. r in tiles, as data/atmosphere.js NIGHT_LIGHTS.
export const LIGHTHOUSE = { x: 36, y: 14, lamp: [16, -69], r: 4, rgb: '255,226,150', turn: 9, reach: 230, wide: 0.17 };
export const SHED_LAMP = { x: 1, y: 5, glass: [41, -9, 3, 3], until: 24 * 60 };   // 350: the lantern in Rook's shed; glass: x, y, w, h px from its first tile's top left
export const BONFIRE = { x: 26, y: 6, heart: [24, 6], until: 24 * 60, r: 5, rgb: '255,150,60', flick: 0.18, rate: 9 };

// How the sea deepens: tints laid over the water by how far (px) it is from land, and the wet strip of sand.
// strand: the wet sand, then the damp; foam: the water's first pixel at the shore, then the next (233).
export const SEA = { wet: 7, strand: ['rgba(122,88,46,.3)', 'rgba(122,88,46,.15)'], foam: ['rgba(236,248,250,.8)', 'rgba(198,236,240,.45)'], bands: [[9, 'rgba(150,232,214,.34)'], [22, 'rgba(120,212,214,.17)'], [52, null], [96, 'rgba(18,48,104,.13)'], [Infinity, 'rgba(14,38,92,.24)']] };

// 211: what the sea leaves each morning, over and above the beach's five finds (systems/areas.js). Stardew's tide pools,
// the far end of its beach, where coral and urchins are found: a find or two on the wet sand from the wreck round to
// the point, and one catch in the rock pool (its left tile; the sight itself is data/vignettes.js).
export const TIDE = { perDay: 2, from: 21, near: 2 };   // from: the first column; near: tiles from the sea
export const ROCKPOOL = { x: 28, y: 13, w: 2, catch: ['coral', 'urchin'] };
