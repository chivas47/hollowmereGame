// v164 (roadmap 75f): Pudding, the village cat (data/atmosphere.js CAT). Drawn only and worked out from the date and
// the hour, so nothing is saved: where she is, where she is walking to, and whether she is asleep. Facing her and
// pressing Use pets her (USE.landmark: above the sword, below casting).
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { notify } from '../core/events.js';
import { addEntities, addInteraction, addPrompt, addUpdater } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { CAT } from '../data/atmosphere.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { hedgeSize } from '../render/hedges.js';   // 342: she lies on top of one
import { FRAMES } from '../data/beasts.js';
import { rng } from '../render/pixel.js';
import { drawPet } from '../render/beasts.js';
import { newLife, live, frameOf } from './beastLife.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { tendsSoil } from './world.js';   // a soil tool in hand passes over whoever stands on farm ground

const indoors = () => ['rain', 'storm', 'snow'].includes(G.S.weather);
const spotAt = (day, block) => CAT.spots[Math.floor(rng(day * 97 + block * 13)() * CAT.spots.length)];

// Where Pudding is at minute t of day d: null when she is in, else { x, y, asleep } in pixels, walking between spots
// for the first CAT.walk minutes of each block.
export function catAt(day, t, weather = 'sun') {
  if (t < CAT.from || t >= CAT.to || ['rain', 'storm', 'snow'].includes(weather)) return null;
  const block = Math.floor((t - CAT.from) / CAT.every), into = t - CAT.from - block * CAT.every;
  const [tx, ty] = spotAt(day, block), here = { x: tx * T + 8, y: ty * T + 9 };
  const asleep = t >= CAT.nap[0] && t < CAT.nap[1];
  if (!block || into >= CAT.walk) return { ...here, asleep, moving: false };
  const [fx, fy] = spotAt(day, block - 1), k = into / CAT.walk;
  return { x: fx * T + 8 + (here.x - fx * T - 8) * k, y: fy * T + 9 + (here.y - fy * T - 9) * k, asleep: false, moving: true };
}

const now = () => (mapNow() === CAT.map && !indoors() ? catAt(G.S.day, G.S.time, G.S.weather) : null);

const life = newLife();
const at = { x: 0, y: 0, left: false };   // where she was, to know how far she walked and which way she faces
addUpdater((dt) => {
  const p = now(); if (!p) return;
  const dx = p.x - at.x, d = Math.hypot(dx, p.y - at.y), walks = p.moving && d < T;
  if (walks && Math.abs(dx) > 0.01) at.left = dx < 0;
  live(life, 'cat', dt, { moved: walks ? d : 0, near: Math.hypot(me().x - p.x, me().y - p.y) < 22, time: G.S.time });
  at.x = p.x; at.y = p.y;
});
addEntities(() => { const p = now(), up = p && MAPS[CAT.map].grid[Math.floor(p.y / T)]?.[Math.floor(p.x / T)] === TILE.hedge ? hedgeSize(CAT.map).lift : 0; return p ? [{ y: p.y + 4, shadow: casterOf('cat', p.x, p.y), draw: (c) => drawPet(c, 'cat', CAT.look, p.x, p.y - up, at.left, p.asleep ? FRAMES.rest : frameOf(life, 'cat')) }] : []; });

const facingCat = (tx, ty) => { const p = now(); return p && !p.moving && Math.floor(p.x / T) === tx && Math.floor(p.y / T) === ty; };
addInteraction(USE.landmark, (ctx) => { if (tendsSoil(ctx)) return false; const { tx, ty } = ctx;
  if (!facingCat(tx, ty)) return false;
  notify(CAT.pet[(G.S.day + G.S.time) % CAT.pet.length]);
  return true;
});
addPrompt(USE.landmark, (ctx) => (!tendsSoil(ctx) && facingCat(ctx.tx, ctx.ty) ? `Pet ${CAT.name}` : null));
