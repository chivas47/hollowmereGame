// Roadmap 179: what casts a shadow on the ground, and how big it stands (systems/castshadows.js, data/lighting.js
// SHADOW). A caster is { x, y (its feet, world px), w (px across where it meets the ground), h (px tall, how long its
// shadow grows), a (how dark its pool is, 1 as SHADOW.pool; a flyer's is fainter), still (it is painted into the
// map's picture: its own body is kept clear of the shadow a light throws behind it) }. The art never draws a shadow
// on the ground: a new thing that stands gets an entry here and a caster where it is drawn.
// Nothing here is saved.
import { ROCKS } from './minerals.js';
import { TILE } from './tiles.js';
import { BEASTS } from './beasts.js';

// Things that move or are placed, by kind: { w, h, a?, dx? (feet right of the point drawn at), dy? (below it) }.
export const CASTERS = {
  person: { w: 9, h: 26 },
  child: { w: 7, h: 12 }, crawler: { w: 8, h: 7 },
  ...Object.fromEntries(Object.entries(BEASTS).map(([k, { w, h }]) => [k, { w, h }])),   // 318: every tame animal, by its kind
  bird: { w: 8, h: 6, a: 0.55, dy: 1 }, bigBird: { w: 10, h: 7, a: 0.55, dy: 1 }, hoppingBird: { w: 6, h: 6, a: 0.35, dy: 1 },
  bomb: { w: 10, h: 9 },   // 298: in the mine; placed on the farm, data/placedSizes.js says
  slime: { w: 9, h: 9 }, mound: { w: 12, h: 6 }, lairPiece: { w: 18, h: 34 },   // 263: what helps you in a guardian's lair
  palm: { w: 10, h: 44, dx: 8, dy: 14 },   // 273
  column: { w: 16, h: 26 }, stele: { w: 20, h: 46 }, rib: { w: 12, h: 50 }, skull: { w: 44, h: 40 }, wagon: { w: 48, h: 26 }, bench: { w: 24, h: 10 },   // 277: the Dunes' landmarks
  mirror: { w: 18, h: 20 }, sunStone: { w: 24, h: 26 }, lens: { w: 14, h: 22 }, duneChest: { w: 22, h: 14 },   // 278
  pedestal: { w: 18, h: 34 }, pillar: { w: 20, h: 46 }, brazier: { w: 16, h: 20 }, caveLog: { w: 24, h: 12 }, fruitCrate: { w: 20, h: 14 }, potted: { w: 12, h: 34 },   // 304: the farm's rooms
  gravestone: { w: 13, h: 20 }, statue: { w: 16, h: 40 }, yew: { w: 16, h: 46 }, lampPost: { w: 5, h: 34 }, deadTree: { w: 9, h: 42 }, weeds: { w: 15, h: 9 },   // 272: Mournfield's (render/graveyard.js CASTS), the woods' (systems/duskmarch.js)
  fruitTree: { w: 12, h: 38, dx: 8, dy: 14 }, giant: { w: 34, h: 40, dx: 24, dy: 46 },
};

// The farm's debris that stands (systems/clearing.js), by kind, feet at the tile's (8, 14); an alder by its stage
// (0 a cone to 4 grown, two tiles tall). Grass, weeds and twigs lie flat and cast none.
const ROCK = { w: 12, h: 11, sw: 14, sh: 11, dy: 14 };
export const DEBRIS_CASTERS = {
  quarryrock: { w: 16, h: 18 },   // 317: one on a farm's quarry floor, as tall as the quarry's (CAVE_ROCK below)
  stone: { w: 10, h: 7 }, stump: { w: 13, h: 10 }, copperrock: { w: 12, h: 9 }, ironrock: { w: 12, h: 9 }, crate: { w: 12, h: 10 },
  alderstump: { w: 10, h: 7 }, meteorite: { w: 13, h: 11 }, boulder: ROCK, oldtree: { w: 11, h: 38 },
  alder: [{ w: 5, h: 4 }, { w: 5, h: 10 }, { w: 7, h: 14 }, { w: 9, h: 18 }, { w: 12, h: 40 }],
};

// A creature's footprint (data/sprites.js MONSTER_KINDS shadow: [dx, width, alpha]): its pool where its art put one.
export const creatureCaster = ([dx, w, a]) => ({ w, h: Math.round(w * 1.7), a: a / 0.3, dx: dx + w / 2 });

// Tiles painted into a map's picture that stand, by the map's base (open: no base, outdoors): { w, h, sw, sh (the
// body's size, kept clear of its own shadow), dy (feet down from the tile's top) }. Mine rocks (data/minerals.js
// ROCKS) stand like boulders. Rooms have none: their furniture is drawn with its own shading.
const TREE = { w: 11, h: 28, sw: 14, sh: 24, dy: 14 }, CAVE_ROCK = { w: 16, h: 18, sw: 18, sh: 18, dy: 14 };   // roadmap 190: as tall as they are drawn (data/caveHeight.js)
const BENCH = { w: 15, h: 9, sw: 16, sh: 14, dy: 14 };
export const TILE_CASTERS = {
  open: { [TILE.tree]: TREE, [TILE.hedge]: { w: 16, h: 12, sw: 16, sh: 16, dy: 14 }, [TILE.rock]: ROCK,
    [TILE.bench]: BENCH, [TILE.benchRight]: BENCH, [TILE.benchLeft]: BENCH,   // 353
    [TILE.lampPost]: { w: 5, h: 34, dy: 14 } },   // 354
  walled: { [TILE.tree]: TREE, ...Object.fromEntries(Object.keys(ROCKS).map((t) => [t, CAVE_ROCK])) },   // 315: its rocks stand like a cave's; 235: the quarry's border is its rock wall, not boulders
  cave: { [TILE.tree]: TREE, [TILE.rock]: ROCK, ...Object.fromEntries(Object.keys(ROCKS).map((t) => [t, CAVE_ROCK])) },
};
export const tileCastersOf = (map) => (map?.plan || map?.base === 'house' ? null : map?.base === 'cave' ? TILE_CASTERS.cave : !map?.base ? (map?.walled ? TILE_CASTERS.walled : TILE_CASTERS.open) : null);
// A set-piece (data/setPieces.js, on map.pieces: { x, y, w, h } in tiles) stands on its bottom row.
export const pieceCaster = (p, T) => ({ x: (p.x + p.w / 2) * T, y: (p.y + p.h) * T - 3, w: p.w * T * 0.8, h: p.h * T * 0.9, sw: p.w * T, sh: p.h * T, still: true });
