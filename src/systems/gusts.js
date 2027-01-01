// v392 (roadmap 123c): the Smoke Peak's Ash Slopes: gusts and ledges (data/climbs.js gust, ledge, LEDGE; MINE.gust: a
// floor type may make it fiercer and set its direction). Calm, then ash streams across the floor for `warn` seconds
// the way the wind will blow, then it blows for `blow` seconds, pushing you and every creature at `push` times your
// walking pace (you can lean against it). Step onto a ledge, pushed or not, and you drop back a floor: off floor 1, out
// of the Peak; it costs `ledge.hurt` of your health. A floor clock (systems/mine.js): the wind holds still in a cutscene.
import { G, mapNow, me } from '../core/game.js';
import { emit, notify, changed } from '../core/events.js';
import { addLayer } from '../core/registry.js';
import { r } from '../render/pixel.js';
import { MAPS } from '../data/maps.js';
import { LEDGE } from '../data/climbs.js';
import { zoneOf } from '../data/zones.js';
import { MINE, enterMine, leaveMine, addFloorClock, onFloorGone } from './mine.js';
import { moveBox, playerTile } from './world.js';
import { everyoneOn } from './partner.js';
import { creaturesOn, shove } from './monsters.js';

const WALK = 62;   // px a second (systems/player.js)
const DIR = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
let phase = 'calm', t = null, dir = 'down';
onFloorGone(() => { phase = 'calm'; t = null; });
export const gustNow = () => ({ phase, dir });
const span = ([a, b]) => a + Math.random() * (b - a);
function pickDir(G0) {
  if (G0.from) return G0.from;
  const w = Object.entries(G0.dirs), total = w.reduce((s, [, n]) => s + n, 0);
  let k = Math.random() * total;
  for (const [d, n] of w) if ((k -= n) < 0) return d;
  return 'down';
}
// Drops you back a floor (off floor 1, out of the Peak), hurt.
export function tumble() {
  const S = me(), hurt = zoneOf(MINE.zone).bands?.of(MINE.floor)?.ledge?.hurt ?? 0.05;
  S.hp = Math.max(1, S.hp - Math.round(S.maxHp * hurt));
  emit('sfx', 'hurt');
  if (MINE.floor > 1) { enterMine(MINE.floor - 1, MINE.zone); notify(`You go over the edge and tumble down to ${MAPS.mine.name}.`); }
  else { leaveMine(); notify('You go over the edge and tumble all the way down to the mountain\'s foot.'); }
  changed();
}
export function gustTurn(dt) {
  if (mapNow() !== 'mine' || !MINE.gust) return;
  let fell = false;
  everyoneOn('mine', () => { const { tx, ty } = playerTile(); if (!fell && MAPS.mine.grid[ty]?.[tx] === LEDGE) { fell = true; tumble(); } });   // 449: either farmer
  if (fell) return;
  const Gu = MINE.gust;
  if (t === null) t = span(Gu.every);
  if ((t -= dt) > 0) {
    if (phase === 'blow') { const [dx, dy] = DIR[dir], v = Gu.push * WALK * dt; everyoneOn('mine', () => moveBox(me(), dx * v, dy * v)); for (const m of creaturesOn('mine')) shove(m, dx * v, dy * v); }
    return;
  }
  if (phase === 'calm') { phase = 'warn'; dir = pickDir(Gu); t = Gu.warn; }
  else if (phase === 'warn') { phase = 'blow'; t = Gu.blow; }
  else { phase = 'calm'; t = span(Gu.every); }
}
addFloorClock(gustTurn);

// The wind made visible over everything (93): streaks of ash, faint while it rises, thick while it blows.
addLayer(93, (c) => {
  if (mapNow() !== 'mine' || !MINE.gust || phase === 'calm') return;
  const v = G.drawing || { cam: 0, camY: 0, w: 640, h: 360 }, now = performance.now() / 1000, [dx, dy] = DIR[dir];
  const n = phase === 'blow' ? 120 : 45, a = phase === 'blow' ? 0.75 : 0.45, x0 = v.cam ?? 0, y0 = v.camY ?? 0, W = v.w ?? 640, H = v.h ?? 360;
  for (let i = 0; i < n; i++) {
    const s = (i * 97) % 1000 / 1000, q = (i * 61) % 1000 / 1000, run = (now * (phase === 'blow' ? 220 : 90) + s * 1000) % (dx ? W : H);
    const x = x0 + (dx ? (dx > 0 ? run : W - run) : q * W), y = y0 + (dy ? (dy > 0 ? run : H - run) : q * H);
    r(c, Math.round(x), Math.round(y), dx ? 16 : 2, dy ? 16 : 2, `rgba(232,228,220,${a})`);   // a streak of ash, long along the wind
    r(c, Math.round(x) + (dx ? -6 * dx : 0), Math.round(y) + (dy ? -6 * dy : 0), dx ? 5 : 1, dy ? 5 : 1, `rgba(232,228,220,${a * 0.5})`);   // its trailing wisp
  }
});
