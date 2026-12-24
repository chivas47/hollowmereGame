// Roadmap 190: a cave's rocks and set-pieces stand taller than their tiles (data/caveHeight.js), so they are drawn
// sorted with everyone: you walk behind them and in front of them. A set-piece turns see-through while it hides a
// farmer, a creature or something to use. Drawn only; nothing is saved.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { ROCKS } from '../data/minerals.js';
import { PIECE } from '../data/setPieces.js';
import { tileKind } from '../data/mineTiles.js';
import { PIECE_GROW, SEE_THROUGH } from '../data/caveHeight.js';
import { visible } from '../render/views.js';
import { hasTallRock, drawTallRock } from '../render/caveDecor.js';
import { drawWholePiece } from '../render/setPieces.js';
import { slimes, monstersOn } from './monsters.js';
import { TILE } from '../data/tiles.js';

// The world px a piece covers above its own footprint: { x0, x1, y0, y1 }.
export function coverOf(p) {
  const [sx, sy] = PIECE_GROW[p.kind] || [1, 1], w = p.w * T, h = p.h * T, mid = p.x * T + w / 2;
  return { x0: mid - (w * sx) / 2, x1: mid + (w * sx) / 2, y0: p.y * T + h - h * sy, y1: p.y * T };
}
// Whether piece p hides anyone (feet: a list of { x, y }) or a tile you use (a ladder, a chest, a brazier).
export function hides(p, grid, feet) {
  const c = coverOf(p);
  if (feet.some((f) => f.x > c.x0 - 4 && f.x < c.x1 + 4 && f.y > c.y0 && f.y < c.y1 + 4)) return true;
  for (let y = Math.floor(c.y0 / T); y < p.y; y++) for (let x = p.x; x < p.x + p.w; x++) {
    const t = grid[y]?.[x];
    if (t && t !== PIECE && (tileKind(t) === 'object' || t === TILE.chest)) return true;
  }
  return false;
}

addEntities(() => {
  const id = mapNow(), map = MAPS[id];
  if (map?.base !== 'cave') return [];
  const v = visible(), out = [], look = map.theme;
  if (hasTallRock(look)) {
    const x1 = Math.ceil((v.x + v.w) / T), y1 = Math.ceil((v.y + v.h) / T) + 1;
    for (let y = Math.max(0, Math.floor(v.y / T)); y <= y1; y++) for (let x = Math.max(0, Math.floor(v.x / T) - 1); x <= x1; x++) {
      const t = map.grid[y]?.[x];
      if (ROCKS[t]) out.push({ y: y * T + 13, draw: (c) => drawTallRock(c, x, y, look, t) });
    }
  }
  if (map.pieces?.length) {
    const feet = [G.S, G.P2, ...(monstersOn() === id ? slimes : [])].filter((f) => f && (f.map || id) === id);
    for (const p of map.pieces) {
      const b = coverOf(p);
      if (b.x1 < v.x - T || b.x0 > v.x + v.w + T || b.y0 > v.y + v.h + T || (p.y + p.h) * T < v.y - T) continue;   // 204: only what is in view (the catacombs hold ninety)
      const a = hides(p, map.grid, feet) ? SEE_THROUGH : 1;
      out.push({ y: (p.y + p.h) * T - 3, draw: (c) => { c.save(); c.globalAlpha *= a; drawWholePiece(c, p, look); c.restore(); } });
    }
  }
  return out;
});
