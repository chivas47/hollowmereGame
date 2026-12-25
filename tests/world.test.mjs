// v155: the world joined up (roadmap 75b, docs/WORLD_BUILDING.md). Every map can be reached from the farm, every
// exit lands on open ground with a way back, every way in can be walked to, and every neighbour's home exists.
// Guards the maps as the world grows: a moved door, a walled-in exit or a one-way edge fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { W, H, T } from '../src/core/constants.js';
import { MAPS, SHOP_SPOTS, SOLID } from '../src/data/maps.js';
import { HOMES, homeMap, homeEntry } from '../src/data/homes.js';
import { VENUES, venueMap, venueFront } from '../src/data/venues.js';
import { NPCS } from '../src/data/npcs.js';
import { CAVE } from '../src/data/helpers.js';
import { MAZE } from '../src/data/maps.js';
import { BOX, blocked } from '../src/systems/world.js';
import { tilePath } from '../src/systems/routes.js';

// Ways in that are not an exit tile: a door you face, a ride, a festival. from/stand: where you stand to take it;
// to/land: where it sets you down (the placePlayer call in the system named). Keep in step with those systems.
const WAYS = [
  { from: 'farm', stand: [3, 4], to: 'house', land: [11, 11], why: 'the farmhouse door (systems/house.js)' },
  { from: 'farm', stand: [CAVE.mouth.x, CAVE.mouth.y + 1], to: 'cave', land: [CAVE.inside.x, CAVE.inside.y], why: 'the cave mouth (systems/helpers.js)' },
  { from: 'farm', stand: [3, 5], to: 'shed', land: [11, 11], why: 'the shed door, once built (systems/mill.js)' },
  { from: 'house', stand: [9, 3], to: 'attic', land: [11, 9], why: 'the attic ladder, once renovated (systems/attic.js)' },   // v172
  { from: 'attic', stand: [11, 9], to: 'house', land: [9, 3], why: 'the attic hatch (systems/attic.js)' },
  { from: 'farm', stand: [10, 3], to: 'greenhouse', land: [12, H - 2], why: 'the greenhouse, once mended (systems/greenhouse.js)' },
  { from: 'wilds', stand: [8, 2], to: 'shrine', land: [11, 11], why: 'the shrine door (systems/books.js)' },
  { from: 'village', stand: [2, 10], to: 'sewer', land: [3, 2], why: 'the sewer grate (systems/hidden.js)' },
  { from: 'village', stand: [13, 13], to: 'maze', land: [MAZE.start.x, MAZE.start.y], why: 'maze night (systems/festivals.js)' },
  { from: 'beach', stand: [6, 11], to: 'island', land: [11, 13], why: 'the boat (systems/island.js)' },
  { from: 'island', stand: [11, 13], to: 'beach', land: [6, 11], why: 'the boat home (systems/island.js)' },
  { from: 'island', stand: [58, 10], to: 'digsite', land: [1, 10], why: 'the bridge (systems/nuts.js)' },
  { from: 'digsite', stand: [1, 10], to: 'island', land: [58, 10], why: 'the bridge back (systems/nuts.js)' },
  { from: 'mountain', stand: [22, 7], to: 'quarry', land: [1, 7], why: 'the quarry bridge, once mended (systems/quarry.js)' },   // v238
  { from: 'town', stand: [21, 8], to: 'desert', land: [2, 8], why: 'the coach (systems/desert.js)' },
  { from: 'desert', stand: [2, 8], to: 'town', land: [21, 8], why: 'the coach home (systems/desert.js)' },
  { from: 'desert', stand: [37, 20], to: 'sunvault', land: [17, 27], why: 'the Buried Gate, once its discs are found (systems/dunes.js)' },   // 276
  { from: 'sunvault', stand: [21, 3], to: 'sunstair', land: [11, 13], why: 'the stair behind the hoard (systems/sunstair.js)' },   // 279
  { from: 'mournfield', stand: [35, 26], to: 'crypt', land: [41, 75], why: 'the chapel crypt door, once unlocked (systems/catacombs.js)' },   // 97a
  { from: 'mournfield', stand: [35, 26], to: 'crypt', land: [42, 51], why: 'the chapel crypt door, once the brazier burns (systems/catacombs.js)' },   // 97c
  { from: 'mournfield', stand: [62, 7], to: 'barrow', land: [21, 35], why: 'the north tomb, always open (systems/catacombs.js)' },   // 97c
];
// Solid tiles that open in play (cleared, cut or unlocked), so a walk may pass them.
const GATES = new Set(['}', '|', 'Ŧ', 'ǂ', 'ψ', 'ʩ', 'ᛁ', 'ᛋ', 'ᚐ']);   // v303: the Duskmarch's weeds, cut with the sword; 97c: the catacombs' gates; 279: the Sun Vault's doors, sunk by the light
// Maps whose way out is set when you go in (systems/venues.js, systems/sites.js), or that have none on purpose.
const SET_ON_ENTRY = (id) => id.startsWith('inside_') || id === 'shed';

const key = (x, y) => `${x},${y}`;
const exitsOf = (id) => Object.entries(MAPS[id].exits).map(([k, e]) => ({ at: k.split(',').map(Number), ...e }));
const tile = (id, [x, y]) => MAPS[id].grid[y]?.[x];
const open = (id, p) => { const t = tile(id, p); return t !== undefined && !SOLID.has(t); };

// Tiles reached on foot from the given starts; gates count as open.
function walk(id, starts) {
  const seen = new Set(), todo = starts.filter((p) => open(id, p) || GATES.has(tile(id, p)));
  todo.forEach((p) => seen.add(key(...p)));
  while (todo.length) {
    const [x, y] = todo.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [x + dx, y + dy], t = tile(id, n);
      if (t === undefined || seen.has(key(...n)) || (SOLID.has(t) && !GATES.has(t))) continue;
      seen.add(key(...n)); todo.push(n);
    }
  }
  return seen;
}
// Every place a map is entered: exit landings from elsewhere, special ways in, home and venue doors on it.
function arrivals(id) {
  const out = [];
  for (const m of Object.keys(MAPS)) for (const e of exitsOf(m)) if (e.to === id) out.push([e.x, e.y]);
  for (const w of WAYS) if (w.to === id) out.push(w.land);
  if (id === 'farm') out.push([MAPS.farm.spawn.x, MAPS.farm.spawn.y]);
  return out;
}
const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) <= 1;

function checkLandings() {
  const bad = [];
  for (const id of Object.keys(MAPS)) for (const e of exitsOf(id)) {
    if (!MAPS[e.to]) { bad.push(`${id} ${e.at}: leads to missing map ${e.to}`); continue; }
    if (!open(e.to, [e.x, e.y]) && !GATES.has(tile(e.to, [e.x, e.y]))) bad.push(`${id} ${e.at} -> ${e.to} ${e.x},${e.y} is '${tile(e.to, [e.x, e.y])}'`);
    if (MAPS[e.to].exits[key(e.x, e.y)]) bad.push(`${id} ${e.at} -> ${e.to} ${e.x},${e.y} is itself an exit`);
    if (tile(id, e.at) !== 'E' && !SET_ON_ENTRY(id)) bad.push(`${id} ${e.at}: the exit tile is '${tile(id, e.at)}', not E`);
  }
  for (const w of WAYS) if (!open(w.to, w.land)) bad.push(`${w.why}: lands on '${tile(w.to, w.land)}' at ${w.to} ${w.land}`);
  return bad;
}
test('every exit lands on open ground of a real map, not on another exit', () => assert.deepEqual(checkLandings(), []));

// Where you land on `to` coming from `from`: its exits and ways in, and a cottage's front door.
function landings(from, to) {
  const out = exitsOf(from).filter((e) => e.to === to).map((e) => [e.x, e.y]);
  for (const w of WAYS) if (w.from === from && w.to === to) out.push(w.land);
  for (const [n, h] of Object.entries(HOMES)) if (h.cottage && h.map === from && homeMap(n) === to) out.push(homeEntry(n));
  return out;
}

function checkWaysBack() {
  const bad = [];
  for (const id of Object.keys(MAPS)) for (const e of exitsOf(id)) {
    if (SET_ON_ENTRY(e.to)) continue;
    const back = landings(e.to, id);
    if (!back.length) { bad.push(`${id} ${e.at} -> ${e.to}: no way back`); continue; }
    if (!back.some((b) => near(b, e.at))) bad.push(`${id} ${e.at} -> ${e.to}: the way back lands at ${back.join(' or ')}, not beside it`);
  }
  return bad;
}
test('every exit has a way back that lands beside it', () => assert.deepEqual(checkWaysBack(), []));

test('every map can be reached from the farm', () => {
  const links = (id) => [...exitsOf(id).map((e) => e.to), ...WAYS.filter((w) => w.from === id).map((w) => w.to),
    ...Object.entries(HOMES).filter(([, h]) => h.cottage && h.map === id).map(([n]) => homeMap(n)),
    ...Object.entries(VENUES).filter(([, V]) => V.map === id).map(([v]) => venueMap(v))];
  const seen = new Set(['farm']), todo = ['farm'];
  while (todo.length) for (const n of links(todo.pop())) if (MAPS[n] && !seen.has(n)) { seen.add(n); todo.push(n); }
  assert.deepEqual(Object.keys(MAPS).filter((id) => !seen.has(id)), []);
});

function checkWalkable() {
  const bad = [];
  for (const id of Object.keys(MAPS)) {
    if (SET_ON_ENTRY(id)) continue;
    const starts = arrivals(id);
    if (!starts.length) continue;
    for (const s of starts) {   // from each arrival on its own, so a walled-off pocket with its own way in still fails
      const reach = walk(id, [s]), from = `${id} from ${s}`, reached = (p) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reach.has(key(p[0] + dx, p[1] + dy)));
      for (const e of exitsOf(id)) if (!reached(e.at)) bad.push(`${from}: exit ${e.at} to ${e.to}`);
      for (const w of WAYS) if (w.from === id && !reach.has(key(...w.stand))) bad.push(`${from}: ${w.why} at ${w.stand}`);
      for (const [n, h] of Object.entries(HOMES)) if (h.map === id && !reach.has(key(...h.door))) bad.push(`${from}: ${n}'s door at ${h.door}`);
      for (const [v, V] of Object.entries(VENUES)) {
        const f = V.map === id && venueFront(V, MAPS[id].grid);
        if (f && !reach.has(key(...f))) bad.push(`${from}: the ${v} door at ${f}`);
      }
    }
  }
  return bad;
}
test('every exit, door and way out can be walked to from where you arrive', () => assert.deepEqual(checkWalkable(), []));

test('every neighbour has a home that exists, with a door on open ground', () => {
  const bad = [];
  for (const n of NPCS) {
    const h = HOMES[n.id];
    if (!h) { bad.push(`${n.id}: no home`); continue; }
    if (!MAPS[h.map]) { bad.push(`${n.id}: home on missing map ${h.map}`); continue; }
    if (!open(h.map, h.door)) bad.push(`${n.id}: the tile before the door is '${tile(h.map, h.door)}'`);
    if (!h.cottage) continue;
    const [cx, cy] = h.cottage;
    for (let y = cy; y < cy + 2; y++) for (let x = cx; x < cx + 3; x++) if (tile(h.map, [x, y]) !== 'V') bad.push(`${n.id}: cottage tile ${x},${y} is '${tile(h.map, [x, y])}'`);
    const inside = MAPS[homeMap(n.id)];
    if (!inside) { bad.push(`${n.id}: no inside`); continue; }
    if (!open(homeMap(n.id), homeEntry(n.id))) bad.push(`${n.id}: the tile inside the door is not open`);
    const out = Object.values(inside.exits)[0];
    if (!out || out.to !== h.map || key(out.x, out.y) !== key(...h.door)) bad.push(`${n.id}: the way out does not lead back to the door`);
  }
  assert.deepEqual(bad, []);
});

test("Fenn's Provisions blocks movement and Pell's route goes around it", () => {
  const { x, y, tile } = SHOP_SPOTS.store, grid = MAPS.town.grid;
  for (let ty = y; ty < y + 2; ty++) for (let tx = x; tx < x + 3; tx++) {
    assert.equal(grid[ty][tx], tile, `shop footprint at ${tx},${ty} is not overwritten by a path`);
    assert.ok(SOLID.has(grid[ty][tx]), `shop footprint at ${tx},${ty} is solid`);
    assert.ok(blocked(tx * T + 8, ty * T + 8, BOX, 'town'), `player is blocked at ${tx},${ty}`);
  }
  const route = tilePath('town', [5, 3], [5, 8]);
  assert.ok(route, "Pell's cottage has a route to the lane");
  assert.ok(route.every(([tx, ty]) => tx < x || tx >= x + 3 || ty < y || ty >= y + 2), "Pell's route avoids the shop");
});

// v157 (roadmap 75h): a map may be larger than the screen (the camera follows you), never smaller, and square-edged.
test('every map is at least the size of the screen, with rows of one length', () => {
  const bad = Object.entries(MAPS).filter(([, m]) => m.grid.length < H || m.grid[0].length < W || m.grid.some((r) => r.length !== m.grid[0].length)).map(([id]) => id);
  assert.deepEqual(bad, []);
});

// v159 (roadmap 75c): the village and the town laid out again.
import { WATERS } from '../src/systems/fishing.js';
test('75c: the moved homes, the Anvil at the edge and the village pond with river fish', () => {
  const g = (id) => MAPS[id].grid;
  for (const [id, x, y] of [['nell', 4, 18], ['rook', 13, 18], ['esme', 24, 6], ['kit', 30, 6]]) {
    assert.deepEqual(HOMES[id].cottage, [x, y]);
    assert.equal(g('village')[y][x], 'V', `${id}'s cottage stands where HOMES says`);
    assert.equal(g('village')[y + 2][x + 1], 'P', `${id}'s door opens onto a lane`);
  }
  assert.equal(g('town')[5][33], ')'); assert.equal(g('town')[7][34], 'P');
  assert.equal(g('village')[23][33], 'O');
  assert.equal(WATERS.village, 'river');
});

// v160 (roadmap 75d): the mere.
import { FISH } from '../src/data/fish.js';
import { MERE } from '../src/data/mere.js';
import { PIER } from '../src/data/beach.js';
test('75d: the mere joins the village, its dock reaches open water, and it has one fish a season', () => {
  const g = MAPS.mere.grid, { x, from } = MERE.dock;
  assert.deepEqual(MAPS.village.exits['39,20'], { to: 'mere', x: 1, y: 20, dir: 'right' });
  assert.equal(MAPS.mere.exits['0,20'].to, 'village');
  assert.equal(g[from][x], PIER); assert.equal(g[MERE.dock.land][x], 'P', 'and comes ashore on the lane'); assert.equal(g[from - 1][x], 'O', 'the end of the dock faces water');
  assert.ok(SOLID.has(g[MERE.boathouse.y][MERE.boathouse.x]), 'the boathouse is shut');
  assert.equal(WATERS.mere, 'mere');
  for (const season of ['Spring', 'Summer', 'Autumn', 'Winter']) {
    assert.equal(Object.values(FISH).filter((f) => f.water === 'mere' && f.seasons.includes(season)).length, 1, `one mere fish in ${season}`);
  }
});

// v161 (roadmap 75e): the first three at the mere, and Garrow's counter.
import { G } from '../src/core/game.js';
import { boathouseOpen, buyBoathouse } from '../src/systems/mere.js';
import { newState } from '../src/core/state.js';
test('75e: three new neighbours live at the mere, and Garrow sells bait and tackle in his hours', () => {
  for (const id of ['garrow', 'ysolde', 'ferran']) { assert.ok(NPCS.find((n) => n.id === id), id); assert.equal(HOMES[id].map, 'mere'); }
  for (const [x, y] of MERE.cottages) assert.equal(MAPS.mere.grid[y][x], 'V');
  G.S = newState(); G.S.gold = 1000;
  Object.assign(G.S, { day: 1, time: 10 * 60 }); assert.ok(boathouseOpen());
  Object.assign(G.S, { day: 4 }); assert.ok(!boathouseOpen(), 'shut Thursdays');
  Object.assign(G.S, { day: 1, time: 18 * 60 }); assert.ok(!boathouseOpen(), 'shut after five');
  const bait = G.S.bag.bait || 0;
  assert.ok(buyBoathouse(0)); assert.equal(G.S.bag.bait, bait + 10); assert.equal(G.S.gold, 950);
  const spinner = MERE.stock.findIndex((o) => o.item === 'spinner');
  assert.ok(buyBoathouse(spinner)); assert.equal(G.S.gold, 350);
  assert.ok(!buyBoathouse(spinner), 'not enough gold');
});

// v162 (roadmap 75f): life in the water only goes where there is water to live in.
import { WILDLIFE } from '../src/data/atmosphere.js';
test('75f: every map with jumping fish, ducks or frogs has open water', () => {
  const openWater = (id) => MAPS[id].grid.some((row, y) => row.some((t, x) => t === 'O' && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => MAPS[id].grid[y + b]?.[x + a] === 'O').length >= 3));
  for (const k of ['jumps', 'ducks', 'frogs']) for (const id of WILDLIFE[k].maps) assert.ok(openWater(id), `${k} on ${id}`);
  for (const id of WILDLIFE.ducks.maps) assert.ok(WILDLIFE.ducks.n[id] > 0, `how many ducks on ${id}`);
});

// v166 (roadmap 75j): Tamsin at her ranch and behind her counter; a family of three sharing one cottage in town.
import { livesWith } from '../src/data/homes.js';
import { scheduleFor as plan } from '../src/data/schedules.js';
test('75j: four new neighbours; the family shares a cottage; Tamsin keeps her counter; Pip is home by six', () => {
  for (const id of ['tamsin', 'aurel', 'bryn', 'pip']) assert.ok(NPCS.find((n) => n.id === id), id);
  assert.deepEqual(livesWith('aurel'), ['aurel', 'bryn', 'pip']);
  for (const id of ['bryn', 'pip']) {
    assert.equal(homeMap(id), 'home_aurel'); assert.deepEqual(HOMES[id].door, HOMES.aurel.door);
    const [x, y] = HOMES[id].spot; assert.equal(MAPS.home_aurel.grid[y][x], 'h', `${id} stands on open floor`);
  }
  assert.notDeepEqual(HOMES.bryn.spot, HOMES.pip.spot);
  assert.ok(!MAPS.home_bryn && !MAPS.home_pip, 'no second inside for those who share');
  assert.equal(MAPS.village.grid[HOMES.tamsin.cottage[1]][HOMES.tamsin.cottage[0]], 'V');
  assert.equal(MAPS.town.grid[HOMES.aurel.cottage[1]][HOMES.aurel.cottage[0]], 'V');
  const tamsin = NPCS.find((n) => n.id === 'tamsin'), pip = NPCS.find((n) => n.id === 'pip');
  for (const day of [3, 4, 5, 6, 7]) {   // Wednesday to Sunday: the counter's open days (shut Mondays and Tuesdays)
    const b = plan(tamsin, day).find((x) => x.map === venueMap('ranch'));
    assert.ok(b && b.from <= 9 * 60 && b.to >= 16 * 60, `Tamsin at the counter on day ${day}`);
    assert.deepEqual(b.path.at(-1), VENUES.ranch.spot);
  }
  for (const day of [1, 2]) assert.ok(!plan(tamsin, day).some((x) => x.map === venueMap('ranch')), 'her days off');
  for (let day = 1; day <= 7; day++) assert.ok(Math.max(...plan(pip, day).map((b) => b.to)) <= 18 * 60 + 30, `Pip home by six on day ${day}`);
});

// v175 (roadmap 75s): the curator behind his own desk, and Hester and Wilmot sharing a cottage in the village.
test('75s: three new neighbours; Aldous keeps the museum every day; Hester and Wilmot share a cottage', () => {
  for (const id of ['aldous', 'hester', 'wilmot']) assert.ok(NPCS.find((n) => n.id === id), id);
  assert.deepEqual(livesWith('hester'), ['hester', 'wilmot']);
  assert.equal(homeMap('wilmot'), 'home_hester'); assert.notDeepEqual(HOMES.wilmot.spot, HOMES.hester.spot);
  assert.equal(MAPS.home_hester.grid[HOMES.wilmot.spot[1]][HOMES.wilmot.spot[0]], 'h');
  assert.equal(MAPS.village.grid[22][6], 'V');
  const aldous = NPCS.find((n) => n.id === 'aldous');
  for (let day = 1; day <= 7; day++) {
    const b = plan(aldous, day).find((x) => x.map === venueMap('museum'));
    assert.ok(b && b.from <= 8 * 60 && b.to >= 18 * 60, `Aldous at the desk on day ${day}`);
    assert.deepEqual(b.path.at(-1), VENUES.museum.spot);
  }
});

// v178 (roadmap 75w): Thorne's hut on Cragmoor; Sabine and Emmet sharing the halt house at the railway.
test('75w: three new neighbours; Thorne on the mountain; Sabine and Emmet share the halt house', () => {
  for (const id of ['thorne', 'sabine', 'emmet']) assert.ok(NPCS.find((n) => n.id === id), id);
  assert.equal(HOMES.thorne.map, 'mountain'); assert.equal(MAPS.mountain.grid[8][14], 'V');
  assert.equal(MAPS.railway.grid[3][8], 'V');
  assert.deepEqual(livesWith('sabine'), ['sabine', 'emmet']);
  assert.equal(homeMap('emmet'), 'home_sabine');
  assert.equal(MAPS.home_sabine.grid[HOMES.emmet.spot[1]][HOMES.emmet.spot[0]], 'h');
  assert.equal(NPCS.length, 30, 'thirty people in the valley (the Lamplighter counted, as 75e to 75s did)');
});

// v320 (roadmap 112a): the farm takes its layout's size. Built at 64 x 48 (a layout made up for the test), its edges
// still join the wilds, the village and the forest both ways, and every way in and out can be walked to.
import { LAYOUTS } from '../src/data/layouts.js';
import { buildFarm } from '../src/systems/layouts.js';
import { nextHop } from '../src/systems/routes.js';
test('112a: a farm larger than the screen joins the world as the 24 x 16 one does', () => {
  LAYOUTS.testWide = { name: 'Test', size: { w: 64, h: 48 }, apply: () => {} };
  try {
    buildFarm('testWide');
    assert.equal(MAPS.farm.grid.length, 48); assert.ok(MAPS.farm.grid.every((r) => r.length === 64));
    assert.deepEqual(MAPS.farm.exits['63,4'], { to: 'wilds', x: 1, y: 4, dir: 'right' });
    assert.deepEqual(MAPS.farm.exits['10,47'], { to: 'forest', x: 10, y: 1, dir: 'down' });
    assert.equal(MAPS.wilds.exits['0,4'].x, 62); assert.equal(MAPS.forest.exits['10,0'].y, 46);
    assert.deepEqual([...checkLandings(), ...checkWaysBack(), ...checkWalkable()], []);
    assert.deepEqual(nextHop('forest', 'farm').arrive, [10, 46], 'neighbours walking from the forest arrive at the new edge');
  } finally {
    delete LAYOUTS.testWide;
    buildFarm('open');
  }
  assert.equal(MAPS.farm.grid.length, H); assert.ok(MAPS.farm.grid.every((r) => r.length === W), 'back to 24 x 16, in place');
  assert.equal(MAPS.wilds.exits['0,4'].x, W - 2); assert.equal(MAPS.forest.exits['10,0'].y, H - 2);
});

// v321 (roadmap 112b): every layout, at its own size, joins the world: edges, ways back, every door walkable.
test('112b: every farm layout joins the world at its own size', () => {
  try {
    for (const id of Object.keys(LAYOUTS)) {
      buildFarm(id);
      const bad = [...checkLandings(), ...checkWaysBack(), ...checkWalkable()];
      assert.deepEqual(bad, [], id);
    }
    buildFarm('wide');
    assert.equal(MAPS.farm.grid.length, 48); assert.equal(MAPS.farm.grid[0].length, 64);
  } finally { buildFarm('open'); }
});
