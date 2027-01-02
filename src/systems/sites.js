// Where the farm buildings stand (v30). G.S.sites[key] = { x, y } is a building's top-left tile; the coop,
// barn, greenhouse and stable start at their old spots and can be moved, new buildings (shed, mill, clock
// tower) are placed by the player. Like systems/layouts.js rebuilds the grid in place, this module moves each
// building's footprint (and yard and horse spot) in place on the data object, so the modules that read
// COOP.footprint or BARN.yard follow along. It writes every building's tiles into the farm grid.
// Siting: G.siting = { key, mode: 'new' | 'move' } while the player picks a spot; Use places the building
// with its top-left corner on the facing tile. Imported right after systems/layouts.js in main.js.
import { onPad, onTouch, PressKey } from '../core/controls.js';
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS, SOLID, sizeOf } from '../data/maps.js';
import { DEBRIS } from '../data/clearing.js';
import { COOP, BARN, GREENHOUSE, STABLE, SHED, MILL, CLOCK } from '../data/upgrades.js';
import { POND, SLIME_PEN } from '../data/ponds.js';
import { HELPER_HUT, WAYSTONES } from '../data/helpers.js';
import { STATUE } from '../data/statue.js';
import { affordable } from './upgrades.js';
import { TILE } from '../data/tiles.js';

// tile: what the building writes into the grid. art: its picture (art/buildings/, render/buildings.js). placed: the player picks the spot.
export const SITES = {
  coop:       { def: COOP,       tile: TILE.coop, art: 'coop',       name: 'Chicken coop' },
  barn:       { def: BARN,       tile: TILE.barn, art: 'barn',       name: 'Barn' },
  greenhouse: { def: GREENHOUSE, tile: TILE.greenhouse, art: 'greenhouse', name: 'Greenhouse' },
  stable:     { def: STABLE,     tile: TILE.stable, art: 'stable',     name: 'Stable' },
  shed:       { def: SHED,       tile: TILE.shed, art: 'shed',       name: 'Shed', placed: true },
  mill:       { def: MILL,       tile: TILE.mill, art: 'mill',       name: 'Mill', placed: true },
  clocktower: { def: CLOCK,      tile: TILE.clockTower, art: 'clocktower', name: 'Clock tower', placed: true },
  pond:       { def: POND,       tile: TILE.fishPond, art: 'pond',       name: 'Fish pond', placed: true },     // v31
  slimepen:   { def: SLIME_PEN,  tile: TILE.slimePen, art: 'slimepen',   name: 'Slime pen', placed: true },
  helperhut:  { def: HELPER_HUT, tile: TILE.helperHut, art: 'helperhut',  name: 'Helper hut', placed: true },   // v32
  wayhollow:  { def: WAYSTONES.wayhollow,  tile: TILE.waystoneHollow, art: 'waystone', name: 'Hollow waystone', placed: true },
  wayvillage: { def: WAYSTONES.wayvillage, tile: TILE.waystoneVillage, art: 'waystone', name: 'Village waystone', placed: true },
  statue:     { def: STATUE, tile: TILE.statue, art: 'statue', name: 'Fortune statue', placed: true },   // v169 (roadmap 75m)
};
const farm = MAPS.farm;
const OFF = -99;   // a footprint that is nowhere yet

// The spots the four first buildings had before v30, kept to shift their yards and horse spot.
const START = Object.fromEntries(Object.entries(SITES).filter(([, s]) => !s.placed).map(([k, s]) => [k, structuredClone({ fp: s.def.footprint, yard: s.def.yard, home: s.def.home })]));

export const built = (key) => G.S.built[key] === true;
export const siteOf = (key) => G.S.sites[key] || (START[key] ? { x: START[key].fp.x, y: START[key].fp.y } : null);

// Moves each def's footprint, yard and horse spot to where the save says.
function applySites() {
  for (const [key, s] of Object.entries(SITES)) {
    const at = siteOf(key), fp = s.def.footprint;
    fp.x = at ? at.x : OFF; fp.y = at ? at.y : OFF;
    const st = START[key];
    if (!st || !at) continue;
    const dx = at.x - st.fp.x, dy = at.y - st.fp.y;
    if (s.def.yard) Object.assign(s.def.yard, { x0: st.yard.x0 + dx, x1: st.yard.x1 + dx, y0: st.yard.y0 + dy, y1: st.yard.y1 + dy });
    if (s.def.home) Object.assign(s.def.home, { x: st.home.x + dx, y: st.home.y + dy });
  }
}

// 348: the coop, barn, greenhouse and stable go up where they always have, not on a spot you chose, so something may still
// be there: their scaffold stands from the order on when the ground is open, else the building just comes overnight.
function groundOpen(fp) {
  const S = G.S, stands = [G.S, G.P2].some((p) => p && (p.map ?? 'farm') === 'farm' && inRect(Math.floor(p.x / T), Math.floor(p.y / T), fp));
  if (stands) return false;
  for (let y = fp.y; y < fp.y + fp.h; y++) for (let x = fp.x; x < fp.x + fp.w; x++) {
    const k = `${x},${y}`, d = S.debris?.[k];
    if (S.soil[k]?.crop || S.placed[k] || (d ? !DEBRIS[d.kind]?.walk : SOLID.has(farm.grid[y]?.[x]))) return false;
  }
  return true;
}

// ---- Writing building tiles ----
const written = {};   // key -> [[x, y, tile under it]]
export function placeBuilding(key) {
  const s = SITES[key], fp = s.def.footprint, state = G.S.built[key];
  for (const [x, y, t] of written[key] || []) if (farm.grid[y]?.[x] === s.tile) farm.grid[y][x] = t;   // v321: ?. a larger farm loaded before
  written[key] = [];
  farm.objects = farm.objects.filter((o) => o.site !== key);
  if ((state === true || (state === 'pending' && (s.placed || groundOpen(fp)))) && fp.x !== OFF) {
    for (let y = fp.y; y < fp.y + fp.h; y++) for (let x = fp.x; x < fp.x + fp.w; x++) {
      written[key].push([x, y, farm.grid[y][x] === s.tile ? TILE.grass : farm.grid[y][x]]);
      farm.grid[y][x] = s.tile; delete G.S.soil[`${x},${y}`];
      if (DEBRIS[G.S.debris?.[`${x},${y}`]?.kind]?.walk) delete G.S.debris[`${x},${y}`];
    }
    farm.objects.push({ art: state === true ? s.art : 'scaffold', x: fp.x, y: fp.y, w: fp.w, h: fp.h, site: key });
  }
  if (key === 'shed') MAPS.shed.exits = { '11,12': { to: 'farm', ...(fp.x === OFF ? { x: 3, y: 5 } : { x: fp.x + 1, y: fp.y + fp.h }), dir: 'down' } };   // not placed yet: by the farmhouse, as mill.js does
  emit('world:changed', ['farm', 'shed']);
}

on('building:ordered', placeBuilding);
// Their doors open by the tile (systems/venues.js, greenhouse.js): not before they are built. The others say so themselves.
addInteraction(USE.onTop, ({ tile, mapId }) => {
  const s = mapId === 'farm' && Object.entries(SITES).find(([k, b]) => !b.placed && b.tile === tile && G.S.built[k] === 'pending')?.[1];
  if (!s) return false;
  notify(`Bram is still building the ${s.name.toLowerCase()}.`);
  return true;
});

on('game:reset', () => { G.siting = null; });
on('game:loaded', () => {
  G.siting = null;
  for (const k of Object.keys(written)) written[k] = [];   // systems/layouts.js just rebuilt the grid
  farm.objects = farm.objects.filter((o) => !o.site);
  applySites();
  for (const key of Object.keys(SITES)) placeBuilding(key);
});

// New buildings finish overnight; the first four do it in their own modules.
on('day:start', (report) => {
  for (const [key, s] of Object.entries(SITES)) {
    if (!s.placed || G.S.built[key] !== 'pending') continue;
    G.S.built[key] = true; placeBuilding(key);
    report.built = report.built ? `${report.built} and ${s.name.toLowerCase()}` : s.name.toLowerCase();
  }
});

// ---- Choosing a spot ----
const inRect = (x, y, f) => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h;
const inYard = (x, y, yd) => !!yd && x >= yd.x0 && x <= yd.x1 && y >= yd.y0 && y <= yd.y1;
const others = (key) => Object.entries(SITES).filter(([k]) => k !== key && G.S.built[k]).map(([, s]) => s.def);

// The footprint, yard and horse spot this building would have with its top-left corner at (x, y).
export function shape(key, x, y) {
  const s = SITES[key], fp = s.def.footprint, st = START[key];
  const out = { fp: { x, y, w: fp.w, h: fp.h } };
  if (st?.yard) { const dx = x - st.fp.x, dy = y - st.fp.y; out.yard = { x0: st.yard.x0 + dx, x1: st.yard.x1 + dx, y0: st.yard.y0 + dy, y1: st.yard.y1 + dy }; }
  if (st?.home) out.home = { x: st.home.x + x - st.fp.x, y: st.home.y + y - st.fp.y };
  return out;
}

// Why the building cannot stand with its top-left at (x, y), or null when it can.
export function noFit(key, x, y) {
  const S = me(), own = SITES[key].tile, sh = shape(key, x, y), mine = (tx, ty) => farm.grid[ty][tx] === own && G.S.built[key];
  const tiles = [];
  for (let ty = y; ty < y + sh.fp.h; ty++) for (let tx = x; tx < x + sh.fp.w; tx++) tiles.push([tx, ty]);
  const yard = [];
  if (sh.yard) for (let ty = sh.yard.y0; ty <= sh.yard.y1; ty++) for (let tx = sh.yard.x0; tx <= sh.yard.x1; tx++) yard.push([tx, ty]);
  const { w: MW, h: MH } = sizeOf('farm'), inside = ([tx, ty]) => tx >= 1 && ty >= 5 && tx < MW - 1 && ty < MH - 1;   // v157: the farm's own size
  if (![...tiles, ...yard].every(inside)) return 'It does not fit there: keep it on the farm, below the path.';
  for (const [tx, ty] of tiles) {
    const k = `${tx},${ty}`, d = S.debris?.[k];
    if (mine(tx, ty)) continue;
    if (farm.grid[ty][tx] !== TILE.grass && !(d && farm.grid[ty][tx] === TILE.placed)) return 'It needs open grass: no water, trees, paths or buildings in the way.';
    if (S.soil[k]?.crop) return 'Something is growing there.';   // empty tilled soil is cleared by the build (v34)
    if (S.placed[k]) return 'Something you placed is in the way.';
    if (d && !DEBRIS[d.kind]?.walk) return `Clear the ${DEBRIS[d.kind].name.toLowerCase()} first.`;
    if (S.giants && Object.keys(S.giants).some((g) => { const [gx, gy] = g.split(',').map(Number); return tx >= gx && tx < gx + 3 && ty >= gy && ty < gy + 3; })) return 'A giant crop is in the way.';
  }
  for (const [tx, ty] of yard) {
    if (mine(tx, ty)) continue;
    const t = farm.grid[ty][tx];
    if (![TILE.grass, TILE.stoneFloor, TILE.sand, TILE.path].includes(t) && !(t === TILE.placed && S.debris?.[`${tx},${ty}`])) return 'The yard in front needs open ground too.';
    if (S.placed[`${tx},${ty}`] || S.soil[`${tx},${ty}`]) return 'The yard in front must be free of soil and placed things.';
  }
  for (const d of others(key)) {
    if (tiles.some(([tx, ty]) => inYard(tx, ty, d.yard))) return 'That is another building\'s yard.';
    if (yard.some(([tx, ty]) => inRect(tx, ty, d.footprint))) return 'Its yard would run into another building.';
  }
  if (sh.home && ![TILE.grass, TILE.path].includes(farm.grid[sh.home.y]?.[sh.home.x])) return 'The horse needs open ground in front of the stable.';
  const px = Math.floor(S.x / T), py = Math.floor(S.y / T);
  if (inRect(px, py, sh.fp)) return 'Step out of the way first.';
  return null;
}

export function startSiting(key, mode) {
  const s = SITES[key];
  if (mode === 'new' && (G.S.built[key] || !affordable(s.def.cost, s.def.needs))) return false;
  if (mode === 'move' && !built(key)) return false;
  G.siting = { key, mode };
  notify(`${mode === 'new' ? 'Placing' : 'Moving'} the ${s.name.toLowerCase()}: on the farm, face where its top-left corner goes and press Use. ${onTouch() && !onPad() ? 'Tap Stop (where Menu was)' : PressKey('back')} to stop.`);
  return true;
}
export function cancelSiting() { if (!G.siting) return; G.siting = null; notify('Put that off for now.'); }

// Places or moves the building now. Returns true when it stands there (pending overnight for a new one).
export function siteAt(key, mode, x, y) {
  const S = me(), s = SITES[key], why = noFit(key, x, y);
  if (why) { notify(why); return false; }
  if (mode === 'new') {
    if (S.built[key] || !affordable(s.def.cost, s.def.needs)) { notify('You cannot afford it any more.'); return false; }
    pay(s.def.cost);
    Object.entries(s.def.needs).forEach(([k, n]) => { S.bag[k] -= n; });
    S.built[key] = 'pending';
  }
  const sh = shape(key, x, y);
  for (const [k, d] of Object.entries(S.debris || {})) {   // grass under the new walls goes
    const [tx, ty] = k.split(',').map(Number);
    if (inRect(tx, ty, sh.fp) && DEBRIS[d.kind]?.walk) delete S.debris[k];
  }
  S.sites[key] = { x, y };
  applySites();
  placeBuilding(key);
  emit('site:moved', key);
  notify(mode === 'new' ? `Bram will build the ${s.name.toLowerCase()} there tonight.` : `Bram moved the ${s.name.toLowerCase()}.`);
  changed();
  return true;
}

// The first open spot, scanning from the bottom right (for tools/balance.mjs).
export function findSite(key) {
  const { w: MW, h: MH } = sizeOf('farm');   // v157
  for (let y = MH - 2; y >= 5; y--) for (let x = MW - 2; x >= 1; x--) if (!noFit(key, x, y)) return { x, y };
  return null;
}

// USE.placing: while siting, Use on the farm places the building. Facing the workbench or the carpentry stops.
addInteraction(USE.placing, ({ tx, ty, tile, mapId }) => {
  const g = G.siting;
  if (!g) return false;
  if (tile === TILE.workbench || tile === TILE.carpentry) { cancelSiting(); return true; }   // v46: or the carpentry door
  if (mapId !== 'farm') { notify('Go to the farm to place it.'); return true; }
  if (siteAt(g.key, g.mode, tx, ty)) G.siting = null;
  return true;
});

// The outline of the building (and its yard) where it would go.
addLayer(60, (c) => {
  const g = G.siting;
  if (!g || mapNow() !== 'farm') return;
  const px = Math.floor(me().x / T), py = Math.floor(me().y / T), d = me().dir;
  const tx = px + (d === 'left' ? -1 : d === 'right' ? 1 : 0), ty = py + (d === 'up' ? -1 : d === 'down' ? 1 : 0);
  const sh = shape(g.key, tx, ty), ok = !noFit(g.key, tx, ty);
  c.fillStyle = ok ? 'rgba(134,184,106,.35)' : 'rgba(216,72,74,.35)';
  c.fillRect(sh.fp.x * T, sh.fp.y * T, sh.fp.w * T, sh.fp.h * T);
  c.strokeStyle = ok ? '#86b86a' : '#d8484a'; c.lineWidth = 1;
  c.strokeRect(sh.fp.x * T + 0.5, sh.fp.y * T + 0.5, sh.fp.w * T - 1, sh.fp.h * T - 1);
  if (sh.yard) { c.setLineDash([2, 2]); c.strokeRect(sh.yard.x0 * T + 0.5, sh.yard.y0 * T + 0.5, (sh.yard.x1 - sh.yard.x0 + 1) * T - 1, (sh.yard.y1 - sh.yard.y0 + 1) * T - 1); c.setLineDash([]); }
});
