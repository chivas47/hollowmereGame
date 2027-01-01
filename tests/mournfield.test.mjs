// Roadmap 204: Mournfield (data/mournfield.js, systems/graveyard.js): its wards joined up, the Founders' Court reached
// only from underground until its gate is unbolted, the four mourners and their graves, the founders' tomb, old saves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { merge } from '../src/core/state.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { CRYPT, CRYPTS, WEED } from '../src/data/duskmarch.js';
import { BARROW, CATA } from '../src/data/catacombs.js';
import { TILE } from '../src/data/tiles.js';
import { YARD, SIDES, TOMB, TOMB_OPEN, COURT_GATE, COURT_GATE_OPEN, NAMED, inWard } from '../src/data/mournfield.js';
import { slimes } from '../src/systems/monsters.js';
import { run, turnMourner, openTomb, tryGate, solved } from '../src/systems/graveyard.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const g = () => MAPS.mournfield.grid, at = (x, y) => g()[y][x];
const start = () => { freshFarm(); G.paused = false; G.dialog = { you: false, p2: false }; G.P2 = null; G.hurtT = 0; emit('game:loaded'); slimes.length = 0; };
const go = (map, x, y) => { G.S.time = 600; placePlayer(map, x, y, 'down'); emit('map:changed', map); };
function reach(from) {   // on foot, weeds counted as cut
  const seen = new Set([from.join()]), todo = [from];
  while (todo.length) { const [x, y] = todo.pop(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const t = g()[b]?.[a]; if (t === undefined || seen.has(`${a},${b}`) || (SOLID.has(t) && t !== WEED)) continue; seen.add(`${a},${b}`); todo.push([a, b]); } }
  return seen;
}
const beside = (seen, [x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some((p) => seen.has(p.join()));

test('the wards join up, and the Founders\' Court is shut off from all of them until its gate is unbolted from inside', () => {
  start();
  const seen = reach([74, 30]), court = [YARD.stairs.barrow.x, YARD.stairs.barrow.y + 1];
  assert.ok(seen.has([CRYPT.stand.x, CRYPT.stand.y].join()) && seen.has([BARROW.stand.x, BARROW.stand.y].join()), 'both tombs');
  for (const m of YARD.mourners) assert.ok(beside(seen, m.grave), `${m.who}'s grave`);
  assert.ok(!seen.has(court.join()), 'no way into the court on foot');
  for (let y = 1; y < g().length - 1; y++) for (let x = 1; x < g()[0].length - 1; x++) if (!SOLID.has(at(x, y)) && !inWard('court', x, y)) assert.ok(seen.has(`${x},${y}`), `walled off by chance: ${x},${y}`);
  go('mournfield', 16, 22); tryGate();
  assert.equal(at(...YARD.gate[0]), COURT_GATE, 'bolted, from outside');
  go('mournfield', 16, 20); tryGate();
  assert.equal(at(...YARD.gate[0]), COURT_GATE_OPEN);
  assert.ok(reach([74, 30]).has(court.join()));
  G.S = merge(JSON.parse(JSON.stringify(G.S))); emit('game:loaded');
  assert.equal(at(...YARD.gate[0]), COURT_GATE_OPEN, 'it stays open');
});

test('Vault Street winds: the north tomb is a long walk from the street\'s own gate', () => {
  start();
  const d = new Map([['52,26', 0]]), todo = [[52, 26]];
  for (let i = 0; i < todo.length; i++) { const [x, y] = todo[i]; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!d.has(`${a},${b}`) && inWard('vaults', a, b) && !SOLID.has(at(a, b))) { d.set(`${a},${b}`, d.get(`${x},${y}`) + 1); todo.push([a, b]); } }
  assert.ok(d.get([BARROW.stand.x, BARROW.stand.y].join()) > 45, String(d.get([BARROW.stand.x, BARROW.stand.y].join())));
  assert.ok(CRYPTS.length > 12);
});

test('the mourners: each grave in a ward of its own; turned as the graves say they wake the court, and the tomb gives its goods once', () => {
  start(); go('mournfield', 15, 13);
  const wardOf = ([x, y]) => Object.keys(YARD.wards).find((w) => inWard(w, x, y));
  assert.equal(new Set(YARD.mourners.map((m) => wardOf(m.grave))).size, 4);
  for (const m of YARD.mourners) { assert.equal(at(...m.grave), NAMED); assert.ok(SIDES.includes(m.side) && m.start !== m.side); }
  openTomb(); assert.equal(at(YARD.tomb.x, YARD.tomb.y), TOMB);
  YARD.mourners.forEach((m, i) => { while (run.sides[i] !== m.side) turnMourner(i); });
  assert.ok(solved()); assert.equal(slimes.length, YARD.guard.length, 'the court gives up its dead');
  openTomb(); assert.equal(G.S.dusk.yard.tomb, false, 'not while they stand');
  slimes.length = 0; runUpdaters(0.05);
  const gold = G.S.bag.gold || 0; openTomb(); openTomb();
  assert.equal((G.S.bag.gold || 0) - gold, YARD.loot.gold); assert.equal(at(YARD.tomb.x, YARD.tomb.y), TOMB_OPEN);
  G.S = merge(JSON.parse(JSON.stringify(G.S))); emit('game:loaded');
  assert.equal(at(YARD.tomb.x, YARD.tomb.y), TOMB_OPEN);
  start(); go('mournfield', 15, 13); turnMourner(0); go('town', 1, 8);
  assert.equal(run.sides[0], YARD.mourners[0].start, 'leaving turns them back');
});

test('a farm saved in the old graveyard, tomb or catacombs loads on open ground outside, and its steps still stand', () => {
  for (const [map, want] of [['mournfield', CRYPT.stand], ['crypt', CRYPT.stand], ['barrow', BARROW.stand]]) {
    const s = merge({ v: 21, map, x: 20, y: 20, dusk: { key: true, door: true, cata: { sconces: [0, 1, 2, 3], levers: true, waves: true } }, partner: { at: { map, x: 20, y: 20 } }, areaForage: { mournfield: [{ x: 1, y: 1 }] } });
    for (const p of [s, s.partner.at]) assert.deepEqual([p.map, Math.floor(p.x / 16), Math.floor(p.y / 16)], ['mournfield', want.x, want.y]);
    assert.ok(s.dusk.cata.waves && s.dusk.key); assert.equal(s.areaForage.mournfield, undefined);
  }
  assert.ok(!SOLID.has(MAPS.crypt.grid[CATA.up.y][CATA.up.x - 1]));
});

// 272: what stands there is painted (graveyard.png), by ward.
test('everything that stands in Mournfield has its picture, and each ward its own kind of stone', async () => {
  const { standing, TALL } = await import('../src/render/graveyard.js'), { GRAVE_SHEET } = await import('../src/data/sprites.js'), { graveAt, BURIALS, YEW, RUIN, YARD_WALL, MOURNER, GRAVE_LAMP } = await import('../src/data/mournfield.js');
  start();
  const seen = new Set(), used = {};
  for (const lit of [false, true]) for (const side of SIDES) g().forEach((row, y) => row.forEach((t, x) => {
    const up = standing(g(), x, y, { lit, sides: YARD.mourners.map(() => side) });
    if (!up) return void assert.ok(![YEW, RUIN, YARD_WALL, MOURNER, GRAVE_LAMP, NAMED, TOMB, COURT_GATE].includes(t), `${t} at ${x},${y} stands`);
    assert.ok(up.names.length, `${t} at ${x},${y}: a picture`);
    for (const n of up.names) { assert.ok(GRAVE_SHEET.names.includes(n), n); seen.add(n); }
  }));
  for (const w of ['soldier', 'mother', 'child', 'monk']) for (const s of 'SNE') assert.ok(seen.has(w + s), `${w} looking ${s}`);
  for (const { stones } of Object.values(BURIALS)) for (const s of stones) assert.ok(GRAVE_SHEET.names.includes(s), s);
  for (const w of ['rows', 'paupers', 'vaults', 'sunken']) { const [a, b, c, d] = YARD.wards[w]; used[w] = new Set(); for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (at(x, y) === TILE.headstone) used[w].add(graveAt(x, y).stone); assert.ok(used[w].size >= 3, `${w}: ${[...used[w]]}`); }
  assert.ok(!used.paupers.has('obelisk') && used.vaults.has('obelisk'));
  assert.ok(TALL[MOURNER]);
});

test('427: snow lies on every kind of plot, the paving and the open graves, and on nothing else', async () => {
  const { laySnow } = await import('../src/render/graveyard.js'), { MOUND, FLAGS, OPEN_GRAVE, graveAt } = await import('../src/data/mournfield.js');
  const laid = (t, x, y) => { const at = []; laySnow({ set fillStyle(c) {}, fillRect: (a, b, w, h) => at.push([a - x * 16, b - y * 16, w, h]) }, t, x, y); return at; };
  const plots = new Set();
  MAPS.mournfield.grid.forEach((row, y) => [...row].forEach((t, x) => {
    const at = laid(t, x, y);
    assert.equal(at.length > 0, [MOUND, FLAGS, OPEN_GRAVE].includes(t), `${t} at ${x},${y}`);
    for (const [a, b, w, h] of at) assert.ok(a >= 0 && b >= 0 && a + w <= 16 && b + h <= 16, `${t} at ${x},${y}: it stays on its tile`);
    if (t === MOUND) plots.add(graveAt(x, y - 1).plot);
  }));
  assert.equal(plots.size, 4);
});
