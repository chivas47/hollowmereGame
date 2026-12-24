// v393 (roadmap 123d): the Smoke Peak's Smoke Crown: fumaroles and the banks of smoke they breathe (data/climbs.js smoke,
// FUMAROLE; MINE.smoke: a floor type may thicken it). Once the floor is finished, a few fumaroles stand on open ground
// far from the landing (never cutting a way off), and banks of smoke rise from them and drift with the floor's wind;
// one that drifts off the floor rises again from a fumarole. Inside a bank you see only `vision` px round you (a grey
// veil, under the ladders' signs, which glow through). A world updater: the smoke holds still in a cutscene.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, retile } from '../core/events.js';
import { addWorldUpdater, addLayer } from '../core/registry.js';
import { MAPS, sizeOf } from '../data/maps.js';
import { FUMAROLE } from '../data/climbs.js';
import { visible } from '../render/views.js';
import { drawVeil } from '../render/lighting.js';
import { ramp } from '../data/lighting.js';
import { MINE } from './mine.js';
import { distances, standOn } from './hollowGen.js';
import { TILE } from '../data/tiles.js';

let VENTS = [], BANKS = [], wind = [1, 0];
export const fumaroles = () => VENTS;
export const banks = () => BANKS;
const span = ([a, b], roll = Math.random) => a + roll() * (b - a);
function rise(roll = Math.random) {
  const [x, y] = VENTS[Math.floor(roll() * VENTS.length)] || [15, 10];
  return { x: x * T + 8, y: y * T + 8, r: span(MINE.smoke.radius, roll) * T };
}
// The floor's fumaroles and its first banks, spread along their drift.
export function laySmoke(g, roll) {
  VENTS = []; BANKS = [];
  const S = MINE.smoke;
  if (!S) return;
  const d = distances(g, 2, 1), open = [];
  g.forEach((row, y) => row.forEach((c, x) => { if (c === TILE.caveFloor && d[y][x] > 8) open.push([x, y]); }));
  for (let k = 0, want = Math.round(span(S.fumaroles, roll)); k < 200 && VENTS.length < want && open.length; k++) {
    const [x, y] = open.splice(Math.min(open.length - 1, Math.floor(roll() * open.length)), 1)[0];
    if (VENTS.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 6)) continue;
    if (standOn(g, x, y, FUMAROLE)) VENTS.push([x, y]);
  }
  const a = roll() * Math.PI * 2; wind = [Math.cos(a), Math.sin(a)];
  for (let i = 0, n = Math.round(span(S.banks, roll)); i < n; i++) {
    const b = rise(roll), k = roll() * 12 * T; b.x += wind[0] * k; b.y += wind[1] * k; BANKS.push(b);
  }
  retile('mine', VENTS);
}
on('mine:floor', ({ rng }) => { VENTS = []; BANKS = []; if (MINE.smoke) laySmoke(MAPS.mine.grid, rng); });
for (const ev of ['map:changed', 'game:loaded']) on(ev, () => { if (mapNow() !== 'mine') { VENTS = []; BANKS = []; } });

// Whether (px, py) in world pixels lies inside a bank of smoke.
export const inSmoke = (px, py) => BANKS.some((b) => Math.hypot(px - b.x, py - b.y) < b.r);
export function smokeTurn(dt) {
  if (mapNow() !== 'mine' || !MINE.smoke) return;
  const { w, h } = sizeOf('mine');
  for (let i = 0; i < BANKS.length; i++) {
    const b = BANKS[i];
    b.x += wind[0] * MINE.smoke.drift * dt; b.y += wind[1] * MINE.smoke.drift * dt;
    if (b.x < -b.r || b.y < -b.r || b.x > w * T + b.r || b.y > h * T + b.r) BANKS[i] = rise();   // off the floor: it rises again
  }
}
addWorldUpdater((dt) => { if (!G.paused) smokeTurn(dt); });

// The banks themselves, soft and grey over the floor (91), and the veil when you stand in one (94, under the signs).
addLayer(91, (c) => {
  if (mapNow() !== 'mine' || !BANKS.length) return;
  for (const b of BANKS) {
    const gr = c.createRadialGradient(b.x, b.y, b.r * 0.2, b.x, b.y, b.r);
    gr.addColorStop(0, 'rgba(120,116,112,.55)'); gr.addColorStop(1, 'rgba(120,116,112,0)');
    c.fillStyle = gr; c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
});
addLayer(94, (c) => {
  if (mapNow() !== 'mine' || !MINE.smoke) return;
  const p = G.view || me();
  if (!inSmoke(p.x, p.y - 8)) return;
  drawVeil(c, visible(), 'rgba(96,92,88,.94)', [{ x: p.x, y: p.y - 8, inner: MINE.smoke.vision * 0.4, outer: MINE.smoke.vision }], ramp);
});
