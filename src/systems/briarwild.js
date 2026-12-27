// Roadmap 203: the Briarwild (data/briarwild.js): three places that each hold a root of the briar, the heart behind it,
// the Thornback and the chest with the thicket piece of the crypt key, a fire ring, and three caches.
// Saved in G.S.dusk.briar: fire (lit), roots (cut), boss (beaten), chest and caches (opened). What is under way (nests
// half smashed, a tussock sinking, the way round the Turnabout, a fight) is not: leaving the map starts it again.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addWorldUpdater, addInteraction, addLayer, addPrompt } from '../core/registry.js';
import { sceneDue } from '../data/bossScenes.js';   // 319
import { USE } from '../data/useOrder.js';
import { motion } from '../core/motion.js';
import { MAPS } from '../data/maps.js';
import { CHEST, CHEST_OPEN } from '../data/duskmarch.js';
import { BRIARWILD as B, ROOTS, ROOT_KEYS, BRIAR, ROOT, ROOT_CUT, NEST, TUSSOCK, FIRE, FIRE_LIT, RHYME, within, gapAt } from '../data/briarwild.js';
import { placePlayer, rewrite } from './world.js';
import { spawnBoss, slimes, riseOn, monstersOn } from './monsters.js';
import { raise, alive, tileOf, claim } from './catacombs.js';
import { addItem } from './quality.js';
import { hurtPlayer } from './health.js';
import { burst } from './animation.js';
import { ITEMS } from '../data/items.js';
import { drawTussocks, drawRoot } from '../render/briarwild.js';
import { TILE } from '../data/tiles.js';

const ID = B.map, SAP = ['#8a2f3a', '#c05a5a', '#3f5a2a'];
const S_ = () => G.S.dusk.briar, cut = (k) => S_().roots.includes(k);
const TUSSOCKS = MAPS[ID].grid.flatMap((row, y) => row.flatMap((t, x) => (t === TUSSOCK ? [[x, y]] : [])));
// Where the woods' creatures come out: the maze's ground, not the camp, the Combs or the rhyme stone's glade.
const GROUND = MAPS[ID].grid.flatMap((row, y) => row.flatMap((t, x) => (t === TILE.grass && ![B.camp, B.combs.rect, B.rhyme.rect].some((r) => within(r, x, y)) ? [[x, y]] : [])));

// What is under way, never saved.
export const run = {};
function reset() { Object.assign(run, { t: 0, hits: {}, nests: B.combs.nests.map(() => B.combs.hits), swarm: 0, sinking: new Map(), sunk: new Map(), inside: false, step: 0, guard: null, warmed: false, boss: null }); }
reset();

// Every tile that shows a step, set from the save and from what is under way.
export function setBriar() { rewrite(ID, layBriar); }
function layBriar() {
  const b = S_(), g = MAPS[ID].grid;
  for (const k of ROOT_KEYS) { const [x, y] = ROOTS[k].at; g[y][x] = cut(k) ? ROOT_CUT : ROOT; }
  B.heart.gate.forEach((row, i) => row.forEach(([x, y]) => { g[y][x] = b.roots.length > i && !(run.boss && i === B.heart.gate.length - 1) ? TILE.path : BRIAR; }));
  B.turn.gate.forEach(([x, y]) => { g[y][x] = cut('turn') ? TILE.path : BRIAR; });
  B.combs.nests.forEach(([x, y], i) => { g[y][x] = cut('combs') || run.nests[i] <= 0 ? TILE.path : NEST; });
  for (const [x, y] of TUSSOCKS) g[y][x] = run.sunk.has(`${x},${y}`) ? TILE.water : TUSSOCK;
  g[B.fire.y][B.fire.x] = b.fire ? FIRE_LIT : FIRE;
  g[B.heart.chest.y][B.heart.chest.x] = b.chest ? CHEST_OPEN : CHEST;
  B.caches.forEach(([x, y], i) => { g[y][x] = b.caches.includes(i) ? CHEST_OPEN : CHEST; });
}
on('game:loaded', () => { reset(); setBriar(); });
on('game:reset', () => { if (G.S?.dusk?.briar) { reset(); setBriar(); } });
on('day:start', () => { if (G.S?.dusk?.briar) { reset(); setBriar(); } });

const grow = (map, list) => raise(map, list, B.tough);
riseOn(ID, grow);   // what the Thornback calls is as tough as the rest
const pick = (list) => { let t = Math.random() * list.reduce((a, [, w]) => a + w, 0); for (const [k, w] of list) if ((t -= w) < 0) return k; return list[0][0]; };
function populate() {
  const [px, py] = tileOf(), far = GROUND.filter(([x, y]) => Math.hypot(x - px, y - py) >= B.wild.away), n = B.wild.n[0] + Math.floor(Math.random() * (B.wild.n[1] - B.wild.n[0] + 1));
  while (slimes.length < n || monstersOn() !== ID) grow(ID, [[pick(B.wild.kinds), ...far[Math.floor(Math.random() * far.length)]]]);
}
on('map:changed', (id) => {
  if (!G.S?.dusk?.briar || (id !== ID && !run.t)) return;
  if (id === ID && monstersOn() === ID && slimes.length) return;   // the other farmer is already in here
  if (id !== ID && [G.S, G.P2].some((f) => f?.map === ID)) return;
  reset(); setBriar();
  if (id === ID) populate();
});

// ---- cutting: roots and nests answer a weapon's swing, as weeds do ----
const hit = ([x, y], colors) => burst(x * T + 8, y * T + 8, colors, 10, { speed: 50, up: 40, size: 2, life: 0.45, gravity: 160, shrink: true });
function strikeNest(i) {
  if (cut('combs') || run.nests[i] <= 0) return;
  run.nests[i]--; hit(B.combs.nests[i], ['#c9a05a', '#8a6a3a', '#f0d890']); emit('sfx', 'rustle');
  if (run.nests[i] > 0) return;
  setBriar();
  const left = run.nests.filter((n) => n > 0).length;
  notify(left ? `The nest splits open and falls quiet. ${left} left.` : 'The last nest is down. Nothing guards the root of the Combs now.');
}
export function strikeRoot(k) {
  if (cut(k)) return;
  if (k === 'combs' && run.nests.some((n) => n > 0)) { notify('Wasps pour over the root each time you swing. Smash their nests first.'); return; }
  if (k === 'turn' && run.guard && alive(run.guard)) { notify('Something in the hollow is still between you and the root.'); return; }
  hit(ROOTS[k].at, SAP); emit('sfx', 'rustle');
  run.hits[k] = (run.hits[k] || 0) + 1;
  if (run.hits[k] < B.rootHits) return;
  S_().roots.push(k); run.sinking.clear(); run.sunk.clear(); setBriar(); emit('sfx', 'chime');
  const left = ROOT_KEYS.filter((r) => !cut(r)).map((r) => ROOTS[r].name);
  notify(left.length ? `The root of ${ROOTS[k].name} is cut. Far off, a row of the briar withers. Still feeding it: ${left.join(' and ')}.`
    : 'The last root is cut. At the heart of the wood the briar falls to dust, and something behind it wakes.');
  changed();
}
on('swing', ({ map, x, y, reach }) => {
  if (map !== ID || !G.S?.dusk?.briar) return;
  const near = ([tx, ty]) => Math.hypot(tx * T + 8 - x, ty * T + 8 - y) <= reach + 6;
  B.combs.nests.forEach((n, i) => { if (near(n)) strikeNest(i); });
  for (const k of ROOT_KEYS) if (near(ROOTS[k].at)) strikeRoot(k);
});

// ---- things you use ----
const haul = (loot) => {
  for (const [k, n] of Object.entries(loot)) addItem(k, n);
  return Object.entries(loot).map(([k, n]) => `${n} ${(ITEMS[k]?.name || k).toLowerCase()}`).join(', ');
};
export function openCache(i) {
  const b = S_();
  if (b.caches.includes(i)) { notify('The cache is empty.'); return; }
  b.caches.push(i); setBriar(); emit('sfx', 'chime');
  notify(`A woodcutter's cache, long forgotten: ${haul(B.loot.cache[i])}.`);
  changed();
}
export function openHeart() {
  const b = S_();
  if (!b.boss) { notify('Not with the Thornback breathing down your neck.'); return; }
  if (b.chest) { notify('The old chest is empty.'); return; }
  b.chest = true; setBriar(); emit('sfx', 'chime');
  notify(`Under the torn lid: ${haul(B.loot.chest)}.`);
  if (!G.S.dusk.key) claim('tangle');
  changed();
}
export function useFire() {
  const b = S_(), S = me();
  if (!b.fire) { b.fire = true; setBriar(); emit('sfx', 'chime'); }
  if (run.warmed) { notify('The fire burns low and steady.'); return; }
  run.warmed = true; S.hp = S.maxHp;
  notify('You rest at the fire until your wounds stop aching. It will do that once each time you come.');
  changed();
}
addInteraction(USE.landmark, ({ tx, ty, mapId, item }) => {
  if (mapId !== ID) return false;
  const t = MAPS[ID].grid[ty]?.[tx];
  if (t === FIRE || t === FIRE_LIT) { useFire(); return true; }
  if (t === RHYME) { emit('ui:message', { title: 'The rhyme stone', text: B.rhyme.text }); return true; }
  if (t === CHEST || t === CHEST_OPEN) {
    const i = B.caches.findIndex(([x, y]) => x === tx && y === ty);
    if (i >= 0) openCache(i); else openHeart();
    return true;
  }
  // from inside the root's hollow you can always squeeze out, so nobody is ever stuck in it
  if (t === BRIAR && within(B.turn.hollow, ...tileOf())) { placePlayer(ID, B.turn.out.x, B.turn.out.y, 'right'); notify('You push out through the thorns. There is no getting back in that way.'); return true; }
  if (item === 'sword') return false;   // the swing answers
  if (t === BRIAR) { notify('Briar as thick as your arm. No blade will cut it while its roots drink.'); return true; }
  if (t === ROOT) { notify('A root as wide as a barrel, wet with sap. Swing your weapon (slot 5) at it.'); return true; }
  if (t === NEST) { notify('A wasp nest, humming. Swing your weapon (slot 5) at it.'); return true; }
  if (t === ROOT_CUT) { notify('The cut root is dry and grey.'); return true; }
  return false;
});
addPrompt(USE.landmark, ({ tile, mapId }) => (mapId !== ID ? null : tile === FIRE ? 'Light the fire' : tile === FIRE_LIT ? 'Rest by the fire' : tile === RHYME ? 'Read the stone' : tile === CHEST ? 'Open the chest' : null));

// ---- the Turnabout ----
function leave(side) {
  const U = B.turn;
  run.inside = false;
  if (side !== U.order[run.step]) {
    run.step = 0;
    placePlayer(ID, U.outside.x, U.outside.y, 'right'); emit('sfx', 'rustle');
    notify('The path bends, and bends again, and lets you out where you came in.');
    if (slimes.length < 18) grow(ID, Array.from({ length: U.wrong }, (_, i) => ['bristle', U.outside.x + 1, U.outside.y + (i ? 3 : -3)]));
    return;
  }
  run.step++;
  emit('sfx', 'chime');
  if (run.step < U.order.length) {
    const [x, y, dir] = U.enter[side];
    placePlayer(ID, x, y, dir);
    notify(['The same clearing. But a bird has stopped singing.', 'The same clearing. The light comes greener now.', 'The same clearing, and the smell of sap.'][run.step - 1]);
    return;
  }
  run.step = 0;
  placePlayer(ID, U.land.x, U.land.y, 'left');
  run.guard ||= grow(ID, U.guard);
  notify('The trees let you through. A hollow, a great root, and things that sleep round it.');
}

// ---- the Fen ----
function sink(k) {
  const [x, y] = k.split(',').map(Number);
  run.sinking.delete(k); run.sunk.set(k, run.t + B.fen.rise);
  MAPS[ID].grid[y][x] = TILE.water; retile(ID, [[x, y]]);
}
function fen(x, y) {
  const S = me(), k = `${x},${y}`;
  if (MAPS[ID].grid[y]?.[x] === TUSSOCK && !run.sinking.has(k)) run.sinking.set(k, run.t + B.fen.sink);
  let fell = false;
  for (const [q, t] of [...run.sinking]) if (run.t >= t) { sink(q); if (q === k) fell = true; }
  for (const [q, t] of [...run.sunk]) if (run.t >= t) { const [a, b] = q.split(',').map(Number); run.sunk.delete(q); MAPS[ID].grid[b][a] = TUSSOCK; retile(ID, [[a, b]]); }
  if (!fell) return;
  placePlayer(ID, B.fen.back.x, B.fen.back.y, 'down'); emit('sfx', 'splash');
  notify('The tussock goes down under you. You drag yourself back to the bank.');
  hurtPlayer(B.fen.dmg, S.x, S.y + 8, { type: 'environmental' });
}

// ---- the heart ----
function wake() {
  const { kind, x, y } = B.heart.boss;
  run.boss = spawnBoss(ID, kind, x, y); setBriar(); emit('sfx', 'hurt');
  if (!sceneDue(me(), kind)) notify('New briar knots shut behind you. The mound by the chest gets to its feet: the Thornback!');
}
addWorldUpdater((dt) => {
  const S = me();
  if (S?.map !== ID || !S.dusk?.briar) return;
  run.t += dt;
  const [x, y] = tileOf(), b = S_();
  if (!cut('combs')) {
    run.swarm -= dt;
    const live = B.combs.nests.filter((n, i) => run.nests[i] > 0 && Math.hypot(n[0] - x, n[1] - y) <= B.combs.near);
    if (live.length && run.swarm <= 0) {
      run.swarm = B.combs.every;
      if (slimes.filter((m) => m.kind === 'wasp').length < B.combs.cap) { const [nx, ny] = live[Math.floor(Math.random() * live.length)]; grow(ID, [['wasp', nx, ny + 1]]); }
    }
  }
  if (!cut('turn')) {
    const side = run.inside && gapAt(x, y);
    if (within(B.turn.rect, x, y)) run.inside = true;
    else if (side) { leave(side); return; }
  }
  if (!cut('fen') && (run.sinking.size || run.sunk.size || within(B.fen.rect, x, y))) { fen(x, y); if (mapNow() !== ID) return; }   // fainting took you home
  if (!b.boss && !run.boss && b.roots.length === ROOT_KEYS.length && within(B.heart.rect, x, y) && x <= B.heart.in) wake();
  if (run.boss && !slimes.includes(run.boss)) {
    b.boss = true; run.boss = null; setBriar(); emit('sfx', 'levelup');
    notify('The Thornback goes down like a felled oak. The briar lets go of the gate, and of the chest.');
    changed();
  }
});
addLayer(9, (c) => {
  if (mapNow() !== ID || !G.S?.dusk?.briar) return;
  for (const k of ROOT_KEYS) if (!cut(k)) drawRoot(c, ROOTS[k].at, motion.shake ? 0.5 + 0.5 * Math.sin(run.t * 3) : 0.5);   // still with screen shake off (the reduced-motion choice)
  if (run.sinking.size) drawTussocks(c, run.sinking, run.t, B.fen.sink);
});
