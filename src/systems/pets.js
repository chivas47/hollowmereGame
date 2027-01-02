// The farm pet: a cat, dog or turtle from the new game screen. It wanders near the house, likes a
// daily pat and a filled water bowl (fill it with the watering can), and at high friendship it
// sometimes leaves a gift. Hats from the stall can be put on it. G.S.pet holds the save.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addInteraction, addLayer, addUpdater, addEntities, addStanders } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { FORAGE } from '../data/forage.js';
import { ITEMS } from '../data/items.js';
import { PET, PET_LOOKS, PET_NAMES, PET_HATS } from '../data/pets.js';
import { drawHeart } from '../render/sprites.js';
import { drawPet } from '../render/beasts.js';
import { newLife, live, frameOf } from './beastLife.js';
import { heartOver } from '../data/beasts.js';
import { r } from '../render/pixel.js';
import { tileOf, solidAt, tendsSoil, breaksGround } from './world.js';
import { addItem } from './quality.js';
import { WEATHER } from '../data/weather.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { TILE } from '../data/tiles.js';

export const hearts = (p) => Math.floor((p?.friend || 0) / PET.heart);
export const pos = { x: 0, y: 0, tx: 0, ty: 0, wait: 0, dir: 'right', life: newLife() };   // exported for tests
// 137e: a wet day keeps it on the porch; otherwise it roams the yard by the house.
export const sheltering = () => !!WEATHER[G.S.weather]?.waters;
const roamPoint = () => {
  const [x0, y0, x1, y1] = sheltering() ? PET.porch : PET.roam;
  return { x: (x0 + Math.random() * (x1 - x0)) * T + 8, y: (y0 + Math.random() * (y1 - y0)) * T + 12 };
};
// The morning greeting: the day it last ran up to you, and how long its heart still shows.
const greet = { day: 0, heart: 0 };
export const greeting = () => mapNow() === 'farm' && greet.day !== G.S.day && G.S.time < PET.greet.until && !G.cut;

// New farms get their pet from the profile; saves from before v23 get one from the default profile.
on('game:loaded', () => {
  const S = me();
  if (!S.pet && S.profile) {
    const kind = PET_LOOKS[S.profile.pet] ? S.profile.pet : 'cat';
    S.pet = { kind, look: Math.min(2, S.profile.petLook || 0), name: S.profile.petName || PET_NAMES[kind], friend: 0, patDay: 0, bowlDay: 0, hat: null, hats: [] };
  }
  delete S.soil[`${PET.bowlAt.x},${PET.bowlAt.y}`];   // the bowl's tile
  const p = roamPoint(); Object.assign(pos, p, { tx: p.x, ty: p.y });
  greet.day = 0; greet.heart = 0;
});
// A wet morning starts it under the eaves (no dice rolled: the balance bot's seeded runs stay comparable).
on('day:start', () => { if (!sheltering()) return; const [x0, y0, x1, y1] = PET.porch, x = ((x0 + x1) / 2) * T + 8, y = ((y0 + y1) / 2) * T + 12; Object.assign(pos, { x, y, tx: x, ty: y, wait: 0 }); });

// Overnight: a filled bowl adds friendship; a close pet may leave a gift.
on('day:end', () => { const p = G.S.pet; if (p && p.bowlDay === G.S.day) p.friend = Math.min(PET.max, p.friend + PET.bowl); });
on('day:start', (report) => {
  const p = G.S.pet;
  if (!p || p.friend < PET.giftFrom || Math.random() >= PET.giftChance) return;
  const pool = [...Object.keys(FORAGE).filter((k) => FORAGE[k].season === today().season), 'fiber', 'stone'];
  const item = pool[Math.floor(Math.random() * pool.length)];
  addItem(item, 1);
  report.petGift = { name: p.name, item: ITEMS[item].name };
});

addUpdater((dt) => {
  if (!G.S.pet) return;
  const kind = G.S.pet.kind;
  if (greet.heart > 0) greet.heart -= dt;
  if (greeting()) {   // 137e: runs up to you, then a heart, then back to its day
    const dx = me().x - pos.x, dy = me().y - pos.y, d = Math.hypot(dx, dy);
    if (d <= PET.greet.near) { greet.day = G.S.day; greet.heart = PET.greet.show; pos.tx = pos.x; pos.ty = pos.y; pos.wait = PET.greet.show; return; }
    const step = Math.min(d - PET.greet.near + 1, PET.greet.speed * dt);
    pos.x += (dx / d) * step; pos.y += (dy / d) * step; live(pos.life, kind, dt, { moved: step });
    if (Math.abs(dx) > 0.5) pos.dir = dx < 0 ? 'left' : 'right';
    return;
  }
  const near = mapNow() === 'farm' && Math.hypot(me().x - pos.x, me().y - pos.y) < 22;
  if (near || pos.wait > 0) live(pos.life, kind, dt, { near, wait: near ? Infinity : pos.wait, time: G.S.time });
  if (near) return;   // sits still to be patted
  if (pos.wait > 0) { pos.wait -= dt; return; }
  const dx = pos.tx - pos.x, dy = pos.ty - pos.y, d = Math.hypot(dx, dy);
  if (d < 1) { const p = roamPoint(); pos.tx = p.x; pos.ty = p.y; pos.wait = 2 + Math.random() * 5; return; }
  const step = Math.min(d, 16 * dt), nx = pos.x + (dx / d) * step, ny = pos.y + (dy / d) * step;
  if (solidAt(nx, ny - 2)) { pos.tx = pos.x; pos.ty = pos.y; return; }
  pos.x = nx; pos.y = ny; live(pos.life, kind, dt, { moved: step });
  if (Math.abs(dx) > 0.5) pos.dir = dx < 0 ? 'left' : 'right';
});

export function patPet() {
  const p = G.S.pet;
  if (!p || p.patDay === G.S.day) return false;
  p.patDay = G.S.day; p.friend = Math.min(PET.max, p.friend + PET.pat);
  emit('pet:patted', p);   // 138d (systems/restore.js)
  emit('sfx', 'pet');
  notify(`You pat ${p.name}. ${p.kind === 'cat' ? 'Purring.' : p.kind === 'dog' ? 'Tail going like mad.' : 'A slow, content blink.'}`);
  changed();
  return true;
}

export function fillBowl() {
  const S = me(), p = S.pet;
  if (!p || p.bowlDay === S.day) { notify('The bowl is already full.'); return false; }
  if (S.water <= 0) { notify('The can is empty. Refill it at the well.'); return false; }
  S.water--; p.bowlDay = S.day;
  emit('sfx', 'can');
  notify(`You fill ${p.name}'s water bowl.`);
  changed();
  return true;
}

export function buyHat(k) {
  const S = me(), h = PET_HATS[k];
  if (!h || !S.pet || S.pet.hats.includes(k) || S.gold < h.cost) return false;
  pay(h.cost); S.pet.hats.push(k); S.pet.hat = k;
  changed();
  return true;
}

addStanders((map) => (map === 'farm' && G.S.pet ? [pos] : null));

// Facing the pet: a pat, or its dialog once patted. USE.pet: just above chickens (coopAnimal).
addInteraction(USE.pet, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty, mapId } = ctx;
  if (mapId !== 'farm' || !G.S.pet) return false;
  const t = tileOf(pos.x, pos.y);
  if (t.tx !== tx || t.ty !== ty) return false;
  if (G.S.pet.patDay === G.S.day && breaksGround(ctx)) return false;   // 433
  if (!patPet()) emit('ui:pet');
  return true;
});

// The bowl: the can fills it, anything else shows the pet. USE.fixture, the band for things you open.
addInteraction(USE.fixture, ({ tile, mapId, item }) => {
  if (tile !== TILE.petBowl || mapId !== 'farm' || !G.S.pet) return false;
  if (item === 'can') fillBowl(); else emit('ui:pet');
  return true;
});

addLayer(11, (c) => {
  if (mapNow() !== 'farm' || G.S.pet?.bowlDay !== G.S.day) return;
  const X = PET.bowlAt.x * T, Y = PET.bowlAt.y * T;
  r(c, X + 5, Y + 8, 6, 2, '#69aedb'); r(c, X + 6, Y + 8, 2, 1, '#bfe0f2');
});

addEntities(() => {
  const p = G.S.pet;
  if (!p || mapNow() !== 'farm') return [];
  return [{ y: pos.y, shadow: casterOf(p.kind, pos.x, pos.y), draw: (c) => {
    drawPet(c, p.kind, PET_LOOKS[p.kind][p.look] || PET_LOOKS[p.kind][0], pos.x, pos.y, pos.dir === 'left', frameOf(pos.life, p.kind), PET_HATS[p.hat]?.color);
    if (greet.heart > 0) drawHeart(c, pos.x, heartOver(p.kind, pos.y));
  } }];
});
