// v380 (roadmap 121d): how every mine tile stands for walking and reaching, in one place. Floor generators, floor
// types and tests ask this table (systems/hollowGen.js distances, standOn), so a new piece is added here once and
// every reachability check knows it (before, a hand-kept list was missed twice: v372's pillars, v379's tablet).
//   floor   you walk on it (floor, bridges, ice, runes, cracking ground, sinking sand)
//   rock    in the way, but you can clear it, so a way through it counts (ore and stone rocks you mine, chests you open)
//   object  you stand beside it and use it; it blocks walking (ladders, hatches, braziers, the miner, crystals)
//   wall    nothing passes (rock walls, water, lava, cracked walls until broken, crystal pillars and seals)
// A tile not listed is floor. Collision is data/maps.js SOLID's (what blocks a body); this table is about routes.
import { ROCKS } from './minerals.js';
import { CRACK, CAMPFIRE, WATER, ICE, LAVA, CRYSTAL, CRYPT } from './hollow.js';
import { KEY, CURSED, MINER, POOL, TABLET } from './floors.js';
import { SINKHOLE, TOMB } from './sunken.js';
import { LEDGE, FUMAROLE } from './climbs.js';
import { PIECE } from './setPieces.js';

const KINDS = {
  wall: ['X', CRACK, WATER, POOL, LAVA.tile, CRYSTAL.pillar, CRYSTAL.seal, TOMB.seal, LEDGE],   // v392: a ledge: open, but no route crosses it (a drop back a floor)   // v386: a tomb's slab, until its lever is pulled
  object: ['L', 'U', '!', '^', '>', '=', '<', CAMPFIRE.tile, LAVA.smelter, ICE.peg, ICE.pegEmpty, CRYSTAL.anvil, ...CRYSTAL.song,
    CRYPT.brazier, CRYPT.lit, CRYPT.bones, CRYPT.altar, KEY.hatch, CURSED, MINER, TABLET, SINKHOLE, TOMB.lever, TOMB.pulled, FUMAROLE, PIECE],   // roadmap 167: a set-piece's tile   // v382: a sinkhole, like a shaft; v386: a tomb's lever
  rock: [...Object.keys(ROCKS), '$'],
};
export const MINE_TILES = Object.fromEntries(Object.entries(KINDS).flatMap(([kind, tiles]) => tiles.map((t) => [t, kind])));
export const tileKind = (t) => (t === undefined ? 'wall' : MINE_TILES[t] || 'floor');
