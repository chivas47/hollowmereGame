// Roadmap 204: Mournfield (data/mournfield.js): the epitaphs, the Founders' Court with its bolted gate, the four stone
// mourners and the tomb they open; and what stands tall there (yews, the chapel's walls, the mourners), drawn sorted
// with everyone, and its lamps and grave candles after dark.
// Saved in G.S.dusk.yard: gate, tomb. Which way each mourner looks is not: leaving the graveyard turns them back.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addWorldUpdater, addInteraction, addEntities, addLight } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { HEADSTONE } from '../data/duskmarch.js';
import { YARD, SIDES, MOURNER, COURT_GATE, COURT_GATE_OPEN, TOMB, TOMB_OPEN, OPEN_GRAVE, NAMED, epitaphAt } from '../data/mournfield.js';
import { ITEMS } from '../data/items.js';
import { SEE_THROUGH } from '../data/caveHeight.js';
import { visible } from '../render/views.js';
import { standing, drawStanding, TALL, CASTS } from '../render/graveyard.js';
import { casterOf } from './castshadows.js';
import { raise, alive } from './catacombs.js';
import { addItem } from './quality.js';
import { rewrite } from './world.js';
import { lightAt } from './lighting.js';
import { dateParts } from '../core/time.js';

const ID = YARD.map, Y = () => G.S.dusk.yard;
export const run = {};   // never saved: sides (each mourner's), turning (seconds left of each one's turn), guard, open
const reset = () => Object.assign(run, { sides: YARD.mourners.map((m) => m.start), turning: YARD.mourners.map(() => 0), guard: null, open: false });
reset();
export const solved = () => run.sides.every((s, i) => s === YARD.mourners[i].side);

export function setYard() { rewrite(ID, layYard); }
function layYard() {
  const g = MAPS[ID].grid, y = Y();
  for (const [a, b] of YARD.gate) g[b][a] = y.gate ? COURT_GATE_OPEN : COURT_GATE;
  g[YARD.tomb.y][YARD.tomb.x] = y.tomb || run.open ? TOMB_OPEN : TOMB;
}
const begin = () => { if (!G.S?.dusk?.yard) return; reset(); if (Y().tomb) run.sides = YARD.mourners.map((m) => m.side); setYard(); };
on('game:loaded', begin);
on('game:reset', begin);
on('day:start', begin);
on('map:changed', () => { if (G.S?.dusk?.yard && ![G.S, G.P2].some((f) => f?.map === ID)) begin(); });

export function turnMourner(i) {
  const m = YARD.mourners[i];
  if (Y().tomb || run.open || run.guard) { notify('It will not turn any more. It has found what it was looking for.'); return; }
  run.sides[i] = SIDES[(SIDES.indexOf(run.sides[i]) + 1) % SIDES.length]; run.turning[i] = 0.5; emit('sfx', 'pick');
  if (!solved()) { notify(`You lean on ${m.who}. Stone grinds on stone. Now it looks ${run.sides[i]}.`); return; }
  run.guard = raise(ID, YARD.guard); emit('sfx', 'hurt');
  notify('All four look where they looked in life. Something knocks, slowly, from inside the founders\' tomb, and the court gives up its dead!');
}
export function openTomb() {
  if (Y().tomb) { notify('The founders\' tomb lies open, and empty but for the founders.'); return; }
  if (!run.open) { notify(run.guard ? 'Not with the dead at your back.' : '"WE WHO CLEARED THIS VALLEY. LET THOSE WHO WEEP FOR US LOOK WHERE THEY LOOKED IN LIFE, AND WE WILL OPEN." Round it stand four stone mourners: a soldier, a mother, a child, a monk.'); return; }
  Y().tomb = true; setYard(); emit('sfx', 'levelup');
  for (const [k, n] of Object.entries(YARD.loot)) addItem(k, n);
  notify(`Laid at the founders' feet: ${Object.entries(YARD.loot).map(([k, n]) => `${n} ${(ITEMS[k]?.name || k).toLowerCase()}`).join(', ')}.`);
  changed();
}
export function tryGate() {
  if (Y().gate) return;
  if (me().y / T > YARD.gate[0][1]) { notify('The gate of the Founders\' Court. It is bolted on the inside, and the bolt is bright, as if it were used. There must be another way in: from under.'); return; }
  Y().gate = true; setYard(); emit('sfx', 'door');
  notify('You draw the bolt. The gate of the Founders\' Court swings open, and will stay so.');
  changed();
}

addInteraction(USE.landmark, ({ tx, ty, mapId, item }) => {
  if (mapId !== ID) return false;
  const t = MAPS[ID].grid[ty]?.[tx];
  if (t === MOURNER) { turnMourner(YARD.mourners.findIndex((m) => m.x === tx && m.y === ty)); return true; }
  if (t === TOMB || t === TOMB_OPEN) { openTomb(); return true; }
  if (t === COURT_GATE) { tryGate(); return true; }
  if (t === NAMED) { notify(YARD.mourners.find(({ grave: [x, y] }) => x === tx && y === ty)?.text || ''); return true; }
  if (item === 'sword') return false;   // a swing among the graves stays a swing
  if (t === HEADSTONE) { notify(epitaphAt(tx, ty)); return true; }
  if (t === OPEN_GRAVE) { notify('An open grave. The soil was thrown out from below.'); return true; }
  return false;
});
addWorldUpdater((dt) => {
  for (let i = 0; i < run.turning.length; i++) if (run.turning[i] > 0) run.turning[i] = Math.max(0, run.turning[i] - dt);
  if (run.guard && me()?.map === ID && !alive(run.guard)) {
    run.guard = null; run.open = true; setYard(); emit('sfx', 'chime');
    notify('The last of them falls, and the lid of the founders\' tomb slides aside.');
  }
});

// ---- what stands (272: graveyard.png; render/graveyard.js standing() says what a tile stands up) ----
addEntities(() => {
  if (mapNow() !== ID) return [];
  const v = visible(), g = MAPS[ID].grid, out = [], snow = dateParts(G.S.day).season === 'Winter', feet = [G.S, G.P2].filter((f) => f?.map === ID);
  const now = { lit: G.S.time >= YARD.lampsFrom, sides: run.sides };
  const x1 = Math.ceil((v.x + v.w) / T), y1 = Math.ceil((v.y + v.h) / T) + 3;
  for (let y = Math.max(0, Math.floor(v.y / T)); y <= y1; y++) for (let x = Math.max(0, Math.floor(v.x / T) - 1); x <= x1; x++) {
    const up = standing(g, x, y, now);
    if (!up) continue;
    const t = g[y][x], tall = TALL[t], X = x * T + 8, Y = y * T + 13;
    const hid = tall && feet.some((f) => Math.abs(f.x - X) < 13 && f.y > (y - tall) * T && f.y < y * T + 10);
    const turning = t === MOURNER ? run.turning[YARD.mourners.findIndex((m) => m.x === x && m.y === y)] : 0;
    out.push({ y: Y, ...(CASTS[t] ? { shadow: casterOf(CASTS[t], X, Y) } : {}), draw: (c) => {
      c.save(); if (hid) c.globalAlpha *= SEE_THROUGH;
      drawStanding(c, x, y, up, snow, turning ? Math.round(Math.sin(turning * 40)) : 0);   // it grinds as it goes round
      c.restore();
    } });
  }
  return out;
});
addLight(({ mapId, minute }) => {
  if (mapId !== ID) return null;
  const { alpha } = lightAt(minute), at = (x, y, r, rgb, flick) => ({ x, y, r, cut: 0.8, flick, rate: 6, ph: (x * 0.7 + y * 0.3) % 6.283, glow: { rgb, a: 0.1 + 0.35 * alpha, r: r * 0.8 } });
  return [...(minute >= YARD.lampsFrom ? YARD.lamps.map(([x, y]) => at(x * T + 8, y * T - 14, 62, '190,210,150', 0.08)) : []),
    ...YARD.mourners.map(({ grave: [x, y] }) => at(x * T + 13, y * T + 4, 30, '255,190,110', 0.3))];
});
