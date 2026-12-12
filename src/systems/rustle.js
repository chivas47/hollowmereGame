// Grass you walk through rustles (Stardew's long grass shakes as you pass): stepping onto a tile with grass on it
// pushes its blades away from your step, then they spring back a little past upright and settle (data/atmosphere.js
// RUSTLE), with a soft brush. What counts as grass is registered by the systems that own it: the farm's grass
// (systems/clearing.js) and the tufts on open ground everywhere else (systems/sway.js). You and the second farmer.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { emit } from '../core/events.js';
import { addUpdater } from '../core/registry.js';
import { motion } from '../core/motion.js';
import { RUSTLE } from '../data/atmosphere.js';

const sources = [];   // (mapId, tx, ty) -> true where that tile's grass rustles
export function addRustle(fn) { sources.push(fn); }

const rustling = new Map();   // "map x,y" -> { at, dir }: when it was stepped into (on clock) and which way it is pushed
const lastTile = {};          // who -> "map x,y" they last stood on
let clock = 0;
const key = (mapId, x, y) => `${mapId} ${x},${y}`;

// A farmer at (px, py) on mapId, walking dir: rustles the tile they have just stepped onto, if it holds grass.
export function stepInto(who, mapId, px, py, dir) {
  const x = Math.floor(px / T), y = Math.floor(py / T), k = key(mapId, x, y);
  if (lastTile[who] === k) return false;
  lastTile[who] = k;
  if (!sources.some((fn) => fn(mapId, x, y))) return false;
  rustling.set(k, { at: clock, dir: dir === 'left' ? -1 : dir === 'right' ? 1 : (px % T < T / 2 ? 1 : -1) });   // up or down: away from the side you brush past
  emit('sfx', 'brush');
  return true;
}

// The push on a tile's grass now, or null when still: lean 1 at full push away from the step, a little negative as it
// springs back; dir 1 pushed right, -1 left. Stays null at a motion speed of 0.
export function rustleOf(mapId, x, y) {
  const k = key(mapId, x, y), r = rustling.get(k), p = r ? (clock - r.at) / RUSTLE.time : 1;
  if (!r || p >= 1) { rustling.delete(k); return null; }
  return motion.speed ? { lean: (1 - p) ** 1.5 * Math.cos(2 * Math.PI * RUSTLE.wobbles * p), dir: r.dir } : null;
}

addUpdater((dt) => {
  clock += dt * (motion.speed || 0);   // v125: cosmetic motion at the motion speed
  for (const [who, f] of [['you', G.S], ['p2', G.P2]]) {
    if (!f) { delete lastTile[who]; continue; }
    stepInto(who, f.map || mapNow(), f.x, f.y, f.dir);
  }
});
