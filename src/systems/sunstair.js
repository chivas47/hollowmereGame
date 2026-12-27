// Roadmap 279: the Sunless Stair (data/sunstair.js): twelve dark halls under the Sun Vault, and what a beam of sun does
// to the dead wherever one is laid. G.S.sunstair: best (the deepest hall lit), chests (landings opened this week, by hall),
// week, king (he has fallen once). The hall you are in is not saved: leaving, or fainting, is out.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addWorldUpdater, addInteraction, addPrompt, addLayer, addEntities, addLight, addDark } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { ITEMS } from '../data/items.js';
import { STAIR, hallOf, hallGrid, hallBeam, hallPlan, startsOf } from '../data/sunstair.js';
import { motion } from '../core/motion.js';
import { placePlayer, occupied, rewrite } from './world.js';
import { slimes, monstersOn, hitMonster } from './monsters.js';
import { raise } from './catacombs.js';
import { giveFind } from './gear.js';
import { addItem } from './quality.js';
import { courtBeam, vaultBeam, sunUp } from './dunes.js';
import { drawBeam, drawKing } from '../render/dunes.js';
import { MONSTERS, UNDEAD } from '../data/monsters.js';
import { addBossFight } from './bossFights.js';
import { meetBoss } from './bossScenes.js';
import { sceneDue } from '../data/bossScenes.js';
import { headOf } from '../render/guardianArt.js';

const HERE = STAIR.map, S_ = () => G.S.sunstair, weekNow = () => Math.floor((G.S.day - 1) / 7);
// The hall under way: hall (data), turns, lit (eyes the beam is on), solved, foes, king (the creature), t.
export const here = {};
const floorOf = () => MAPS[HERE].grid;
const beamNow = () => hallBeam(here.hall, here.turns, floorOf());
const landingHere = () => Object.hasOwn(STAIR.chests, here.hall.n);

function newWeek() { const s = S_(); if (s.week !== weekNow()) { s.week = weekNow(); s.chests = []; } }
function draw() {
  const { hall, turns, lit, solved } = here, n = hall.n;
  const m = hallGrid(hall, turns, { open: solved, lit, chest: landingHere() ? (S_().chests.includes(n) ? 'open' : 'shut') : null });
  rewrite(HERE, () => floorOf().forEach((row, y) => row.forEach((_, x) => { row[x] = m[y][x]; })));   // 312: a mirror turned is a few tiles, not the hall
}
function build(n) {
  newWeek();
  const hall = hallOf(S_().week, n);
  Object.assign(here, { hall, turns: [...hall.turns], lit: [], solved: false, foes: [], king: null, t: 0, burn: 0, told: false });
  draw(); here.lit = beamNow().lit; draw();
}
// Down into hall n of this week.
export function enterHall(n) {
  build(n); slimes.length = 0;
  for (const f of [G.S, G.P2]) if (f?.map === HERE) Object.assign(f, { x: STAIR.land.x * T + 8, y: STAIR.land.y * T + 12, dir: 'up' });   // two farmers go down together
  placePlayer(HERE, STAIR.land.x, STAIR.land.y, 'up'); emit('map:changed', HERE);
  const { hall } = here, P = hallPlan(n), far = [];
  floorOf().forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && Math.hypot(x - STAIR.land.x, y - STAIR.land.y) >= STAIR.foes.away) far.push([x, y]); }));
  const any = () => far[Math.floor(Math.random() * far.length)], kind = () => { let t = Math.random() * STAIR.foes.kinds.reduce((a, [, w]) => a + w, 0); return STAIR.foes.kinds.find(([, w]) => (t -= w) < 0)[0]; };
  if (hall.king) { if (!sceneDue(G.S, STAIR.king.kind)) notify('The last hall. Something very tall gets up off a very old bed. "WHO PUT OUT THE SUN?"'); crown(); }
  else {
    here.foes = raise(HERE, Array.from({ length: P.foes }, () => [kind(), ...any()]), P.tough);
    notify(n === 1 ? 'Hall 1 of 12. No lamp, no window: one thread of sun, and mirrors to send it by. The dead stay out of its way.' : n === 4 ? 'Hall 4. A hoop of glass on a stand: the light goes through it, and on. Every eye has to be lit at once.' : `Hall ${n} of 12.`);
  }
  changed();
}
function crown() {
  const K = STAIR.king, [m] = raise(HERE, [[K.kind, ...K.at]], { floor: 1, hp: 1, dmg: 1 });   // his numbers are his own, not the depth's
  Object.assign(m, { maxHp: m.hp, scale: 2, stage: 1, cloak: 0, shade: true, open: 0, calls: K.calls - 1, hunts: true });
  here.king = m; here.foes = [m]; here.unseen = true;
  meetBoss({ m, kind: K.kind, map: HERE, mood: K.mood, title: K.title });   // 319: his scene, the first time
}
const card = (line, fell = false) => emit('boss:card', { map: HERE, name: MONSTERS[STAIR.king.kind].name, line, fell });
on('boss:enter', ({ F }) => { if (F.m === here.king) here.unseen = false; });
// 294: his fight, as the HUD and the music know every guardian's.
addBossFight((map) => {
  const m = here.king, K = STAIR.king;
  if (map !== HERE || !m || !slimes.includes(m)) return null;
  return { m, unseen: here.unseen, stage: m.stage, open: !m.shade, marks: Array.from({ length: K.calls - 1 }, (_, i) => 1 - (i + 1) / K.calls), hint: K.hints[!m.shade ? 'open' : m.cloak > 0 ? 'cloak' : 'dark'] };
});

// ---- mirrors and eyes ----
export function turnHere(i) {
  here.turns[i] = here.turns[i] ? 0 : 1;
  const was = here.lit.length; draw(); here.lit = beamNow().lit; draw();
  emit('sfx', here.lit.length > was ? 'levelup' : 'chime');
  const all = Object.keys(here.hall.eyes);
  if (!here.solved && all.length && all.every((k) => here.lit.includes(k))) solve('Every eye is open. The slab over the stair sinks out of sight.');
  changed();
}
function solve(said) {
  const n = here.hall.n, s = S_(), first = n > s.best;
  here.solved = true; s.best = Math.max(s.best, n); draw(); emit('sfx', 'levelup'); notify(said);
  if (first && !(n % STAIR.landing) && n < STAIR.halls) notify(`A landing. From now on you can start from hall ${n + 1}.`);
}
export function openLanding() {
  const n = here.hall.n, s = S_();
  if (s.chests.includes(n)) { notify('Empty. The Stair will have moved, and filled it, by Monday.'); return; }
  if (!here.solved) { notify(here.hall.king ? 'His hand is on the lid. Not while he stands.' : 'The lid will not lift in the dark. Light the eyes first.'); return; }
  s.chests.push(n); draw(); emit('sfx', 'chime');
  const got = STAIR.chests[n]; for (const [k, q] of Object.entries(got)) addItem(k, q);
  notify(`A chest at the landing: ${Object.entries(got).map(([k, q]) => `${q} ${ITEMS[k].name.toLowerCase()}`).join(', ')}.`);
  emit('dunes:found', { sure: true }); changed();
}

// ---- the sun burns the dead ----
const nearLine = (pts, m) => pts.some((p, i) => {
  if (!i) return false;
  const [ax, ay] = pts[i - 1].map((v) => v * T + 8), [bx, by] = p.map((v) => v * T + 8), y = m.y - 4, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, k = L ? Math.max(0, Math.min(1, ((m.x - ax) * dx + (y - ay) * dy) / L)) : 0;
  return Math.hypot(m.x - ax - dx * k, y - ay - dy * k) <= STAIR.burn.near * (m.scale || 1);
});
// The beam laid on a map right now; null: none just now; undefined: a map that never has one.
export const beamOn = (id) => (id === HERE ? (here.hall ? beamNow().pts : null) : id === 'sunvault' ? vaultBeam().pts : id === 'desert' ? (sunUp() ? courtBeam().pts : null) : undefined);
let clock = 0, warned = false;
function burn(id, dt) {
  if ((clock += dt) < STAIR.burn.every || monstersOn() !== id || !slimes.length) return;
  clock = 0;
  const pts = beamOn(id);
  if (!pts) return;
  for (const m of [...slimes]) if (!m.shade && nearLine(pts, m)) {
    const dead = UNDEAD.includes(m.kind);
    if (dead && !warned) { warned = true; notify('Where the sun touches the dead, they burn. A mirror is a weapon down here.'); }
    hitMonster(m, dead ? STAIR.burn.dead : STAIR.burn.other, 0, 0, false, true);
  }
}
function reign(dt) {
  const m = here.king, K = STAIR.king;
  if (!m || here.solved) return;
  if (!slimes.includes(m)) {
    here.king = null; for (const o of [...slimes]) if (o.called) slimes.splice(slimes.indexOf(o), 1);
    const first = !S_().king; S_().king = true; emit('boss:fell', { kind: K.kind, map: HERE }); card(K.last, true);
    solve('He lies down in the light, and for the first time in a very long while, sleeps.');
    if (first) giveFind(K.blade, 'Laid across the bed, still warm, you found');
    changed(); return;
  }
  const pts = beamNow().pts;
  if (m.shade) {
    const was = m.cloak > 0;
    if ((m.cloak -= dt) <= 0 && was) changed();
    if (m.cloak <= 0 && nearLine(pts, m)) { m.shade = false; m.open = K.open; emit('sfx', 'crit'); changed(); if (!here.told) { here.told = true; notify('The sun finds him, and the dark comes off him like a coat. NOW.'); } }
  } else if ((m.open -= dt) <= 0) {   // he puts out the light: a mirror on the beam's way is turned
    m.shade = true; m.cloak = K.cloak; m.still = 0.8;
    const on_ = here.hall.mirrors.flatMap(([x, y], i) => (pts.some(([a, b]) => a === x && b === y) ? [i] : []));
    if (on_.length) { const i = on_[Math.floor(Math.random() * on_.length)]; here.turns[i] = here.turns[i] ? 0 : 1; draw(); emit('sfx', 'chime'); notify('He strikes a mirror round, and the dark closes on him again.'); }
    changed();
  }
  if (m.calls > 0 && m.hp <= m.maxHp * (m.calls / K.calls)) {
    m.calls--; m.stage++; m.still = 0.8;   // it stands and lifts its hands
    const up = raise(HERE, [[5, 5], [18, 11], [5, 11]].map(([x, y]) => ['wraith', x, y]), hallPlan(9).tough);
    for (const o of up) o.called = true;
    notify('"UP," he says, and the floor obeys.'); changed();
  }
  if (!m.shade) { m.still = Math.max(m.still || 0, m.open); m.kx = m.ky = 0; }   // 294: on his knees he neither follows nor hurts, nor is he thrown out of the light
}
addWorldUpdater((dt) => {
  const id = mapNow();
  if (!G.S?.sunstair || ![HERE, 'sunvault', 'desert'].includes(id)) return;
  burn(id, dt);
  if (id !== HERE || !here.hall) return;
  here.t += dt; reign(dt);
});

// ---- the ways in, down and out ----
on('game:loaded', () => { warned = false; if (G.S && mapNow() === HERE) enterHall(startsOf(S_().best).at(-1)); else if (G.S?.sunstair) build(1); });
on('game:reset', () => { if (G.S?.sunstair) build(1); });
export function useStair() {   // in the vault: from the top, or from a landing you have lit
  if (occupied(HERE) && here.hall) { placePlayer(HERE, STAIR.land.x, STAIR.land.y, 'up'); emit('map:changed', HERE); return; }   // the other farmer is down there: join them
  const starts = startsOf(S_().best);
  if (starts.length > 1) emit('ui:sunstair', { starts }); else enterHall(1);
}
addInteraction(USE.landmark, ({ tx, ty, tile, mapId }) => {
  if (mapId === 'sunvault' && tile === TILE.sunStair) { useStair(); return true; }
  if (mapId !== HERE || !here.hall) return false;
  const i = here.hall.mirrors.findIndex(([x, y]) => x === tx && y === ty);
  if (i >= 0) { turnHere(i); return true; }
  switch (tile) {
    case TILE.sunStair: enterHall(here.hall.n + 1); return true;
    case TILE.vaultDoor: notify(`A slab over the stair. ${here.lit.length} of ${Object.keys(here.hall.eyes).length} eyes lit.`); return true;
    case TILE.duneChest: case TILE.duneChestOpen: openLanding(); return true;
    case TILE.glassEye: case TILE.glassEyeLit: notify('Glass, thick as your arm. Light goes in one side and out the other.'); return true;
    case TILE.sunEye: notify('A stone eye, shut.'); return true;
    case TILE.sunEyeLit: notify('A stone eye, open and warm.'); return true;
    case TILE.sunWell: notify('A slot in the stone. However deep this is, the sun still comes down it.'); return true;
    default: return false;
  }
});
addPrompt(USE.landmark, ({ tile, mapId }) => (mapId !== HERE && !(mapId === 'sunvault' && tile === TILE.sunStair) ? null
  : { [TILE.sunMirror]: 'Turn the mirror', [TILE.sunMirrorTurned]: 'Turn the mirror', [TILE.sunStair]: 'Go down', [TILE.duneChest]: 'Open the chest' }[tile] || null));

// ---- drawing ----
addLayer(12, (c) => { if (mapNow() === HERE && here.hall) drawBeam(c, beamNow().pts, motion.shake ? here.t : 0); });
addEntities(() => (mapNow() !== HERE || !here.king || !slimes.includes(here.king) ? [] : [{ y: here.king.y + 0.5, draw: (c) => { drawKing(c, here.king, headOf(here.king), motion.shake ? here.t : 0); } }]));
addDark(({ mapId }) => (mapId === HERE ? [{ rgb: '5,6,12', alpha: 0.72 }] : null));
addLight(({ mapId, viewer }) => {
  if (mapId !== HERE || !here.hall) return null;
  const at = (x, y, q, cut = 0.9) => ({ x, y, r: q * T, cut, flick: 0.02, rate: 2, glow: { rgb: '255,220,130', a: 0.2, r: q * T * 0.7 } }), out = [];
  if (viewer) out.push({ x: viewer.x, y: viewer.y - 8, r: 3.6 * T, cut: 0.6, flick: 0, rate: 1 });
  const { pts } = beamNow();
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2)); for (let k = 0; k <= n; k++) out.push(at((ax + (bx - ax) * k / n) * T + 8, (ay + (by - ay) * k / n) * T + 8, 2.6)); }
  const K = here.king; if (K?.stage >= 3 && slimes.includes(K)) out.push({ x: K.x, y: K.y - 30, r: 6 * T, cut: 0.95, flick: 0.12, rate: 5, glow: { rgb: '255,150,50', a: 0.22, r: 4.5 * T } });   // 293: on fire at the last
  for (const k of here.lit) out.push(at(here.hall.eyes[k][0] * T + 8, here.hall.eyes[k][1] * T + 8, 3.4));
  return out;
});
