// Barn: ordered at Bram's workbench, built overnight by the west fence.
// Barn animals wander the yard (inside on wet and winter days, 137e). Each night every animal eats 1 hay from the loft or grazes;
// a fed animal petted on the day its product is due gives it the next morning, collected at the barn.
// The shared rules (levels, friendship, grazing, quality, pail and shears) are in systems/livestock.js.
import { G, mapNow, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addUpdater, addEntities, addPrompt } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { BARN } from '../data/upgrades.js';
import { drawAnimal, drawHeart } from '../render/sprites.js';
import { placeBuilding } from './sites.js';
import { affordable } from './upgrades.js';
import { night, collect, buyLivestock, pet, animalDef, penOf, penPoint, pick, wander, wanderPoint, pettedNote, handPetted } from './livestock.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { tendsSoil } from './world.js';   // a soil tool in hand passes over whoever stands on farm ground

const SPEED = 10;

const placeBarn = () => placeBuilding('barn');   // systems/sites.js writes the tiles wherever it stands

export const barnBuilt = () => G.S.built.barn === true;
let pen = null;   // 137e: the yard, or the barn's floor on a wet or winter day (systems/livestock.js penOf)
const randomYardPoint = () => penPoint(pen);

export const herd = [];   // exported for tools/balance.mjs and tests
function syncHerd() {
  const now = penOf('barn');
  if (pen?.map !== now.map) herd.length = 0;   // moved in or out: they start somewhere on the new ground
  pen = now;
  while (herd.length < G.S.animals.length) {
    const p = randomYardPoint();
    herd.push({ x: p.x, y: p.y, tx: p.x, ty: p.y, wait: Math.random() * 3, dir: 'left', moving: false });
  }
  herd.length = G.S.animals.length;
}

on('game:loaded', () => { herd.length = 0; });
on('site:moved', (key) => { if (key === 'barn') herd.length = 0; });
on('game:reset', () => { herd.length = 0; });

on('day:end', (report) => {
  const out = night('barn');
  report.barn = out.made; report.hungry = out.hungry; report.noTool = out.noTool; report.grazed = (report.grazed || 0) + out.grazed;
});

on('day:start', (report) => {
  if (G.S.built.barn === 'pending') { G.S.built.barn = true; report.built = report.built ? `${report.built} and barn` : 'barn'; placeBarn(); }
});

addUpdater((dt) => {
  if (!barnBuilt()) return;
  syncHerd();
  herd.forEach((a, i) => {
    a.moving = false;
    if (mapNow() === pen.map && Math.hypot(me().x - a.x, me().y - a.y) < 24) return;   // hold still to be petted
    if (a.wait > 0) { a.wait -= dt; return; }
    const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
    if (d < 1) {   // 146: where next and how long first, by temperament
      const w = G.S.animals[i] ? wander(G.S.animals[i]) : { wait: 1, near: 0 }, p = wanderPoint(pen, mapNow() === pen.map ? w.near : 0, me().x, me().y);
      a.tx = p.x; a.ty = p.y; a.wait = (2 + Math.random() * 4) * w.wait; return;
    }
    const step = Math.min(d, SPEED * dt);
    a.x += (dx / d) * step; a.y += (dy / d) * step;
    if (Math.abs(dx) > 0.5) a.dir = dx < 0 ? 'left' : 'right';
    a.moving = true;
  });
});

addEntities(() => (!barnBuilt() || mapNow() !== pen?.map ? [] : herd.map((a, i) => ({
  y: a.y,
  shadow: casterOf('animal', a.x, a.y),
  draw: (c) => {
    const st = G.S.animals[i]; if (!st) return;
    drawAnimal(c, a.x, a.y, a.dir, a.moving, st.kind);
    if (st.pet !== G.S.day) drawHeart(c, a.x, a.y - 2);
  },
}))));

// Petting. USE.barnAnimal: just below chickens (coopAnimal), above everything on the ground.
addInteraction(USE.barnAnimal, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty, mapId } = ctx;
  if (!barnBuilt() || mapId !== pen?.map) return false;
  const i = pick(herd, G.S.animals, tx, ty);
  if (i < 0) return false;
  const st = G.S.animals[i];
  if (handPetted(st)) { notify(`${st.name} is already content today.`); return true; }   // 149: the auto-petter's pet leaves room for yours
  pet(st);
  const tool = animalDef(st.kind).tool;
  const note = tool && !G.S.ranch[tool] ? `It has nothing for you without ${tool === 'pail' ? 'a milk pail' : 'shears'} from the barn.`
    : G.S.hay > 0 ? '' : 'The loft is out of hay: it needs hay or grass tonight.';
  notify(`You pet ${st.name}. ${pettedNote(st)} ${note}`.trim());   // 146
  emit('gather', { skill: 'ranching', xp: 2 });
  emit('sfx', 'pet');
  changed();
  return true;
});

// 137e: what Use does, so an animal beside a stall or the trough is petted, not the stall looked at (systems/reach.js).
addPrompt(USE.barnAnimal, (ctx) => { if (tendsSoil(ctx)) return null; const { tx, ty, mapId } = ctx;
  if (!barnBuilt() || mapId !== pen?.map) return null;
  const st = G.S.animals[pick(herd, G.S.animals, tx, ty)];
  return st && !handPetted(st) ? `Pet ${st.name}` : null;
});

// v98: the barn's door takes you inside; the hay hopper there opens the barn dialog (systems/venues.js).

export function orderBarn() {
  const S = me();
  if (S.built.barn || !affordable(BARN.cost, BARN.needs)) return false;
  S.gold -= BARN.cost;
  Object.entries(BARN.needs).forEach(([k, n]) => { S.bag[k] -= n; });
  S.built.barn = 'pending';
  notify('Bram will build the barn tonight.');
  changed();
  return true;
}

export const buyAnimal = (kind) => buyLivestock(kind);

export function buyHay(n) {
  const S = me(), cost = BARN.hayCost * n;
  if (S.gold < cost) return false;
  S.gold -= cost; S.hay += n;
  changed();
  return true;
}

export const collectMilk = () => collect('barn');
