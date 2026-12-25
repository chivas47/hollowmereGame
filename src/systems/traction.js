// v375: movement by momentum on slippery surfaces (data/surfaces.js). Any body ({ x, y, map? } that moveBox moves)
// keeps a velocity here, at runtime only (never in the save): on ground it is simply the walking velocity, so you
// carry it onto ice; on ice the keys only push, speed bleeds away slowly and walls bounce you back a little. Used by
// the farmer (player.js), farmer two (partner.js) and creatures (monsters.js step).
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on } from '../core/events.js';
import { MAPS } from '../data/maps.js';
import { surfaceOf } from '../data/surfaces.js';
import { moveBox } from './world.js';

const vel = new WeakMap();   // body -> { x, y } px a second
export const velocity = (b) => vel.get(b) || { x: 0, y: 0 };
export const setVelocity = (b, x, y) => { vel.set(b, { x, y }); };
export const stopBody = (b) => vel.delete(b);
// The surface under a body's feet on its map, or null for ground.
export const surfaceUnder = (b, map = b.map || mapNow()) => surfaceOf(MAPS[map]?.grid[Math.floor((b.y - 2) / T)]?.[Math.floor(b.x / T)]);

// One step of momentum: push (ix, iy, each -1 to 1) at a body that walks at `speed` px a second, on surface s.
// Moves it (with its collision box) and returns the hit from moveBox.
export function slide(b, ix, iy, speed, dt, s, box, map) {
  const v = velocity(b), n = Math.hypot(ix, iy) || 1, push = s.accel * speed * dt;
  v.x += (ix / n) * push; v.y += (iy / n) * push;
  const keep = Math.exp(-s.drag * dt); v.x *= keep; v.y *= keep;
  const fast = Math.hypot(v.x, v.y), top = s.max * speed;
  if (fast > top) { v.x *= top / fast; v.y *= top / fast; }
  const hit = moveBox(b, v.x * dt, v.y * dt, box, map);
  if (hit.x) v.x = -v.x * s.bounce;
  if (hit.y) v.y = -v.y * s.bounce;
  vel.set(b, v);
  return hit;
}
// A body that just walked on ground: remember its walking velocity, to carry onto the next surface.
export const walked = (b, vx, vy) => vel.set(b, { x: vx, y: vy });

on('map:changed', () => { stopBody(G.S); if (G.P2) stopBody(G.P2); });
on('mine:floor', () => { stopBody(G.S); if (G.P2) stopBody(G.P2); });
