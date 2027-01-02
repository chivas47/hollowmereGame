// v376 (roadmap 121a), v380 (121d): the floor-type engine (docs/MINES.md). It knows no type by name: each is a module in
// systems/floortypes/ registered with systems/floorTypes.js, building with systems/floorKit.js. This file wires them
// to the game for every zone whose floors have types (data/zones.js types):
// - Every way down (systems/mine.js openWay) opens as marked ladders, each leading to a type (floorKit openExits).
// - A floor's type lays out its pieces, hears the floor's events, updates, answers Use on its tiles, sets the HUD goal.
// - A type with its own way down (data/floors.js own) always has one: if its pieces could not be placed, a plain way
//   down opens instead, so no floor can strand you.
import { mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, changed } from '../core/events.js';
import { addInteraction, addPrompt, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { FLOORS } from '../data/floors.js';
import { zoneOf } from '../data/zones.js';
import { drawSign, STAR } from '../render/mineArt.js';
import { MINE, onLayout, onWayDown, asOneBelow, addFloorClock } from './mine.js';
import { floorType } from './floorTypes.js';
import { here, state, grid, walkable, along, openExits } from './floorKit.js';
import './floortypes/index.js';
import { TILE } from '../data/tiles.js';

const typed = (map) => map === 'mine' && zoneOf(MINE.zone).types && here.type;
const current = (map = mapNow()) => (typed(map) ? floorType(here.type) : null);

onWayDown((x, y) => { openExits(x, y); changed(); });

// Once the floor is built: a fresh state, the type's pieces, and marks for any ladder already standing.
onLayout(({ g, zone, type, roll }) => {
  here.type = type; here.state = {};
  MINE.exits = [];
  if (!zoneOf(zone).types) return;
  floorType(type)?.layout?.({ g, spots: walkable(g), roll });
  const standing = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.ladderDown && !MINE.exits.some((e) => e.x === x && e.y === y)) standing.push([x, y]); }));
  for (const [x, y] of standing) openExits(x, y, roll);
});
// After the creatures come: the type's own setup, then the rule that every floor has a way down.
on('mine:floor', (ev) => {
  if (!zoneOf(ev.zone).types || !ev.type) return;
  const impl = floorType(ev.type);
  impl?.onFloor?.(ev);
  if (FLOORS[ev.type]?.own && !MINE.exits.length && !impl?.ready?.()) {
    const spots = walkable(grid()), s = spots.length ? along(spots, 0.8, Math.random) : null;
    if (s) openExits(s[0], s[1]);   // its pieces would not fit: a plain way down instead
  }
});
on('monster:slain', (ev) => { if (ev.map === 'mine') asOneBelow(() => current()?.onSlain?.(ev)); });   // 449: whoever is there
on('fish:landed', (ev) => { if (ev.map === 'mine') current()?.onFish?.(ev); });
on('mine:cleared', () => asOneBelow(() => current()?.onCleared?.()));
addFloorClock((dt) => current()?.update?.(dt));   // a floor's clock (the fall, rune fades, waves) holds in a cutscene

addInteraction(USE.onTop, (ctx) => {
  if (ctx.mapId !== 'mine') return false;
  const t = current()?.tiles?.[ctx.tile];
  if (!t) return false;
  t.use(ctx);
  return true;
});
addPrompt(USE.onTop, (ctx) => {
  if (ctx.mapId !== 'mine') return null;
  if (ctx.tile === TILE.ladderDown && zoneOf(MINE.zone).types) {
    const e = MINE.exits.find((x) => x.x === ctx.tx && x.y === ctx.ty);
    return e ? `Climb down: ${e.type ? FLOORS[e.type].name : zoneOf(MINE.zone).bands?.of(MINE.floor + 1)[e.special]?.name || 'down'}` : null;
  }
  return current()?.tiles?.[ctx.tile]?.prompt?.(ctx) ?? null;
});

// What this floor asks of whoever is acting, for their goal line (ui/goal.js); null anywhere but in the mine.
export function floorGoal(map = mapNow()) {
  const impl = current(map);
  if (!impl) return null;
  if (MINE.exits.length && !impl.openGoal) return 'The way down is open: choose a ladder.';
  return impl.goal ? impl.goal() : FLOORS[here.type].goal;
}
export const hasKey = () => !!state().key;

// The sign over each marked ladder: the icon of the floor it leads to (a star for a landmark or a lair), and a gold
// chest when that floor ends in one. Over the mine's darkness (95): a choice must read at a glance.
addLayer(96, (c) => {
  if (mapNow() !== 'mine' || !zoneOf(MINE.zone).types) return;
  for (const e of MINE.exits || []) {
    if (MAPS.mine.grid[e.y]?.[e.x] !== TILE.ladderDown) continue;
    drawSign(c, e.x * T + 8, e.y * T - 9, floorType(e.type)?.icon || STAR, !!(e.type && FLOORS[e.type].reward));
  }
});
