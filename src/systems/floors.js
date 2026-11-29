// v376 (roadmap 121a): floors that ask different things (data/floors.js; docs/sketches/121-floor-objectives.md).
// - Every way down in the Hollow opens as EXITS ladders (systems/mine.js openWay), each marked with the type of floor
//   it leads to; harder types promise a chest. A ladder before a landmark or a lair is just one, unmarked.
// - key: one creature carries the key (a glow over it); its fall gives the key, the key opens the locked hatch,
//   the hatch becomes the way down, and a chest stands by it.
// - ambush: quiet, the ladder in sight; the cursed chest calls two waves of the floor's creatures when opened, and
//   when the last falls it is a chest of riches, with more besides.
// - clear (a busy floor, systems/monsters.js): a chest by the ladder when the last creature falls.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt, addLayer, addUpdater, addEntities } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { ITEMS } from '../data/items.js';
import { PLACEABLES } from '../data/crafting.js';
import { WEAPONS } from '../data/weapons.js';
import { chestLoot } from '../data/guild.js';
import { kindsFor, pickKind, MONSTER_COUNT, MONSTERS } from '../data/monsters.js';
import { FLOORS, EXITS, KEY, CURSED, RUNE, MINER, CRACKING, drawExits } from '../data/floors.js';
import { specialOf, bandOf } from '../data/hollow.js';
import { rng, r } from '../render/pixel.js';
import { distances } from './hollowGen.js';
import { MINE, onLayout, onWayDown } from './mine.js';
import { slimes, spawnFloor } from './monsters.js';
import { playerTile, placePlayer } from './world.js';
import { hurtPlayer } from './health.js';
import { drawPerson } from '../render/sprites.js';
import { giveFind } from './gear.js';

const run = { key: false, waves: 0, foes: [], cave: null, runes: [], found: false };   // this floor's progress (runtime: floors are rebuilt every visit)
const fresh = () => Object.assign(run, { key: false, waves: 0, foes: [], cave: null, runes: [], found: false, on: null });   // at layout, which comes before mine:floor

// Open floor tiles you can walk to, nearest the landing first, with their steps.
function walkable(g) {
  const d = distances(g, 2, 1), out = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === 'f' && d[y][x] > 4) out.push([x, y, d[y][x]]); }));
  return out.sort((a, b) => a[2] - b[2]);
}
// A tile some way along: share 0 is the nearest walkable tile to the landing, 1 the farthest.
const along = (list, share, roll) => list[Math.min(list.length - 1, Math.floor(list.length * Math.min(0.98, share + roll() * 0.1)))];

// The way down opens at (x, y): a ladder there and, unless the floor below is a landmark or a lair, a second one near
// it; each leads to a type of floor, drawn for the floor below.
export function openExits(x, y, roll = Math.random) {
  const g = MAPS.mine.grid, next = MINE.floor + 1, special = specialOf(next, G.S.hollow?.beaten || []);
  g[y][x] = 'L';
  if (special) { MINE.exits = [{ x, y, type: null, special }]; return MINE.exits; }
  const types = drawExits(next, roll), spots = [[x, y]];
  if (EXITS > 1) {   // the second ladder: open floor two to five steps away
    const d = distances(g, x, y), near = [];
    g.forEach((row, b) => row.forEach((t, a) => { if (t === 'f' && d[b][a] >= 2 && d[b][a] <= 5) near.push([a, b]); }));
    const pick = near[Math.floor(roll() * near.length)];
    if (pick) { g[pick[1]][pick[0]] = 'L'; spots.push(pick); }
  }
  MINE.exits = spots.map(([a, b], i) => ({ x: a, y: b, type: types[i] }));
  emit('world:changed', 'mine');
  return MINE.exits;
}
onWayDown((x, y) => { openExits(x, y); changed(); });

// The floor type's pieces, once its grid is built (systems/mine.js layout hook).
onLayout(({ g, type, roll }) => {
  fresh();
  MINE.exits = [];
  if (MINE.zone !== 'hollow') return;
  const spots = walkable(g);
  if (type === 'key' && spots.length) { const [x, y] = along(spots, 0.75, roll); g[y][x] = KEY.hatch; MINE.hatch = { x, y }; } else MINE.hatch = null;
  if (type === 'ambush' && spots.length > 2) {
    const [cx, cy] = along(spots, 0.45, roll); g[cy][cx] = CURSED; MINE.cursed = { x: cx, y: cy };
    const [lx, ly] = along(spots, 0.85, roll); if (g[ly][lx] === 'f') openExits(lx, ly, roll);
  } else MINE.cursed = null;
  MINE.miner = null;
  if (type === 'collapse' && spots.length) layCave(g, spots, roll);
  if (type === 'runes' && spots.length > 8) layRunes(g, spots, roll);
  if (type === 'miner' && spots.length) { const [x, y] = along(spots, 0.88, roll); g[y][x] = MINER; MINE.miner = { x, y }; }
  // ladders already standing (a landmark's, a fallback): mark them as exits too
  const standing = [];
  g.forEach((row, y) => row.forEach((t, x) => { if (t === 'L' && !MINE.exits.some((e) => e.x === x && e.y === y)) standing.push([x, y]); }));
  for (const [x, y] of standing) { const had = MINE.exits; openExits(x, y, roll); MINE.exits = [...had, ...MINE.exits]; }
});

// The key bearer: one creature of the floor, never one asleep as a rock or under the floor.
on('mine:floor', ({ type }) => {
  if (type !== 'key') return;
  const fit = slimes.filter((m) => !m.hidden && !m.bs && !MONSTERS[m.kind]?.pack);
  const m = fit[Math.floor(Math.random() * fit.length)] || slimes[0];
  if (m) m.key = true; else run.key = true;   // nobody to carry it: the hatch is open to you
});
on('monster:slain', ({ key, ambush, x, y, map }) => {
  if (map !== 'mine') return;
  if (key) { run.key = true; emit('sfx', 'chime'); notify('It dropped a heavy iron key! Now for the locked hatch.'); changed(); }
  if (ambush) ambushTurn();
});

// A chest of the floor's depth: on the floor by (x, y) if no other chest stands there, else straight into the bag.
function rewardChest(x, y) {
  const g = MAPS.mine.grid, d = distances(g, x, y), within = [];   // the nearest open floor you can walk to, up to four steps
  g.forEach((row, b) => row.forEach((t, a) => { if (t === 'f' && d[b][a] > 0 && d[b][a] <= 4) within.push([a, b, d[b][a]]); }));
  const near = within.sort((p, q) => p[2] - q[2])[0];
  if (!MINE.chest && near) { MINE.chest = { x: near[0], y: near[1], find: null }; g[near[1]][near[0]] = '$'; emit('world:changed', 'mine'); notify('A chest stands nearby.'); return; }
  giveLoot();
}
// One roll of a treasure chest's loot (as systems/treasure.js openChest), straight into the bag.
export function giveLoot() {
  const S = G.S, loot = chestLoot(MINE.eff).filter(([k]) => !(WEAPONS[k] && S.weapons.includes(k)));
  const [k, a, b] = loot[Math.floor(Math.random() * loot.length)], n = a + Math.floor(Math.random() * (b - a + 1));
  if (WEAPONS[k]) { giveFind(k, 'Among the spoils you found'); return; }
  if (PLACEABLES[k]) S.kit[k] = (S.kit[k] || 0) + n; else S.bag[k] = (S.bag[k] || 0) + n;
  notify(`Among the spoils: ${n} ${PLACEABLES[k]?.name || ITEMS[k].name}.`);
  changed();
}
on('mine:cleared', () => { if (MINE.type === 'clear' && MINE.exits[0]) rewardChest(MINE.exits[0].x, MINE.exits[0].y); });

// The hatch and the cursed chest.
function openHatch() {
  const h = MINE.hatch;
  if (!run.key) { notify('A hatch in the floor, locked fast. One of the creatures here carries its key.'); return; }
  MINE.hatch = null;
  emit('sfx', 'door');
  openExits(h.x, h.y);
  notify('The key turns. The hatch swings open onto a ladder down.');
  rewardChest(h.x, h.y);
  changed();
}
function openCursed() {
  if (run.waves) return;
  notify('The lid creaks. Something stirs in the dark all round you!');
  emit('sfx', 'boom');
  run.waves = 1;
  wave();
}
function wave() {
  const g = MAPS.mine.grid, c = MINE.cursed, kinds = kindsFor('hollow', MINE.eff).filter((k) => MONSTERS[k].move !== 'mimic');
  const spots = [];
  g.forEach((row, y) => row.forEach((t, x) => { const d = Math.hypot(x - c.x, y - c.y); if (t === 'f' && d >= 3 && d <= 7) spots.push([x, y]); }));
  const n = FLOORS.ambush.wave(MONSTER_COUNT(MINE.eff));
  run.foes = [];
  for (let i = 0; i < n && spots.length; i++) {
    const [x, y] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
    const m = spawnFloor(pickKind(kinds, 'hollow', Math.random, MINE.floor), x, y, MINE.eff);
    m.ambush = true; m.alerted = true; run.foes.push(m);
  }
  if (!run.foes.length) ambushTurn();
}
function ambushTurn() {
  if (!run.waves || run.foes.some((m) => slimes.includes(m))) return;
  if (run.waves < FLOORS.ambush.waves) { run.waves++; notify('More of them come!'); wave(); return; }
  run.waves = FLOORS.ambush.waves + 1;   // done
  const c = MINE.cursed, g = MAPS.mine.grid;
  MINE.cursed = null;
  if (!MINE.chest) { g[c.y][c.x] = '$'; MINE.chest = { x: c.x, y: c.y, find: null }; } else g[c.y][c.x] = 'f';
  giveLoot();
  emit('sfx', 'levelup'); emit('world:changed', 'mine');
  notify('The last of them falls, and the curse lifts. The chest is yours.');
  changed();
}
addUpdater(() => { if (run.waves && run.waves <= FLOORS.ambush.waves && G.S.map === 'mine') ambushTurn(); });

addInteraction(74, ({ tile, mapId }) => {
  if (mapId !== 'mine') return false;
  if (tile === KEY.hatch) { openHatch(); return true; }
  if (tile === CURSED) { openCursed(); return true; }
  if (tile === MINER) { talkToMiner(); return true; }   // v378
  return false;
});
addPrompt(74, ({ tx, ty, tile, mapId }) => {
  if (mapId !== 'mine') return null;
  if (tile === KEY.hatch) return run.key ? 'Unlock the hatch' : 'A locked hatch';
  if (tile === CURSED) return run.waves ? null : 'Open the cursed chest';
  if (tile === MINER) return run.found ? 'Talk to the miner' : 'Help the lost miner';
  if (tile === 'L') { const e = MINE.exits.find((x) => x.x === tx && x.y === ty); return e ? `Climb down: ${e.type ? FLOORS[e.type].name : bandOf(MINE.floor + 1)[e.special]?.name || 'down'}` : null; }
  return null;
});

// v378 (roadmap 121b) ---- a caving floor: the roof falls from the landing outward; reach the ladder first.
function layCave(g, spots, roll) {
  const [lx, ly] = along(spots, 0.95, roll);
  // the shortest way there kept clear of rocks (rocks count as passable for this), so the race can always be won
  const d = distances(g, lx, ly);
  for (let [x, y] = [2, 1], guard = 0; guard < 400 && d[y][x] > 0; guard++) {
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => d[b]?.[a] >= 0 && d[b][a] === d[y][x] - 1);
    if (!next) break;
    [x, y] = next;
    if (g[y][x] !== 'f' && g[y][x] !== 'L') { delete MINE.rocks[`${x},${y}`]; g[y][x] = 'f'; }
  }
  openExits(lx, ly, roll);
  run.cave = { t: -FLOORS.collapse.start, steps: distances(g, 2, 1), end: distances(g, 2, 1)[ly][lx], fallen: 0, tick: 0 };
  rewardChest(lx, ly);
}
function caveTurn(dt) {
  const c = run.cave, C = FLOORS.collapse;
  if (!c || G.S.map !== 'mine') return;
  c.t += dt; c.tick -= dt;
  if (c.t < 0 || c.tick > 0) return;
  c.tick = 0.25;   // the roof comes down in steps, four a second
  const front = c.t * C.speed, g = MAPS.mine.grid;
  if (front > c.end - C.safe) return;   // the ladder's end holds
  let changedAny = false;
  g.forEach((row, y) => row.forEach((t, x) => {
    const s = c.steps[y][x];
    if (s < 0 || t === 'X' || t === 'U' || t === 'L' || t === '$' || s >= c.end - C.safe) return;
    if (s < front) { row[x] = 'X'; delete MINE.rocks[`${x},${y}`]; changedAny = true; }
    else if (s < front + C.warn && t === 'f') { row[x] = CRACKING; changedAny = true; }   // cracking: the roof above it is next
  }));
  if (!changedAny) return;
  if (!c.started) { c.started = true; emit('sfx', 'boom'); notify('The roof gives way behind you! Run!'); }
  emit('world:changed', 'mine');
  const p = playerTile();
  if (g[p.ty]?.[p.tx] === 'X') {   // caught: hurt, and scrambled ahead of the fall
    hurtPlayer(Math.round(G.S.maxHp * C.hurt), G.S.x, G.S.y - 20);
    let best = null;
    g.forEach((row, y) => row.forEach((t, x) => { const s = c.steps[y][x]; if ((t === 'f' || t === CRACKING) && s >= front + 1 && (!best || s < best[2])) best = [x, y, s]; }));
    if (best) placePlayer('mine', best[0], best[1], G.S.dir);
    notify('Rock crashes down on you! You stagger clear, bruised.');
  }
}
addUpdater((dt) => { if (MINE.type === 'collapse') caveTurn(dt); });

// ---- a rune floor: step on every rune while the first is still lit.
function layRunes(g, spots, roll) {
  const n = FLOORS.runes.count, chosen = [along(spots, 0.6, roll)];
  while (chosen.length < n) {   // spread them out: each the farthest of a few tries from those already chosen
    let best = null;
    for (let i = 0; i < 12; i++) {
      const s = spots[Math.floor(roll() * spots.length)], far = Math.min(...chosen.map(([x, y]) => Math.abs(x - s[0]) + Math.abs(y - s[1])));
      if (!best || far > best[1]) best = [s, far];
    }
    chosen.push(best[0]);
  }
  run.runes = chosen.map(([x, y]) => { g[y][x] = RUNE.off; return { x, y, lit: 0 }; });
}
function runeTurn(dt) {
  if (!run.runes.length || run.runes.done || G.S.map !== 'mine') return;
  const g = MAPS.mine.grid, p = playerTile(), here = `${p.tx},${p.ty}`, stepped = here !== run.on;   // a rune lights as you step onto it, not while you stand there
  run.on = here;
  let redraw = false;
  for (const r of run.runes) {
    if (r.lit > 0 && (r.lit -= dt) <= 0) { r.lit = 0; g[r.y][r.x] = RUNE.off; redraw = true; notify('A rune fades and goes dark.'); }
    if (stepped && p.tx === r.x && p.ty === r.y && !r.lit) { r.lit = FLOORS.runes.lasts; g[r.y][r.x] = RUNE.on; redraw = true; emit('sfx', 'chime'); }
  }
  if (run.runes.every((r) => r.lit > 0)) {
    run.runes.done = true;
    const last = run.runes.find((r) => r.x === p.tx && r.y === p.ty) || run.runes[0];
    const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2]].map(([a, b]) => [last.x + a, last.y + b]).find(([a, b]) => g[b]?.[a] === 'f');
    if (spot) { openExits(spot[0], spot[1]); rewardChest(spot[0], spot[1]); }
    emit('sfx', 'levelup');
    notify('Every rune blazes at once. The floor opens onto a ladder down!');
    redraw = true;
  }
  if (redraw) { emit('world:changed', 'mine'); changed(); }
}
addUpdater((dt) => { if (MINE.type === 'runes') runeTurn(dt); });

// ---- a lost miner: find them; they show you the way down and give you something for it.
function talkToMiner() {
  const m = MINE.miner;
  if (run.found) { notify('"Go on ahead. I\'ll follow the rope marks back up, now I know where I am."'); return; }
  run.found = true;
  const g = MAPS.mine.grid, spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].map(([a, b]) => [m.x + a, m.y + b]).find(([a, b]) => g[b]?.[a] === 'f');
  notify('"Oh, thank the stones! My lamp went out hours ago. The way down is right here, I marked it. And take this, for finding me."');
  if (spot) openExits(spot[0], spot[1]);
  giveLoot();
  emit('sfx', 'chime');
  changed();
}
// Which way the miner's voice comes from, from where you stand.
function voice() {
  const m = MINE.miner, p = playerTile();
  if (!m) return '';
  const dx = m.x - p.tx, dy = m.y - p.ty;
  if (Math.abs(dx) + Math.abs(dy) < 5) return 'close by';
  const ns = dy < -2 ? 'north' : dy > 2 ? 'south' : '', ew = dx < -2 ? 'west' : dx > 2 ? 'east' : '';
  return `from the ${ns}${ns && ew ? '-' : ''}${ew}`;
}
addEntities(() => (G.S.map !== 'mine' || !MINE.miner ? [] : [{ y: MINE.miner.y * T + 12, draw: (c) => drawPerson(c, MINE.miner.x * T + 8, MINE.miner.y * T + 12, run.found ? 'down' : 'left', false, 0, FLOORS.miner.look) }]));

// What this floor asks of you, for the HUD's goal line (ui/goal.js).
export function floorGoal() {
  if (G.S.map !== 'mine' || MINE.zone !== 'hollow' || !MINE.type) return null;
  if (MINE.exits.length && MINE.type !== 'ambush' && MINE.type !== 'collapse') return 'The way down is open: choose a ladder.';
  if (MINE.type === 'clear') return `${FLOORS.clear.goal} (${slimes.length} left)`;
  if (MINE.type === 'key') return run.key ? 'You have the key: find the locked hatch.' : FLOORS.key.goal;
  if (MINE.type === 'collapse') return run.cave?.t < 0 ? `${FLOORS.collapse.goal} The roof holds for ${Math.ceil(-run.cave.t)} s.` : FLOORS.collapse.goal;
  if (MINE.type === 'runes') { const lit = run.runes.filter((r) => r.lit > 0); return `${FLOORS.runes.goal} (${lit.length} of ${run.runes.length} lit${lit.length ? `, the first fades in ${Math.ceil(Math.min(...lit.map((r) => r.lit)))} s` : ''})`; }
  if (MINE.type === 'miner') return `${FLOORS.miner.goal} A voice calls ${voice()}.`;
  if (MINE.type === 'ambush') return run.waves > FLOORS.ambush.waves ? 'The curse is lifted. The ladder is in sight.' : run.waves ? `Survive! Wave ${run.waves} of ${FLOORS.ambush.waves} (${run.foes.filter((m) => slimes.includes(m)).length} left)` : FLOORS.ambush.goal;
  return FLOORS[MINE.type].goal;
}
export const hasKey = () => run.key;

// Marks: a small sign over each ladder showing the floor it leads to, and the key's glow over its bearer.
const ICONS = {
  plain: (c, x, y) => { r(c, x - 2, y - 2, 4, 3, '#a8a29a'); r(c, x - 1, y - 3, 2, 1, '#c8c2b8'); },
  clear: (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#e8e0d0'); r(c, x - 1, y - 2, 1, 1, '#2b211a'); r(c, x + 1, y - 2, 1, 1, '#2b211a'); r(c, x - 1, y, 3, 1, '#e8e0d0'); },
  key: (c, x, y) => { r(c, x - 3, y - 2, 3, 3, KEY.glow); r(c, x - 2, y - 1, 1, 1, '#2b211a'); r(c, x, y - 1, 3, 1, KEY.glow); r(c, x + 2, y, 1, 1, KEY.glow); },
  ambush: (c, x, y) => { r(c, x - 3, y - 2, 6, 4, '#7a2a6a'); r(c, x - 3, y - 2, 6, 1, '#b04aa0'); r(c, x, y - 1, 1, 1, '#ffd98a'); },
  special: (c, x, y) => { r(c, x - 1, y - 3, 2, 6, '#ffe08a'); r(c, x - 3, y - 1, 6, 2, '#ffe08a'); },
};
addLayer(96, (c) => {   // over the mine's darkness (95): a choice you make, and the key you hunt, must read at a glance
  if (G.S.map !== 'mine' || MINE.zone !== 'hollow') return;
  for (const e of MINE.exits || []) {
    if (MAPS.mine.grid[e.y]?.[e.x] !== 'L') continue;
    const x = e.x * T + 8, y = e.y * T - 9;
    r(c, x - 7, y - 7, 14, 12, '#3a2c1e'); r(c, x - 6, y - 6, 12, 10, 'rgba(20,16,12,.92)'); r(c, x, y + 5, 1, 4, '#3a2c1e');   // a board on a post
    c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y);
    (ICONS[e.type] || ICONS.special)(c, x, y + 1);
    c.restore();
    if (e.type && FLOORS[e.type].reward) { r(c, x + 4, y - 9, 4, 4, '#e9c46a'); r(c, x + 5, y - 8, 1, 1, '#fff3c4'); r(c, x + 4, y - 9, 4, 1, '#c89a3a'); }   // a chest at the end of it
  }
  for (const m of slimes) if (m.key) {
    const t = performance.now() / 300, x = Math.round(m.x), y = Math.round(m.y - 20 - Math.sin(t) * 2);
    c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y); ICONS.key(c, x, y); c.restore();
  }
});

