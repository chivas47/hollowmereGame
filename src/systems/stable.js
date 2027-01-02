// The stable and horse. Ordered at Bram's workbench, built overnight by the well with a horse in it.
// Face the horse to ride (1.6 times walking speed); press Use while riding to get off. The horse
// follows you between the farm, the Wilds and the village, and waits outside the mine and the
// greenhouse. H whistles it over. Each morning it is back at the stable.
// G.S.horse = { name, map, x, y } once built; riding is G.riding (not saved).
// v136: the second farmer can ride it too (G.P2.riding); one rider at a time, whoever gets on first.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addUpdater, addEntities } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { STABLE } from '../data/upgrades.js';
import { OUTDOORS } from '../data/weather.js';
import { drawBeast } from '../render/beasts.js';
import { newLife, live, frameOf } from './beastLife.js';
import { tileOf, mover, tendsSoil } from './world.js';
import { affordable } from './upgrades.js';
import { placeBuilding } from './sites.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it

export const stableBuilt = () => G.S.built.stable === true;
let last = null;   // last outdoor spot while riding, where the horse waits if you go indoors
// v136: who is on the horse. Inside the second farmer's Use (G.partnerActing) "mine" means theirs.
const rider = () => (G.riding ? G.S : G.P2?.riding ? G.P2 : null);
const mine = () => (G.partnerActing ? !!G.P2?.riding : G.riding);
function setMine(on) { if (G.partnerActing) G.P2.riding = on; else G.riding = on; }

function placeStable() {
  placeBuilding('stable');   // systems/sites.js writes the tiles wherever it stands
  if (stableBuilt() && !G.S.horse) G.S.horse = { name: STABLE.horseName };
}
const home = () => Object.assign(G.S.horse, { map: 'farm', x: STABLE.home.x * T + 8, y: STABLE.home.y * T + 12, dir: 'right' });

on('game:loaded', () => { G.riding = false; if (stableBuilt() && !G.S.horse) G.S.horse = { name: STABLE.horseName }; if (G.S.horse && !G.S.horse.map) home(); });
on('site:moved', (key) => { if (key === 'stable' && G.S.horse && !G.riding) home(); });
on('game:reset', () => { G.riding = false; });
on('day:start', (report) => {
  if (G.S.built.stable === 'pending') { G.S.built.stable = true; report.built = report.built ? `${report.built} and stable` : 'stable'; placeStable(); }
  G.riding = false; if (G.P2) G.P2.riding = false;
  if (G.S.horse) home();
});

export function orderStable() {
  const S = me();
  if (S.built.stable || !affordable(STABLE.cost, STABLE.needs)) return false;
  pay(STABLE.cost);
  Object.entries(STABLE.needs).forEach(([k, n]) => { S.bag[k] -= n; });
  S.built.stable = 'pending';
  emit('building:ordered', 'stable');   // 348: its scaffold (systems/sites.js)
  notify('Bram will build the stable tonight.');
  changed();
  return true;
}

// The horse follows you outdoors; going inside leaves it where you last were.
on('map:changed', (id) => {
  if (!rider() || !mine()) return;   // v140: only the rider's own map change moves or leaves the horse
  if (OUTDOORS.includes(id)) { Object.assign(G.S.horse, { map: id }); return; }
  G.riding = false; if (G.P2) G.P2.riding = false;
  if (last) Object.assign(G.S.horse, last);
  notify(`${G.S.horse.name} waits outside.`);
});
const life = newLife();   // 318: what it does while it waits for you
addUpdater((dt) => {
  const r = rider(), h = G.S.horse;
  if (!r) { if (h && h.map === mapNow()) live(life, 'horse', dt, { near: Math.hypot(me().x - h.x, me().y - h.y) < 26, time: G.S.time }); return; }
  Object.assign(G.S.horse, { map: mapNow(), x: r.x, y: r.y, dir: r.dir });
  last = { map: mapNow(), x: r.x, y: r.y };
});

// 208: whether a whistle would bring it: you have one, you are outdoors, nobody rides it and it is not beside you
// already. The touch screen's Whistle button shows only then (ui/hotbar.js).
const BESIDE = 3 * T;
export function canWhistle() {
  const S = me(), h = S?.horse;
  if (!h || !OUTDOORS.includes(S.map) || rider()) return false;
  return h.map !== S.map || Math.hypot(h.x - S.x, h.y - S.y) > BESIDE;
}

// Whistle (H, or the Whistle button on a touch screen): the horse trots over to you, outdoors only.
export function whistle() {
  const S = me();
  if (!S.horse) { notify('You have no horse yet. Bram can build a stable.'); return false; }
  if (!OUTDOORS.includes(S.map)) { notify('Your horse cannot come in here.'); return false; }
  if (rider()) return false;
  Object.assign(S.horse, { map: S.map, x: S.x + (S.dir === 'left' ? 14 : -14), y: S.y, dir: S.dir });
  emit('sfx', 'pet');
  notify(`${S.horse.name} comes trotting over.`);
  changed();
  return true;
}

// Getting off: any Use while riding. USE.riding, just below a fishing line.
addInteraction(USE.riding, () => {
  if (!mine()) return false;
  setMine(false);
  const S = me(); Object.assign(S.horse, { map: S.map, x: S.x, y: S.y + 2, dir: S.dir });
  notify(`You get off ${S.horse.name}.`);
  changed();
  return true;
});

// Getting on: face the horse. USE.horse, above pets and chickens.
addInteraction(USE.horse, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty, mapId } = ctx;
  const h = G.S.horse;
  if (!h || h.map !== mapId || rider()) return false;
  const t = tileOf(h.x, h.y);
  if (Math.abs(t.tx - tx) > 0 || Math.abs(t.ty - ty) > 0) return false;
  setMine(true);
  Object.assign(me(), { x: h.x, y: h.y });
  notify(`You ride ${h.name}. Press Use to get off.`);
  changed();
  return true;
});

addEntities(() => {
  const h = G.S.horse;
  if (!h || rider() || h.map !== mapNow()) return [];
  return [{ y: h.y, shadow: casterOf('horse', h.x, h.y), draw: (c) => drawBeast(c, 'horse', h.x, h.y, h.dir === 'left', frameOf(life, 'horse')) }];
});
