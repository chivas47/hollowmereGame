// v380 (roadmap 121d): how every mine tile stands for walking and reaching. Floor generators, floor types and tests ask
// this (systems/hollowGen.js distances, standOn). 238: read from each tile's own line (data/tiles.js route), so a new
// piece says it once and every reachability check knows it.
//   floor   you walk on it (floor, bridges, ice, runes, cracking ground, sinking sand)
//   rock    in the way, but you can clear it, so a way through it counts (ore and stone rocks you mine, chests you open)
//   object  you stand beside it and use it; it blocks walking (ladders, hatches, braziers, the miner, crystals)
//   wall    nothing passes (rock walls, water, lava, cracked walls until broken, crystal pillars and seals, a ledge, an
//           unopened tomb's slab)
// Collision is SOLID's (what blocks a body); this is about routes, so a ledge is open but no route crosses it.
import { tilesWith } from './tiles.js';

export const MINE_TILES = tilesWith('route');
export const tileKind = (t) => (t === undefined ? 'wall' : MINE_TILES[t] || 'floor');
