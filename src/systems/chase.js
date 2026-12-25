// Roadmap 268: how a guardian comes at you. Straight, while nothing stands between; round what does otherwise, by the
// neighbours' own way finding (systems/routes.js), so no pillar is a place to stand where it can never reach you. Asked by
// systems/monsters.js for every boss that walks or hops; what flies, or digs, passes over or under.
import { T } from '../core/constants.js';
import { blocked, boxOf, CREATURE_BOX } from './world.js';
import { tilePath } from './routes.js';

const LOOK = 4;     // px between the places a way is tried at
const AHEAD = 6;    // tiles of its way it looks along for one it can walk straight to, so it cuts corners as you do
const feet = ([x, y]) => ({ x: x * T + 8, y: y * T + 10 });
const tile = (b) => [Math.floor(b.x / T), Math.floor((b.y - 2) / T)];

// Whether a body could walk straight from a to b on a map.
export function clearWay(map, a, b, box = CREATURE_BOX) {
  const dx = b.x - a.x, dy = b.y - a.y, n = Math.ceil(Math.hypot(dx, dy) / LOOK);
  for (let i = 1; i <= n; i++) if (blocked(a.x + (dx * i) / n, a.y + (dy * i) / n, box, map)) return false;
  return true;
}

const ways = new WeakMap();   // creature -> { key, path }: asked again only when either end has changed tile
// The way (x, y, of length 1) for m to walk toward f: at them, or at the next corner on the way round.
export function wayTo(map, m, f) {
  let to = f;
  if (!clearWay(map, m, f, boxOf(m))) {
    const from = tile(m), goal = tile(f), key = `${map}:${from}:${goal}`;
    let way = ways.get(m);
    if (way?.key !== key) ways.set(m, way = { key, path: tilePath(map, from, goal) || [] });
    const near = way.path.slice(0, AHEAD).map(feet);
    to = near.findLast((p) => clearWay(map, m, p, boxOf(m))) || near[0] || f;   // no way there at all: at them, as far as it goes
  }
  const dx = to.x - m.x, dy = to.y - m.y, d = Math.hypot(dx, dy);
  return d > 1 ? [dx / d, dy / d] : [0, 0];
}
