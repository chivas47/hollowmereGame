// Chicken coop: placed on the farm once built, coop animals wander the yard (inside on wet and winter days, 137e),
// a fed animal petted on the day its product is due gives it the next morning; products wait in the coop.
// The shared rules (levels, friendship, grazing, quality) are in systems/livestock.js.
import { G, mapNow, me } from '../core/game.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addUpdater, addEntities, addPrompt, addStanders } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { COOP } from '../data/upgrades.js';
import { drawHeart } from '../render/sprites.js';
import { drawBeast } from '../render/beasts.js';
import { newLife, live, frameOf } from './beastLife.js';
import { heartOver } from '../data/beasts.js';
import { pick } from './livestock.js';
import { placeBuilding } from './sites.js';
import { night, collect, buyLivestock, pet, kindOf, penOf, penPoint, wander, wanderPoint, apart, pettedNote, handPetted } from './livestock.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { tendsSoil, breaksGround } from './world.js';   // a soil tool in hand passes over whoever stands on farm ground

const SPEED = 14;

const placeCoop = () => placeBuilding('coop');   // systems/sites.js writes the tiles wherever it stands

const built = () => G.S.built.coop === true;
let pen = null;   // 137e: the yard, or the coop's floor on a wet or winter day (systems/livestock.js penOf)
const randomYardPoint = () => penPoint(pen);

// Runtime positions, one per chicken in the save.
export const flock = [];   // exported for tools/balance.mjs and tests
function syncFlock() {
  const now = penOf('coop');
  if (pen?.map !== now.map) flock.length = 0;   // moved in or out: they start somewhere on the new ground
  pen = now;
  while (flock.length < G.S.chickens.length) {
    const p = randomYardPoint();
    const c = { x: p.x, y: p.y, wait: Math.random() * 2, dir: 'right', life: newLife() }, at = apart(pen, p, c, flock);
    flock.push(Object.assign(c, { x: at.x, y: at.y, tx: at.x, ty: at.y }));
  }
  flock.length = G.S.chickens.length;
}

on('game:loaded', () => { flock.length = 0; });
on('site:moved', (key) => { if (key === 'coop') flock.length = 0; });
on('game:reset', () => { flock.length = 0; });

// Each coop animal eats 1 feed a night, or grazes a grass tuft in the yard (systems/livestock.js).
on('day:end', (report) => {
  const out = night('coop');
  report.coop = out.made; report.hungryHens = out.hungry; report.grazed = (report.grazed || 0) + out.grazed;
});

on('day:start', (report) => {
  if (G.S.built.coop === 'pending') { G.S.built.coop = true; report.built = 'chicken coop'; placeCoop(); }
});

addUpdater((dt) => {
  if (!built()) return;
  syncFlock();
  flock.forEach((c, i) => {
    const near = mapNow() === pen.map && Math.hypot(me().x - c.x, me().y - c.y) < 22, still = near || c.wait > 0;
    const kind = G.S.chickens[i] ? kindOf(G.S.chickens[i]) : 'chicken';
    if (still) live(c.life, kind, dt, { near, wait: near ? Infinity : c.wait, time: G.S.time });
    if (near) return;   // hold still so the player can pet
    if (c.wait > 0) { c.wait -= dt; return; }
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
    if (d < 1) {   // 146: where next and how long first, by temperament
      const w = G.S.chickens[i] ? wander(G.S.chickens[i]) : { wait: 1, near: 0 }, near = mapNow() === pen.map ? w.near : 0;
      const to = wanderPoint(pen, near, me().x, me().y), p = near ? to : apart(pen, to, c, flock);
      c.tx = p.x; c.ty = p.y; c.wait = (1 + Math.random() * 3) * w.wait; return;
    }
    const step = Math.min(d, SPEED * dt);
    c.x += (dx / d) * step; c.y += (dy / d) * step;
    if (Math.abs(dx) > 0.5) c.dir = dx < 0 ? 'left' : 'right';
    live(c.life, kind, dt, { moved: step });
  });
});

addEntities(() => (!built() || mapNow() !== pen?.map ? [] : flock.map((c, i) => ({
  y: c.y,
  shadow: casterOf(G.S.chickens[i] ? kindOf(G.S.chickens[i]) : 'chicken', c.x, c.y),
  draw: (ctx) => {
    const st = G.S.chickens[i], kind = st ? kindOf(st) : 'chicken';
    drawBeast(ctx, kind, c.x, c.y, c.dir === 'left', frameOf(c.life, kind));
    if (st && st.pet !== G.S.day) drawHeart(ctx, c.x, heartOver(kind, c.y));
  },
}))));

addStanders((map) => (map === pen?.map ? flock : null));   // 433

// Petting. USE.coopAnimal: below neighbours, above everything on the ground.
addInteraction(USE.coopAnimal, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty, mapId } = ctx;
  if (!built() || mapId !== pen?.map) return false;
  const i = pick(flock, G.S.chickens, tx, ty);
  if (i < 0) return false;
  const hen = G.S.chickens[i];
  if (handPetted(hen) && breaksGround(ctx)) return false;   // 433
  if (handPetted(hen)) { notify(`${hen.name} is already content today.`); return true; }   // 149: the auto-petter's pet leaves room for yours
  pet(hen);
  notify(`You pet ${hen.name}. ${pettedNote(hen)}`);   // 146: as its temperament takes it
  emit('gather', { skill: 'ranching', xp: 2 });
  emit('sfx', 'pet');
  changed();
  return true;
});

// 137e: what Use does, so an animal beside a nest box or the trough is petted, not the box looked at (systems/reach.js).
addPrompt(USE.coopAnimal, (ctx) => { if (tendsSoil(ctx)) return null; const { tx, ty, mapId } = ctx;
  if (!built() || mapId !== pen?.map) return null;
  const hen = G.S.chickens[pick(flock, G.S.chickens, tx, ty)];
  return hen && !handPetted(hen) ? `Pet ${hen.name}` : null;
});

// v98: the coop's door takes you inside; the feed hopper there opens the coop dialog (systems/venues.js).

// Kept for tools/balance.mjs and older callers: buying a chicken and collecting the coop.
export const buyChicken = () => !!buyLivestock('chicken');

export function buyFeed(n) {
  const S = me(), cost = COOP.feedCost * n;
  if (S.gold < cost) return false;
  pay(cost); S.feed += n;
  changed();
  return true;
}

export const collectEggs = () => collect('coop');
