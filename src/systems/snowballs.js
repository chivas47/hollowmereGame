// 134e: snowballs (data/weatherMoves.js SNOWBALL). On a snow day the children throw them at each other when both are
// out on the map you are on, and once a day Pip throws one at you. Looks only, its own rolls, nothing saved.
import { G, mapNow, me } from '../core/game.js';
import { addUpdater, addEntities } from '../core/registry.js';
import { on } from '../core/events.js';
import { KIDS, SNOWBALL } from '../data/weatherMoves.js';
import { MAPS } from '../data/maps.js';
import { r } from '../render/pixel.js';
import { rng } from '../core/random.js';
import { NPCRT } from './npcs.js';
import { emote, emoteOf } from './emotes.js';
import { tileOf, playerTile } from './world.js';
import { skyIn } from '../data/weather.js';   // 271

const roll = rng(0x5b011);
const flying = [];   // { x0, y0, x1, y1, t, at: id | 'farmer' }
let next = 0, atYou = 0;

// A thrower and a target among the people out in the snow (tiles apart at most SNOWBALL.range), or null.
export function snowPair(kids, range = SNOWBALL.range) {
  for (const a of kids) for (const b of kids) {
    if (a === b || a.map !== b.map) continue;
    if (Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty) <= range) return [a, b];
  }
  return null;
}
// Where a snowball is k (0 to 1) through its flight: a straight line with an arc on top.
export function arcAt(b, k) {
  return { x: b.x0 + (b.x1 - b.x0) * k, y: b.y0 + (b.y1 - b.y0) * k - Math.sin(k * Math.PI) * SNOWBALL.arc };
}

const outside = (n) => n.visible && n.map === mapNow() && MAPS[n.map] && !MAPS[n.map].base;
function toss(from, to, at) { flying.push({ x0: from.x, y0: from.y - 10, x1: to.x, y1: to.y - 8, t: 0, at }); }

addUpdater((dt) => {
  for (let i = flying.length - 1; i >= 0; i--) {
    const b = flying[i];
    if ((b.t += dt / SNOWBALL.flight) < 1) continue;
    flying.splice(i, 1);
    if (b.at !== 'farmer' && !emoteOf(b.at)) emote(b.at, roll() < 0.5 ? 'surprise' : 'happy');
  }
  if (skyIn(mapNow(), G.S.weather) !== 'snow' || G.cut) return;
  const kids = NPCRT.filter((n) => KIDS.includes(n.id) && outside(n) && G.talking !== n.id).map((n) => ({ n, map: n.map, ...tileOf(n.x, n.y) }));
  if ((next -= dt) <= 0 && kids.length > 1) {
    next = SNOWBALL.every[0] + roll() * (SNOWBALL.every[1] - SNOWBALL.every[0]);
    const pair = snowPair(roll() < 0.5 ? kids : [...kids].reverse());
    if (pair) { toss(pair[0].n, pair[1].n, pair[1].n.id); emote(pair[0].n.id, 'happy'); }
  }
  const pip = kids.find((k) => k.n.id === 'pip');   // once a day, at you
  if (pip && atYou !== G.S.day) {
    const meTile = playerTile();
    if (Math.abs(meTile.tx - pip.tx) + Math.abs(meTile.ty - pip.ty) <= SNOWBALL.range - 2) { atYou = G.S.day; toss(pip.n, { x: me().x, y: me().y }, 'farmer'); emote('pip', 'happy'); }
  }
});
on('map:changed', () => { flying.length = 0; });

// A snowball: a white ball and its shadow on the ground below, a puff where it lands.
addEntities(() => flying.map((b) => ({
  y: b.y0 + (b.y1 - b.y0) * b.t + 12,
  draw: (c) => {
    const p = arcAt(b, b.t), x = Math.round(p.x), y = Math.round(p.y);
    r(c, Math.round(b.x0 + (b.x1 - b.x0) * b.t), Math.round(b.y0 + (b.y1 - b.y0) * b.t) + 9, 2, 1, 'rgba(0,0,0,.18)');
    r(c, x, y, 2, 2, '#f4f8fc'); r(c, x + 1, y + 1, 1, 1, '#c8d4e0');
    if (b.t > 0.85) { const s = Math.round((b.t - 0.85) * 20); r(c, x - s, y - 1, 1, 1, '#eef3f8'); r(c, x + 1 + s, y, 1, 1, '#eef3f8'); }
  },
})));
