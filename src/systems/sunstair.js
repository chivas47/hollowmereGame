// Roadmap 279: the Sunless Stair (data/sunstair.js): twelve dark halls under the Sun Vault, and what a beam of sun does
// to the dead wherever one is laid. G.S.sunstair: best (the deepest hall lit), chests (landings opened this week, by hall),
// week, king (he has fallen once). The hall you are in is not saved: leaving, or fainting, is out.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt, addLayer, addEntities, addLight, addDark } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { STAIR, hallOf, hallGrid, hallBeam, hallPlan, startsOf } from '../data/sunstair.js';
import { motion } from '../core/motion.js';
import { placePlayer, occupied, rewrite } from './world.js';
import { addPlaceClock, tellAll } from './partner.js';
import { slimes, creaturesOn, clearCreatures, hitMonster } from './monsters.js';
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
import { drawHeld } from '../render/lairArt.js';
import { BACK, grown } from '../data/lairs.js';
import { mark, liftAll, hold, volley, nearest, runTimers, due } from './lairKit.js';
import { amounts } from '../data/items.js';   // 420

const HERE = STAIR.map, S_ = () => G.S.sunstair, weekNow = () => Math.floor((G.S.day - 1) / 7);
// The hall under way: hall (data), turns, lit (eyes the beam is on), dark (the mirror the King's dark is on, or null), solved, foes, king (the creature),
// fight (his, as systems/lairKit.js has a guardian's), t.
export const here = {};
const floorOf = () => MAPS[HERE].grid;
const beamNow = () => hallBeam(here.hall, here.turns, floorOf(), here.dark);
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
  if (here.fight) liftAll(here.fight);
  Object.assign(here, { hall, turns: [...hall.turns], lit: [], dark: null, solved: false, foes: [], king: null, fight: null, t: 0, burn: 0, told: false });
  draw(); here.lit = beamNow().lit; draw();
}
// Down into hall n of this week.
export function enterHall(n) {
  build(n); clearCreatures(HERE);
  for (const f of [G.S, G.P2]) if (f?.map === HERE) Object.assign(f, { x: STAIR.land.x * T + 8, y: STAIR.land.y * T + 12, dir: 'up' });   // two farmers go down together
  placePlayer(HERE, STAIR.land.x, STAIR.land.y, 'up'); emit('map:changed', HERE);
  const { hall } = here, P = hallPlan(n), far = [];
  floorOf().forEach((row, y) => row.forEach((t, x) => { if (t === TILE.caveFloor && Math.hypot(x - STAIR.land.x, y - STAIR.land.y) >= STAIR.foes.away) far.push([x, y]); }));
  const any = () => far[Math.floor(Math.random() * far.length)], kind = () => { let t = Math.random() * STAIR.foes.kinds.reduce((a, [, w]) => a + w, 0); return STAIR.foes.kinds.find(([, w]) => (t -= w) < 0)[0]; };
  if (hall.king) { if (!sceneDue(G.S, STAIR.king.kind)) tellAll(HERE, 'The last hall. Something very tall gets up off a very old bed. "WHO PUT OUT THE SUN?"'); crown(); }
  else {
    here.foes = raise(HERE, Array.from({ length: P.foes }, () => [kind(), ...any()]), P.tough);
    tellAll(HERE, n === 1 ? 'Hall 1 of 12. No lamp, no window: one thread of sun, and mirrors to send it by. The dead stay out of its way.' : n === 4 ? 'Hall 4. A hoop of glass on a stand: the light goes through it, and on. Every eye has to be lit at once.' : `Hall ${n} of 12.`);
  }
  changed();
}
function crown() {
  const K = STAIR.king, [m] = raise(HERE, [[K.kind, ...K.at]], { floor: 1, hp: 1, dmg: 1 });   // his numbers are his own, not the depth's
  Object.assign(m, { maxHp: m.hp, scale: 2, stage: 1, cloak: 0, shade: true, open: 0, calls: K.calls - 1, hunts: true });
  here.king = m; here.foes = [m]; here.unseen = true;
  const D = grown(K, 1);
  here.fight = { m, kind: K.kind, map: HERE, mood: K.mood, title: K.title, D, next: D.move.first, timers: [], own: {} };
  meetBoss(here.fight);   // 319: his scene, the first time
}
const card = (line, fell = false) => emit('boss:card', { map: HERE, name: MONSTERS[STAIR.king.kind].name, line, fell });
on('boss:enter', ({ F }) => { if (F.m === here.king) here.unseen = false; });
// 294: his fight, as the HUD and the music know every guardian's.
addBossFight((map) => {
  const m = here.king, K = STAIR.king;
  if (map !== HERE || !m || !slimes.includes(m)) return null;
  return { m, unseen: here.unseen, stage: m.stage, open: !m.shade, marks: Array.from({ length: K.calls - 1 }, (_, i) => 1 - (i + 1) / K.calls), hint: K.hints[!m.shade ? 'open' : here.dark !== null ? 'shut' : m.cloak > 0 ? 'cloak' : 'dark'] };
});

// ---- mirrors and eyes ----
export function turnHere(i) {
  if (here.dark === i) { here.dark = null; emit('sfx', 'levelup'); notify('The dark lets go of the mirror, and the light runs on.'); changed(); return; }   // 321: the first press works it clear
  here.turns[i] = here.turns[i] ? 0 : 1;
  const was = here.lit.length; draw(); here.lit = beamNow().lit; draw();
  emit('sfx', here.lit.length > was ? 'levelup' : 'chime');
  const all = Object.keys(here.hall.eyes);
  if (!here.solved && all.length && all.every((k) => here.lit.includes(k))) solve('Every eye is open. The slab over the stair sinks out of sight.');
  changed();
}
function solve(said) {
  const n = here.hall.n, s = S_(), first = n > s.best;
  here.solved = true; s.best = Math.max(s.best, n); draw(); emit('sfx', 'levelup'); tellAll(HERE, said);
  if (first && !(n % STAIR.landing) && n < STAIR.halls) tellAll(HERE, `A landing. From now on you can start from hall ${n + 1}.`);
}
export function openLanding() {
  const n = here.hall.n, s = S_();
  if (s.chests.includes(n)) { notify('Empty. The Stair will have moved, and filled it, by Monday.'); return; }
  if (!here.solved) { notify(here.hall.king ? 'His hand is on the lid. Not while he stands.' : 'The lid will not lift in the dark. Light the eyes first.'); return; }
  s.chests.push(n); draw(); emit('sfx', 'chime');
  const got = STAIR.chests[n]; for (const [k, q] of Object.entries(got)) addItem(k, q);
  notify(`A chest at the landing: ${amounts(got)}.`);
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
const clock = {};   // by map
let warned = false;
function burn(id, dt) {
  if ((clock[id] = (clock[id] || 0) + dt) < STAIR.burn.every || !creaturesOn(id).length) return;
  clock[id] = 0;
  const pts = beamOn(id);
  if (!pts) return;
  for (const m of creaturesOn(id)) if (!m.shade && nearLine(pts, m)) {
    const dead = UNDEAD.includes(m.kind);
    if (dead && !warned) { warned = true; tellAll(id, 'Where the sun touches the dead, they burn. A mirror is a weapon down here.'); }
    hitMonster(m, dead ? STAIR.burn.dead : STAIR.burn.other, 0, 0, false, true);
  }
}
// 321: his blow: the dark gathers round you, settles, and closes there, but not where the beam lies.
function close(F) {
  const M = F.D.move, f = nearest(HERE, F.m.x, F.m.y);
  if (!f) return;
  mark(F, { shape: { circle: [f.x, f.y - 2, M.r] }, warn: M.warn, lock: M.lock, aim(k) { k.shape.circle[0] = f.x; k.shape.circle[1] = f.y - 2; }, dmg: M.dmg, type: 'arcane', stay: 0.5, look: 'dark', spares: inSun, land: () => emit('sfx', 'burrowRise') });
}
const inSun = (f) => nearLine(beamNow().pts, f);
function strike(F, dt) {
  const { m } = F, M = F.D.move;
  runTimers(F, dt);
  if (!m.shade || m.still > 0 || !due(F, dt, m.stage >= STAIR.king.calls)) return;
  const f = nearest(HERE, m.x, m.y); if (f) m.face = f.x < m.x;
  hold(F, M.warn + (M.falls - 1) * M.again); emit('monster:windup', { x: m.x, y: m.y, map: F.map, kind: F.kind });
  volley(F, M.falls, M.again, () => close(F));
}
const calm = (F) => { F.timers.length = 0; liftAll(F, (k) => !k.down); };   // what he was about to do comes to nothing
function reign(dt) {
  const m = here.king, K = STAIR.king, F = here.fight;
  if (!m || here.solved) return;
  if (!slimes.includes(m)) {
    here.king = null; here.dark = null; liftAll(F); F.timers.length = 0; for (const o of creaturesOn(HERE)) if (o.called) slimes.splice(slimes.indexOf(o), 1);
    const first = !S_().king; S_().king = true; emit('boss:fell', { kind: K.kind, map: HERE }); card(K.last, true);
    solve('He lies down in the light, and for the first time in a very long while, sleeps.');
    if (first) giveFind(K.blade, 'Laid across the bed, still warm, you found');
    changed(); return;
  }
  if (!here.unseen) strike(F, dt);
  const pts = beamNow().pts;
  if (m.shade) {
    const was = m.cloak > 0;
    if ((m.cloak -= dt) <= 0 && was) changed();
    if (m.cloak <= 0 && nearLine(pts, m)) { m.shade = false; m.open = K.open; m.still = 0; calm(F); emit('sfx', 'crit'); changed(); if (!here.told) { here.told = true; tellAll(HERE, 'The sun finds him, and the dark comes off him like a coat. NOW.'); } }
  } else if ((m.open -= dt) <= 0) {   // he puts out the light: a mirror on the beam's way is turned
    m.shade = true; m.cloak = K.cloak; m.still = 0.8; F.next = BACK;
    const mirrors = here.hall.mirrors, on_ = mirrors.flatMap(([x, y], i) => (pts.some(([a, b]) => a === x && b === y) ? [i] : [])), first = mirrors.findIndex(([x, y]) => x === pts[1][0] && y === pts[1][1]);
    if (on_.length) {   // 321: and his dark goes over the first of them, the one beside the sun
      const past = on_.filter((i) => i !== first), i = past[Math.floor(Math.random() * past.length)] ?? first;
      here.turns[i] = here.turns[i] ? 0 : 1; here.dark = first; draw(); emit('sfx', 'chime'); tellAll(HERE, 'He strikes a mirror round and throws his dark over the one by the sun.');
    }
    changed();
  }
  if (m.calls > 0 && m.hp <= m.maxHp * (m.calls / K.calls)) {
    m.calls--; m.stage++; F.D = grown(K, m.stage); m.still = 0.8;   // it stands and lifts its hands
    const up = raise(HERE, [[5, 5], [18, 11], [5, 11]].map(([x, y]) => ['wraith', x, y]), hallPlan(9).tough);
    for (const o of up) o.called = true;
    tellAll(HERE, '"UP," he says, and the floor obeys.'); changed();
  }
  if (!m.shade) { m.still = Math.max(m.still || 0, m.open); m.kx = m.ky = 0; }   // 294: on his knees he neither follows nor hurts, nor is he thrown out of the light
}
addPlaceClock([HERE, 'sunvault', 'desert'], (dt, id) => {
  if (!G.S.sunstair) return;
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
addPrompt(USE.landmark, ({ tx, ty, tile, mapId }) => (mapId === HERE && darkAt(tx, ty) ? 'Clear the mirror' : mapId !== HERE && !(mapId === 'sunvault' && tile === TILE.sunStair) ? null
  : { [TILE.sunMirror]: 'Turn the mirror', [TILE.sunMirrorTurned]: 'Turn the mirror', [TILE.sunStair]: 'Go down', [TILE.duneChest]: 'Open the chest' }[tile] || null));

// ---- drawing ----
const held = () => here.hall?.mirrors[here.dark] || null;
const darkAt = (x, y) => { const p = held(); return !!p && p[0] === x && p[1] === y; };
addEntities(() => { const p = mapNow() === HERE && held(); return p ? [{ y: p[1] * T + 16.5, draw: (c) => drawHeld(c, p[0] * T + 8, p[1] * T + 15, motion.shake ? here.t : 0) }] : []; });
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
