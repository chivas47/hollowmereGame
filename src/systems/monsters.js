// Monsters in the mine (and slimes on the wild farm after dark, systems/farmPerks.js), and the weapon in slot 5.
// v36: monster kinds by floor (data/monsters.js MONSTERS): slimes hop, mites crawl, bats and serpents fly over walls,
// bone walkers walk. The weapon is the one chosen in the bag (systems/gear.js); rings change hits, drops and healing.
import { G, mapNow, me } from '../core/game.js';
import { T, DIRS } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addUpdater, addWorldUpdater, addInteraction, addEntities, addLayer } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { iceAt } from './ice.js';
import { ICE } from '../data/hollow.js';
import { slide, surfaceUnder } from './traction.js';   // v375: creatures on ice move by momentum too
import { MAPS, SOLID, sizeOf } from '../data/maps.js';
import { SLIME } from '../data/minerals.js';
import { RARE_DROP, DROP_POOL, SPECIALS, MOURN, NOON } from '../data/weapons.js';
import { UNDEAD, MONSTERS, MONSTER_COUNT, CHARGE, MIMIC, BURROW, SHOOT, SPLIT, PHASE, ARMOR, BUSY, ELITE, statsAt, statAt, kindsFor, hasTag, pickKind, noticeOf, knockbackOf, theCreature, HP_SCALE } from '../data/monsters.js';
import { heard, MONSTER_SOUNDS } from '../data/audio.js';
import { CAVERN } from '../data/cavern.js';
import { VENT } from '../data/forge.js';
import { PEAK } from '../data/nuts.js';
import { rollLoot } from '../data/loot.js';
import { drawSlime, drawMonster, drawDazed, drawMound, paintMound, moundRow, drawShot } from '../render/sprites.js';
import { drawGuardian, guardianPose, guardianReady, hasArt, headOf, stageOf } from '../render/guardianArt.js';   // 266
import { MONSTERS as SHEET, GUARDIANS, weaponArt } from '../data/sprites.js';
import { moveBox, nearestOpen, blocked as solidUnder, occupied, mover, boxOf, CREATURE_BOX as BOX, farmersOn } from './world.js';   // v73: swept and sliding like the player
import { hurtPlayer, hurtPartner } from './health.js';
import { has } from './professions.js';
import { apply as applyStatus, has as hasStatus, flag as statusFlag, resolveHit, addLifeCheck, addDamageSink, addResource, value as statusValue, dealDamage } from './status/index.js';
import { wayTo } from './chase.js';   // 268
import { bodyAt, touches, giveWay, touchGap } from './bodies.js';   // 282, 283
import { bladeLine } from '../render/animation.js';
import { blowType } from './afflictions.js';
import { attackMult } from './buffs.js';
import { weapon, heldWeapon, weaponKind, wearing, giveFind, forgeBonus, weaponEnchant, tierMult, tierOf, critChance, critPower, elementalHit } from './gear.js';
import { HAND_ANCHORS } from '../data/holding.js';
import { asFarmer } from './partner.js';
import { COMBO, CHOP, STAB, SLAM, DASH, SLAM_RADIUS, HIT_STOP, HIT_STOPS, STRUCK, IMPACT } from '../data/animation.js';
import { slotKind } from '../data/hotbar.js';
import { playAnim, onMap, shake, holdSwing, ring, burst, slash, quake, whirl } from './animation.js';
import { motion } from '../core/motion.js';
import { creatureDamage, creatureHit } from './difficulty.js';   // the difficulty setting
import { gaitOf, walk, pose, rest, push } from './gait.js';   // 242: how each kind walks (data/gaits.js)
import { r } from '../render/pixel.js';   // v260: the elite's ring
import { drawBandRockAt } from '../render/caveDecor.js';   // a cave mimic asleep looks like its band's rocks
import { casterOf } from './castshadows.js';   // roadmap 179
import { LAIRS } from '../data/lairs.js';   // 419: how long a guardian's mound shakes
import { creatureCaster } from '../data/casters.js';
import { addItem } from './quality.js';
import { TILE } from '../data/tiles.js';
import { counted } from '../data/items.js';   // 420

const HOP = 1.2, HOP_ACTIVE = 0.5, TOUCH = 11;
// Every creature there is (named before v36, when there were only slimes). 449: each knows its own map (m.map), so two
// farmers on two maps each keep theirs; a map's go once nobody is on it. Ask for one map's with creaturesOn.
export const slimes = [];
export const creaturesOn = (map = mapNow()) => slimes.filter((m) => m.map === map);
const keepOnly = (test) => { for (let i = slimes.length - 1; i >= 0; i--) if (!test(slimes[i])) slimes.splice(i, 1); };
export const clearCreatures = (map, test = () => true) => keepOnly((m) => m.map !== map || !test(m));
// v140: the farmers on a map.
// What a creature does, told to the rest of the game: where, which kind, on which map.
const tell = (ev, m) => emit(ev, { x: m.x, y: m.y, kind: m.kind || 'slime', map: m.map });
// Effects where a creature is: they show to whoever is on its map.
const puff = (map, ...burstOf) => onMap(map, () => burst(...burstOf));


function make(map, kind, floor, px, py, R) {
  const d = MONSTERS[kind];
  const m = { map, kind, x: px, y: py, tx: px, ty: py, kx: 0, ky: 0, hurt: 0, hop: R() * HOP, floor,
    ...statsAt(kind, floor), color: d.color || SLIME.colors[floor > 10 ? 2 : floor > 5 ? 1 : 0] };
  if (d.move === 'mimic') m.hidden = true;                          // v253: a rock until woken
  if (d.move === 'burrow' || d.burrow) { m.bs = 'under'; m.bt = BURROW.under; }  // v253: under the floor (v266: the burrow beetle too)
  if (d.move === 'shoot') m.st = SHOOT.every * (0.5 + R() * 0.5);    // v255: staggered first shots
  if (d.move === 'phase') { m.ph = 'solid'; m.pt = PHASE.solid * (0.3 + R() * 0.7); }   // v257
  return m;
}

let busyFloor = false;   // v259: this floor's ladder waits for the last creature
on('mine:floor', ({ floor: n, rng: R, zone, eff: floor, busy, special, guardian, type, kinds: only }) => {
  clearCreatures('mine'); busyFloor = !!busy;
  if (type === 'ambush') return;   // v376: an ambush floor is quiet, until the cursed chest is opened (systems/floors.js)
  if (special) { if (guardian) spawnBoss('mine', guardian.kind, guardian.at.x, guardian.at.y); return; }   // v367: a camp is safe; a lair holds its guardian alone
  // v38: in the Sunken Cavern only its own monsters and those marked cavern, at the cavern's strength.
  const cav = zone === 'cavern', peak = zone === 'peak', vent = zone === 'vent' || peak, g = MAPS.mine.grid, D = MONSTERS;   // v67: the peak's count follows the vent's rule (v390: its own kinds, data/monsters.js zone peak)
  const kinds = kindsFor(zone, floor).filter((k) => !only || only.includes(k));   // v345: by each kind's zones (data/monsters.js); v382: a band's own kinds
  let count = peak ? (n >= PEAK.floors ? 0 : PEAK.monsters(n)) : vent ? (n >= VENT.floors ? 0 : VENT.monsters(n)) : cav ? CAVERN.monsters(n) : MONSTER_COUNT(floor);   // v39: the forge room is safe
  const depth = n, theme = busy ? pickKind(kinds, zone, R, depth) : null;   // v353: depth, the zone's floor, for weights in bands   // v259: a busy floor is all one kind, more of them
  if (busy) count = Math.min(BUSY.max, Math.round(count * BUSY.mult));
  for (let guard = 0; creaturesOn('mine').length < count && guard < 500; guard++) {
    const x = 1 + Math.floor(R() * (g[0].length - 2)), y = 1 + Math.floor(R() * (g.length - 2));   // v157: the floor's own size
    if (g[y][x] !== TILE.caveFloor || (x < 7 && y < 6)) continue;
    const kind = theme || pickKind(kinds, zone, R, depth), pack = D[kind].pack;
    const n = Math.min(pack ? pack[0] + Math.floor(R() * (pack[1] - pack[0] + 1)) : 1, busy ? count - creaturesOn('mine').length : Infinity);   // v253: a swarm is a pack in one slot; v259: a busy floor stops at its count
    for (let i = 0; i < n; i++) { const at = packSpot('mine', x * T + 8, y * T + 12, i); slimes.push(challenge({ ...make('mine', kind, floor, at.x, at.y, R), zone })); }   // 282: a quarter of them came up over a wall's edge
  }
});
on('map:changed', (id) => keepOnly((m) => m.map === id || occupied(m.map)));   // v138: kept while either farmer is there
for (const ev of ['game:loaded', 'partner:left']) on(ev, () => keepOnly((m) => occupied(m.map)));   // 449, 452: none left over from the farm before, or where only farmer two was

// n first-floor slimes on open grass of a map, away from the player.
// v261: kind: what comes out (the night creatures); keep: add to the creatures already on this map.
// 214: where creature i of a pack stands about (x, y), in px: beside the first, but never over a tile's edge into water
// or rock. Whoever overlaps a solid tile may walk through it (world.js moveBox), so a pack by a pond waded in.
export function packSpot(map, x, y, i) {
  const px = x + (i % 3 - 1) * 6, py = y + (Math.floor(i / 3) - 0.5) * 6;
  return nearestOpen(px, py, BOX, map) || { x, y };
}
export function spawnSlimes(map, n, kind = 'slime', keep = false) {
  if (!keep) clearCreatures(map);
  const g = MAPS[map].grid, color = kind === 'slime' ? SLIME.colors[0] : MONSTERS[kind].color, { w: MW, h: MH } = sizeOf(map), goal = creaturesOn(map).length + n;   // v157: the map's own size
  for (let guard = 0; creaturesOn(map).length < goal && guard < 500; guard++) {
    const x = 1 + Math.floor(Math.random() * (MW - 2)), y = 5 + Math.floor(Math.random() * (MH - 6));
    if (g[y][x] !== (MAPS[map].base === 'cave' ? TILE.caveFloor : TILE.grass) || Math.hypot(x * T - me().x, y * T - me().y) < 5 * T) continue;
    const px = x * T + 8, py = y * T + 12, pack = MONSTERS[kind]?.pack;
    const k = pack ? Math.min(pack[0] + Math.floor(Math.random() * (pack[1] - pack[0] + 1)), goal - creaturesOn(map).length) : 1;   // v303: a swarm comes as a pack
    for (let i = 0; i < k; i++) { const at = packSpot(map, px, py, i); slimes.push({ ...make(map, kind, 1, at.x, at.y, Math.random), color }); }
  }
}
on('day:start', () => { slimes.length = 0; });
// 97c: creatures at set tiles of a map (the catacombs' rooms and waves, an ambush round a chest), added to those
// already there. list: [{ kind, x, y }] in tiles. Returns the new creatures, so the caller can toughen or watch them.
// v347: a boss (a MONSTERS entry with `boss`) at tile (x, y) of a map: its own stats, drawn big, with its health bar
// and calls (bossTurn below). Returns it.
export function spawnBoss(map, kind, x, y) {
  const b = MONSTERS[kind].boss, [m] = spawnAt(map, [{ kind, x, y }]);
  Object.assign(m, { maxHp: m.hp, scale: b.scale, boss: true, marks: [...b.marks] });
  emit('boss:rise', { m, map });   // 263: its own fight starts (systems/lairs.js)
  return m;
}
// v347: how creatures rise on a map when a boss calls them: a place can set its own (where they may stand, how tough
// its dead are; systems/catacombs.js); elsewhere they rise round the boss (260: on open floor). fn(map, [[kind, x, y]]) returns them.
const risers = {};
export const riseOn = (map, fn) => { risers[map] = fn; };
export const rise = (map, list, from) => (risers[map] || ((mp, l) => spawnAt(mp, standing(mp, l, from))))(map, list);
// 260: where they rise: the open tile nearest each spot asked for that you can walk to from the boss (from, its tile),
// so none comes up in a wall, a pool or lava, or in a pocket cut off from the fight; each its own tile, a step from the
// farmer when there is room.
const RISE_REACH = 8;
function standing(map, list, [bx, by]) {
  const g = MAPS[map].grid, open = (x, y) => { const t = g[y]?.[x]; return t !== undefined && !SOLID.has(t); };
  let start = null;   // a boss that flies may hang over lava: from the open tile nearest it
  for (let r = 0; r <= RISE_REACH && !start; r++) for (let y = by - r; y <= by + r && !start; y++) for (let x = bx - r; x <= bx + r && !start; x++) if (Math.max(Math.abs(x - bx), Math.abs(y - by)) === r && open(x, y)) start = [x, y];
  if (!start) return list.map(([kind, x, y]) => ({ kind, x, y }));
  const spots = [start], seen = new Set([start.join()]), taken = new Set(), S = me(), px = Math.floor(S.x / T), py = Math.floor((S.y - 2) / T);
  for (const [x, y] of spots) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!seen.has(`${a},${b}`) && open(a, b) && Math.max(Math.abs(a - bx), Math.abs(b - by)) <= RISE_REACH) { seen.add(`${a},${b}`); spots.push([a, b]); }
  return list.map(([kind, x, y]) => {
    const far = ([a, b]) => Math.hypot(a - x, b - y) + (taken.has(`${a},${b}`) ? 100 : 0) + (Math.max(Math.abs(a - px), Math.abs(b - py)) < 2 ? 50 : 0);
    const at = spots.reduce((p, q) => (far(q) < far(p) ? q : p));
    taken.add(at.join());
    return { kind, x: at[0], y: at[1] };
  });
}
// A boss's turn: past each health mark it calls up its creatures round it; below its rage it moves faster.
function bossTurn(m) {
  const b = MONSTERS[m.kind].boss;
  if (m.marks.length && m.hp / m.maxHp <= m.marks[0]) {
    m.marks.shift();
    const [kind, n] = b.calls, bx = Math.floor(m.x / T), by = Math.floor(m.y / T);
    rise(m.map, Array.from({ length: n }, (_, i) => [kind, bx + (i % 2 ? 2 : -2), by + 1]), [bx, by]);
    const stage = b.marks.length - m.marks.length + 1, line = b.callLines?.[stage - 2];   // 264: each stage has its own words
    if (line) for (const f of farmersOn(m.map)) asFarmer(f === G.P2 ? 'p2' : 'you', () => notify(line));
    emit('boss:call', { kind: m.kind, x: m.x, y: m.y, m, stage });
  }
  if (m.hp / m.maxHp <= b.rage) m.speed = b.rageSpeed;
}
addWorldUpdater(() => { for (const m of slimes) if (m.boss && m.hp > 0) bossTurn(m); });
// 137i: the statuses a kind is born with (data/monsters.js statuses), once per creature, split pieces too.
const born = new WeakSet();
export function innate(m) { if (born.has(m)) return; born.add(m); for (const id of MONSTERS[m.kind]?.statuses || []) applyStatus(m, id, { source: 'innate' }); }
addWorldUpdater(() => { for (const m of slimes) if (m.hp > 0) innate(m); });

export function spawnAt(map, list) {
  const made = [];
  for (const { kind, x, y, floor = 1 } of list) {   // 276: floor: the strength of a kind whose stats grow with depth
    const pack = MONSTERS[kind]?.pack, k = pack ? pack[0] + Math.floor(Math.random() * (pack[1] - pack[0] + 1)) : 1;
    for (let i = 0; i < k; i++) {
      const at = packSpot(map, x * T + 8, y * T + 12, i), m = make(map, kind, floor, at.x, at.y, Math.random);   // 283: make() colours it; a slime has no colour of its own in MONSTERS, and came up invisible here
      slimes.push(m); made.push(m);
    }
  }
  return made;
}

// v364: how much of a creature's way must be sideways before it turns (no flicker on straight up or down).
export const FACE_TURN = 0.2;

// 282: whether something solid holds it: not what flies or fades, is under the floor, or is in the air (a lair's leap).
const grounded = (m) => !flies(m) && !m.lift && (!m.bs || m.bs === 'up');
// 282: the one rule that keeps creatures out of walls, whatever put them there (a chest that landed on it, a system that
// moved it, a map that changed under it): it stands clear of what it overlaps before it does anything else.
function stepClear(m) {
  if (!grounded(m) || !solidUnder(m.x, m.y, boxOf(m), m.map)) return;
  const at = nearestOpen(m.x, m.y, boxOf(m), m.map);
  if (at) { m.x = m.tx = at.x; m.y = m.ty = at.y; }
}
// Pushes a creature by (dx, dy) px from outside its own walk (the wind), stopping as its own steps do.
export const shove = (m, dx, dy) => { if (flies(m)) { m.x += dx; m.y += dy; inBounds(m); } else moveBox(m, dx, dy, boxOf(m), m.map); };
function inBounds(m) { const s = sizeOf(m.map); m.x = Math.max(8, Math.min(s.w * T - 8, m.x)); m.y = Math.max(8, Math.min(s.h * T - 4, m.y)); }
const flies = (m) => { const D = MONSTERS[m.kind || 'slime']; return D.move === 'fly' || D.move === 'phase' || !!D.fly; };
let stepDt = 0;   // v375: this frame's seconds, for creatures' momentum on ice (set by the movement updater)
function step(m, vx, vy, dist) {
  // v257: phasers and the storm wing pass over walls, as flyers do.
  const fly = flies(m), s = sizeOf(m.map), inside = (x, y) => x > 8 && y > 8 && x < s.w * T - 8 && y < s.h * T - 4;   // v157: the map's own edges
  const surf = !fly && surfaceUnder(m, m.map);   // v375: on ice it glides by momentum, as you do (systems/traction.js)
  if (surf && stepDt > 0) {
    const hit = slide(m, vx, vy, dist / stepDt, stepDt, surf, boxOf(m), m.map);
    if (hit.x) m.tx = m.x; if (hit.y) m.ty = m.y;
    return;
  }
  if (!fly) { const hit = moveBox(m, vx * dist, vy * dist, boxOf(m), m.map); if (hit.x) m.tx = m.x; if (hit.y) m.ty = m.y; return; }
  const nx = m.x + vx * dist; if (inside(nx, m.y)) m.x = nx; else m.tx = m.x;
  const ny = m.y + vy * dist; if (inside(m.x, ny)) m.y = ny; else m.ty = m.y;
}

// v228 (roadmap 80b): a charger's turn (data/weapons.js CHARGE). m.cs is its state: undefined while it walks after
// you, then windup (standing still, the tell), charge (a straight rush along m.cdx, m.cdy), and recover (winded) or
// dazed (it hit a wall or your block), each for m.ct seconds. m.cn counts the rushes left; m.rest the walk between.
// Returns true when it has moved itself this frame.
export function chargeTurn(m, d, dx, dy, dt) {
  const k = MONSTERS[m.kind];
  if (!m.cs) {
    m.rest = Math.max(0, (m.rest || 0) - dt);
    if (d < k.range && m.rest <= 0) { windup(m, k.windup); m.cn = k.times; }
    return false;   // walks after you as a walker does (v364: and faces the way it walks, in the loop)
  }
  m.ct -= dt;
  if (m.cs === 'windup') {
    if (d > 1) { m.cdx = dx / d; m.cdy = dy / d; m.face = dx < 0; }   // it aims where you are until it goes
    if (Math.random() < dt * 8) puff(m.map, m.x - (m.cdx || 0) * 6, m.y - 1, IMPACT.stone, 1, { speed: 14, up: 10, size: 1, life: 0.3, shrink: true });   // v264: pawing the ground
    if (m.ct <= 0) { m.cs = 'charge'; m.ct = k.time; tell('monster:charge', m); }
    return true;
  }
  if (m.cs === 'charge') {
    if (d > 1) steer(m, dx / d, dy / d, CHARGE.turn * dt);   // v266: it bends toward you as it rushes
    if (Math.random() < dt * 30) puff(m.map, m.x - m.cdx * 5, m.y - 1, IMPACT.stone, 1, { speed: 8, up: 6, size: 2, life: 0.35, gravity: 0, shrink: true });   // v264: a dust trail
    const hit = moveBox(m, m.cdx * k.rush * dt, m.cdy * k.rush * dt, boxOf(m), m.map);
    if (hit.x || hit.y) { daze(m, k.stun); tell('monster:bump', m); return true; }
    if (m.ct <= 0 && !m.skid && iceAt(m.map, m.x, m.y)) { m.skid = true; m.ct = ICE.skid; }   // v369: on ice the rush skids on
    if (m.ct <= 0) {
      if (--m.cn > 0) windup(m, k.windup * 0.6);   // the next rush comes quicker
      else { m.cs = 'recover'; m.ct = k.recover; }
    }
    return true;
  }
  if (m.ct <= 0) {   // recover or dazed: back to walking (v266: a burrowing charger digs back down)
    m.cs = undefined; m.rest = CHARGE.rest;
    if (k.burrow) digDown(m);
  }
  return true;
}
// v266: turns a rush's heading (m.cdx, m.cdy) toward (ux, uy), by at most `most` radians.
function steer(m, ux, uy, most) {
  const a = Math.atan2(m.cdy, m.cdx), want = Math.atan2(uy, ux);
  let turn = want - a;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const b = a + Math.max(-most, Math.min(most, turn));
  m.cdx = Math.cos(b); m.cdy = Math.sin(b);
  if (Math.abs(m.cdx) > 0.2) m.face = m.cdx < 0;
}
// v266 (88a): the burrow beetle between rushes: a mound sliding after you (as a burrower's) that rises when close,
// then it winds up at once. Returns true while it is under or rising (nothing touches it).
function beetleTurn(m, d, vx, vy, dt) {
  if (m.bs !== 'under' && m.bs !== 'rise' && m.bs !== 'sink') return false;
  m.bt -= dt;
  if (m.bs === 'sink') { if (m.bt <= 0) { m.bs = 'under'; m.bt = BURROW.rest + BURROW.under; } return true; }
  if (m.bs === 'under') {
    if (d < noticeOf(m.kind)) underStep(m, vx, vy, m.speed * 2 * dt);
    if (d < noticeOf(m.kind) && (d < BURROW.rise || m.bt <= 0) && !solidUnder(m.x, m.y, boxOf(m), m.map)) { m.bs = 'rise'; m.bt = BURROW.tell; tell('monster:rise', m); }   // v346: the shake is heard
    return true;
  }
  if (m.bt > 0) return true;
  const k = MONSTERS[m.kind];
  m.bs = 'up'; windup(m, k.windup); m.cn = k.times;
  tell('monster:surface', m);
  return false;
}
const daze = (m, t) => { m.cs = 'dazed'; m.ct = t; m.cn = 0; };
// v346: a charger starts its wind-up (the tell), and you hear it.
function windup(m, t) { m.cs = 'windup'; m.ct = t; m.skid = false; tell('monster:windup', m); }

// v253 (roadmap 85d1): a burrower's turn (data/weapons.js BURROW). m.bs: under (a mound sliding after you, below the
// rocks), rise (the mound shakes: the tell), up (out and fighting), for m.bt seconds each. Returns true while it
// cannot be touched either way (under or rising).
function burrowTurn(m, d, vx, vy, dt) {
  m.bt -= dt;
  if (m.bs === 'sink') { if (m.bt <= 0) { m.bs = 'under'; m.bt = BURROW.rest + BURROW.under; } return true; }
  if (m.bs === 'under') {
    if (d < noticeOf(m.kind)) underStep(m, vx, vy, m.speed * dt);
    if (d < noticeOf(m.kind) && (d < BURROW.rise || m.bt <= 0) && !solidUnder(m.x, m.y, boxOf(m), m.map)) { m.bs = 'rise'; m.bt = BURROW.tell; tell('monster:rise', m); }   // v346: the shake is heard
    return true;
  }
  if (m.bs === 'rise') { if (m.bt <= 0) { m.bs = 'up'; m.bt = BURROW.up; tell('monster:surface', m); } return true; }
  if (m.bt <= 0) digDown(m);
  return false;
}
// v267 (88b): a burrower digs down where you can see it: it sinks into a growing mound for BURROW.sink s (out of
// reach), with the dig sound, instead of vanishing in a burst that looked like a defeat.
function digDown(m) {
  m.bs = 'sink'; m.bt = BURROW.sink;
  tell('monster:dig', m);
}
// Under the floor it slides beneath rocks, kept inside the map's walls; it comes up only where the floor is open (268).
function underStep(m, vx, vy, dist) {
  const s = sizeOf(m.map), nx = m.x + vx * dist, ny = m.y + vy * dist;
  if (nx > T + 8 && nx < (s.w - 1) * T - 8) m.x = nx;
  if (ny > T + 8 && ny < (s.h - 1) * T - 4) m.y = ny;
}
// v255 (roadmap 85e1): a shooter's turn (data/weapons.js SHOOT). Within reach it keeps its distance, backing off
// when you come close; m.st counts down to the next shot, m.aim marks the glow before it (the tell). Returns the way
// to move, or null to wander as usual.
export const shots = [];   // globs in flight: {x, y, vx, vy, t, dmg, color, back}
function shootTurn(m, d, dx, dy, dt, f) {
  if (d >= noticeOf(m.kind)) return null;
  m.face = dx < 0;
  m.st -= dt;
  if (m.aim) {
    if (Math.random() < dt * 10) onMap(m.map, () => ring(m.x, m.y - 8, MONSTERS[m.kind].glow || '#e9862a', 7, 0.18));   // v264: the glow gathers at its mouth
    if (m.st <= 0) {
      const ox = f.x - m.x, oy = f.y - 6 - (m.y - 8), od = Math.hypot(ox, oy) || 1;
      shots.push({ map: m.map, x: m.x, y: m.y - 8, vx: (ox / od) * SHOOT.speed, vy: (oy / od) * SHOOT.speed, t: SHOOT.life, dmg: m.dmg, color: MONSTERS[m.kind].glow || '#e9862a', back: false, owner: m });   // v397: who shot it
      m.aim = false; m.st = SHOOT.every;
      tell('monster:spit', m);
    }
    return [0, 0];
  }
  if (m.st <= 0) { m.aim = true; m.st = SHOOT.tell; tell('monster:aim', m); return [0, 0]; }   // v346: the glow is heard
  if (d < SHOOT.near) return [-dx / d, -dy / d];
  if (d > SHOOT.far) return [dx / d, dy / d];
  return [0, 0];
}
// Globs fly straight, stop at walls and rocks, hurt the farmer they reach, or go back the way they came off a block.
addWorldUpdater((dt) => {
  if (!shots.length) return;
  for (const s of [...shots]) {
    const g = MAPS[s.map]?.grid, farmers = farmersOn(s.map);
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
    if (Math.random() < dt * 40) puff(s.map, s.x, s.y, [s.color], 1, { speed: 4, up: 0, size: 1, life: 0.2, gravity: 0, z: 0, shrink: true });   // v264: a trail
    const tile = g?.[Math.floor(s.y / T)]?.[Math.floor(s.x / T)];
    if (s.t <= 0 || !tile || SOLID.has(tile)) { splash(s); shots.splice(shots.indexOf(s), 1); continue; }
    if (s.back) {
      const m = creaturesOn(s.map).find((o) => Math.hypot(o.x - s.x, o.y - 6 - s.y) < SHOOT.hit + 2 && !untouchable(o));
      if (m) { splash(s); shots.splice(shots.indexOf(s), 1); hitMonster(m, s.dmg * SHOOT.back * HP_SCALE, Math.sign(s.vx) * 60, Math.sign(s.vy) * 60); }   // v404: a creature's blow turned on a creature, on their health scale
      continue;
    }
    const f = farmers.find((o) => Math.hypot(o.x - s.x, o.y - 6 - s.y) < SHOOT.hit);
    if (!f) continue;
    if ((f === G.S ? G.block : f.block) > 0) {   // the sword's block sends it back
      s.vx = -s.vx; s.vy = -s.vy; s.back = true; s.t = SHOOT.life;
      emit('player:blocked', { x: s.x, y: s.y, who: f === G.S ? 'you' : 'p2' });
    } else { splash(s); shots.splice(shots.indexOf(s), 1); (f === G.P2 ? hurtPartner : hurtPlayer)(creatureDamage(s.dmg), s.x, s.y, { source: s.owner || null, type: blowType(s.owner?.kind) }); }
  }
});
// 449: a glob flies on while anyone is on its map.
const dropShots = (gone) => { for (let i = shots.length - 1; i >= 0; i--) if (gone(shots[i])) shots.splice(i, 1); };
on('mine:floor', () => dropShots((s) => s.map === 'mine')); on('map:changed', () => dropShots((s) => !occupied(s.map))); on('day:start', () => dropShots(() => true));
// v264 (87d): a glob bursts where it lands.
function splash(s) { puff(s.map, s.x, s.y + 4, [s.color, '#ffffff'], 7, { speed: 35, up: 25, size: 1, life: 0.35, shrink: true }); }

// v260 (roadmap 85i): while the challenge brazier burns, every dungeon monster is tougher and one in ELITE.chance is
// an elite. Uses Math.random (not the floor's rng) so the same floor is not always the same.
// v376 (roadmap 121a): one creature of a kind at tile (tx, ty) on the mine, at a floor's strength (an ambush's waves).
export function spawnFloor(kind, tx, ty, floor, zone = 'hollow') {
  const m = challenge({ ...make('mine', kind, floor, tx * T + 8, ty * T + 12, Math.random), zone });
  delete m.hidden; if (m.bs) { m.bs = 'up'; m.bt = BURROW.up; }   // an ambush comes at you: no mimics asleep, nothing under the floor
  slimes.push(m);
  return m;
}
export function challenge(m) {
  if (!G.S.brazier) return m;
  m.hp *= ELITE.tougher; m.dmg *= ELITE.tougher;
  if (Math.random() < ELITE.chance) { m.elite = true; m.hp *= ELITE.hp; m.dmg *= ELITE.dmg; }
  return m;
}

// v256 (roadmap 85e2): a big splitter falls into SPLIT.n small ones, spread a little apart and pushed outward.
function splitUp(m) {
  const hp = Math.max(1, Math.ceil(statAt(m.kind, 'hp', m.floor || 1) * SPLIT.hp));
  for (let i = 0; i < SPLIT.n; i++) {
    const a = (i / SPLIT.n) * Math.PI * 2 + Math.random(), ux = Math.cos(a), uy = Math.sin(a);
    const at = nearestOpen(m.x + ux * SPLIT.spread, m.y + uy * SPLIT.spread, boxOf(m), m.map) || m;   // 268: never into a wall, which it could then walk through
    slimes.push({ ...m, x: at.x, y: at.y, tx: m.x, ty: m.y, hp, small: true, key: false, keeper: false, hurt: 0.25, kx: ux * 80, ky: uy * 80, hop: Math.random() * HOP, frozen: 0 });
  }
  tell('monster:split', m);
}

// v253: whether a monster is out of reach for now: a mimic still asleep is not, a burrower under the floor is.
export const untouchable = (m) => m.bs === 'under' || m.bs === 'rise' || m.bs === 'sink' || m.ph === 'faint';   // v267: sinking too   // v257: a phaser faded
// v253: brings a burrower up at once (the balance bot, which does not wait out the clock, and tests).
export function surface(m) { if (m.bs) { m.bs = 'up'; m.bt = BURROW.up; } if (m.ph) { m.ph = 'solid'; m.pt = PHASE.solid; } }   // v257: a phaser made solid

// v140: monsters chase the nearer farmer on their map. v143: and hurt either of you.
addWorldUpdater((dt) => {
  stepDt = dt;
  for (const m of [...slimes]) {
    const farmers = farmersOn(m.map);
    if (!farmers.length || !slimes.includes(m)) continue;   // nobody there to see it; or its floor went as a farmer fainted or fell
    if (m.hurt > 0) m.hurt -= dt;
    if (m.frozen > 0) { m.frozen -= dt; continue; }   // v125: hit-stop
    if (statusFlag(m, 'immobile')) continue;   // v396: frozen by the frost rod, stunned by a slam (systems/status)
    m.hop += dt;
    if (m.still > 0) { m.still -= dt; continue; }   // 263: a boss at its own attack; its fight moves it (systems/lairs.js)
    stepClear(m);   // 282
    const active = m.hop % HOP < HOP_ACTIVE;
    const f = farmers.reduce((a, b) => (Math.hypot(b.x - m.x, b.y - m.y) < Math.hypot(a.x - m.x, a.y - m.y) ? b : a));
    const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy);
    let vx = 0, vy = 0;
    if (d < noticeOf(m.kind)) { if (d > 1) { vx = dx / d; vy = dy / d; if ((m.boss || m.hunts) && !m.cs && !flies(m)) [vx, vy] = wayTo(m.map, m, f); } }   // 268: a guardian comes round what stands between
    else {
      const wx = m.tx - m.x, wy = m.ty - m.y, wd = Math.hypot(wx, wy);
      if (m.wait > 0) m.wait -= dt;   // 242: it stands a while where it got to
      else if (wd < 2) { m.wait = rest(m); m.tx = m.x + (Math.random() - 0.5) * 64; m.ty = m.y + (Math.random() - 0.5) * 64; }
      else { vx = wx / wd; vy = wy / wd; }
    }
    const move = MONSTERS[m.kind || 'slime'].move;
    if (m.hidden) {   // v253: a mimic sleeps among the rocks until you come close
      if (d < MIMIC.wake) wake(m);
      continue;
    }
    if (move === 'burrow' && burrowTurn(m, d, vx, vy, dt)) continue;   // v253: under the floor, nothing touches
    if (MONSTERS[m.kind || 'slime'].burrow && beetleTurn(m, d, vx, vy, dt)) continue;   // v266: the burrow beetle
    if (move === 'phase') { m.pt -= dt; if (m.pt <= 0) { m.ph = m.ph === 'faint' ? 'solid' : 'faint'; m.pt = PHASE[m.ph]; if (d < noticeOf(m.kind)) tell('monster:phase', m); } }   // v257 (v346: heard when near)
    if (d < noticeOf(m.kind) && !m.alerted && !untouchable(m)) { m.alerted = true; cry(`${MONSTERS[m.kind].voice}Alert`, m.x, m.y, m.map); }   // v346: it notices you
    // v364: every creature faces the way it means to go (the art faces right; m.face flips it). Rushing chargers and
    // spitters in range set their own (toward you); knockback does not turn them.
    if (!m.cs && !(move === 'shoot' && d < noticeOf(m.kind)) && Math.abs(vx) > FACE_TURN) m.face = vx < 0;
    if (move === 'burrow') { /* up: it stands its ground */ }
    else if (move === 'charge' && chargeTurn(m, d, dx, dy, dt)) { /* v228: the charger moved itself */ }
    else if (move === 'hop' || move === 'split') { if (active) step(m, vx, vy, m.speed * 1.6 * dt); }   // v256: splitters hop
    else if (move === 'shoot') { const v = shootTurn(m, d, dx, dy, dt, f); if (v) step(m, v[0], v[1], m.speed * dt); else step(m, vx, vy, m.speed * dt); }   // v255
    else if (move === 'swarm') step(m, vx + Math.sin(m.hop * 7) * 0.8, vy + Math.cos(m.hop * 6) * 0.8, m.speed * dt);   // v253: weaving
    else if (move === 'fly' && !gaitOf(m)) step(m, vx + Math.sin(m.hop * 5) * 0.6, vy + Math.cos(m.hop * 4) * 0.6, m.speed * dt);
    else {   // 242: in its own gait, on foot or (243) in the air
      const { pace, turn, stomp } = walk(m, !!(vx || vy), dt), cos = Math.cos(turn), sin = Math.sin(turn);
      step(m, vx * cos - vy * sin, vx * sin + vy * cos, m.speed * pace * dt);
      if (stomp) tell('monster:stomp', m);
    }
    if (m.kx || m.ky) {
      const x = push(m.kx, dt), y = push(m.ky, dt);   // 242: as far at any frame rate
      step(m, Math.sign(x.px), 0, Math.abs(x.px)); step(m, 0, Math.sign(y.px), Math.abs(y.px));
      m.kx = x.left; m.ky = y.left;
    }
    if (!m.cs && (active || !(move === 'hop' || move === 'split'))) { const [px, py] = giveWay(m, creaturesOn(m.map).filter((o) => !o.hidden && !untouchable(o) && flies(o) === flies(m)), dt); if (px || py) shove(m, px, py); }   // 283: nobody stands inside another; a hopper makes room in the air
    if (untouchable(m)) continue;   // v257: a faded phaser passes through you
    const on = touchGap(m, f.x, f.y, TOUCH) < TOUCH;   // 296
    if (on && (f === G.S ? G.block : f.block) > 0) blocked(m, f);   // v227: the sword's block (v231: either farmer's)
    else if (on && !(hasTag(m.kind, 'slime') && wearing('slimeward'))) (f === G.P2 ? hurtPartner : hurtPlayer)(creatureDamage(m.dmg * (m.cs === 'charge' ? CHARGE.hit : 1)), m.x, m.y, { source: m, type: blowType(m.kind || 'slime'), heavy: m.cs === 'charge' });   // v397: its damage type, a charge's blow is heavy   // v36: the slime ward; v143: whoever it reached; v228: a charge hits harder
  }
});

// The weapon: swings anywhere, only hurts monsters. USE.weapon sits below neighbours, chickens, buildings and
// ladders, so holding it never blocks talking or opening things. Daggers swing fast, clubs slowly and hit hard.
// v74: combos (data/animation.js COMBO). Pressing again within the window chains the next step; a press late in a
// swing is buffered. The last step is the finisher: a spin (sword), a lunging stab (dagger) or a slam (club).
// v417 (roadmap 152 review): each farmer has their own swing state (fighters.you, fighters.p2): cooldown, the combo
// step and the time since the last swing, presses kept from during a swing (queued: any time in it, so a fast press
// is never dropped, up to COMBO.queue so three quick taps play the whole combo; each still waits out the cooldown), and a stab on its way (landing). Farmer two's swings run through strike() with G.S
// swapped to them (systems/partner.js), so what happens later, a kept press or a stab landing, runs as the farmer
// it belongs to (asFarmer), with their place, facing, weapon and stats. Before, one shared state let farmer two's
// kept press swing your sword and their stab land where you stood.
const freshFighter = () => ({ cooldown: 0, since: 99, combo: 0, queued: 0, landing: null, dash: null });   // v422: dash, a spin's slide under way
const fighters = { you: freshFighter(), p2: freshFighter() };
const fighter = () => fighters[mover()];
addUpdater((dt) => {
  for (const who of ['you', 'p2']) {
    const f = fighters[who];
    if (who === 'p2' && !G.P2) { Object.assign(f, freshFighter()); continue; }
    if (f.dash) { const d = f.dash, step = Math.min(d.left, d.speed * dt); d.left -= step; asFarmer(who, () => moveBox(me(), d.dx * step, d.dy * step)); }   // v422
    if (f.landing && (f.landing.t -= dt) <= 0) { const land = f.landing.fn; f.landing = null; asFarmer(who, land); }
    if (f.cooldown > 0) {
      f.cooldown -= dt;
      if (f.cooldown <= 0 && f.queued) { f.queued--; asFarmer(who, () => { if (!G.paused && slotKind(me()) === 'sword') strike(); else f.queued = 0; }); }
    } else f.since += dt;
  }
});
on('map:changed', () => { Object.assign(fighter(), freshFighter()); });   // whoever went through the door
export function damageOf() {
  return weapon().damage * attackMult() * (has('fighter') ? 1.1 : 1) * (has('brute') ? 1.15 : 1) * (wearing('emberring') ? 1.1 : 1) * (wearing('noonring') && G.S.time >= NOON.from && G.S.time < NOON.to ? NOON.mult : 1) * forgeBonus().damage * (G.S.mastery.claimed.includes('combat') ? 1.15 : 1) * tierMult();   // v39: heartstones; v40: combat mastery; v282: its tier
}
// v39: weapon enchantments that change damage against a kind.
export const versus = (kind) => { const e = weaponEnchant(), dead = UNDEAD.includes(kind), u = weapon().undead && dead ? weapon().undead : 1; return u * (dead && wearing('mournring') ? MOURN : 1) * (e === 'crusader' && dead ? 1.5 : e === 'bugkiller' && hasTag(kind, 'bug') ? 2 : 1); };   // 97a: the gravewarden blade; 137d: the mourner's ring
const HAY = ['fiber', 'cloth', 'coal'];
function defeat(m) {
  slimes.splice(slimes.indexOf(m), 1);
  const d = MONSTERS[m.kind || 'slime'], times = wearing('thiefring') ? 2 : 1;
  if (d.move === 'split' && !m.small) splitUp(m);   // v256: a big slime falls into smaller ones
  const got = rollLoot(m.kind || 'slime', Math.random, times);   // 85a: each kind's loot table
  if (m.elite) { const e = ELITE.essences[Math.floor(Math.random() * ELITE.essences.length)]; got[e] = (got[e] || 0) + times; }   // v260: an elite's sure essence
  for (const [k, n] of Object.entries(got)) addItem(k, n);
  if (Object.keys(got).length) notify(Object.entries(got).map(([k, n]) => `+${counted(k, n)}`).join(', '));
  const pool = DROP_POOL(m.floor || 1, m.zone);
  if (pool.length && Math.random() < RARE_DROP * times * (G.S.read.includes('pw_bestiary') ? 2 : 1) * (m.elite ? ELITE.rare : 1)) giveFind(pool[Math.floor(Math.random() * pool.length)], `${theCreature(m.kind || 'slime')} dropped`);
  if (wearing('leechring')) me().hp = Math.min(me().maxHp, me().hp + 2);
  if (wearing('savagering')) applyStatus('player', 'savage');   // v230 (v396: a status)
  if (weaponEnchant() === 'vampiric') me().hp = Math.min(me().maxHp, me().hp + 3);   // v39
  if (weaponEnchant() === 'haymaker' && Math.random() < 0.3) { const k = HAY[Math.floor(Math.random() * HAY.length)]; addItem(k); }
  emit('gather', { skill: 'combat', xp: (m.small ? Math.ceil(d.xp * SPLIT.xp) : d.xp) * (m.elite ? ELITE.xp : 1) });   // v260: an elite gives more   // v256: a piece gives less
  emit('monster:slain', { kind: m.kind || 'slime', x: m.x, y: m.y, map: m.map, floor: m.floor, zone: m.zone, boss: !!m.boss, face: !!m.face, drops: got, elite: !!m.elite, color: m.color, key: !!m.key, ambush: !!m.ambush, keeper: !!m.keeper });   // v376: the key bearer, an ambush's wave; v383: a hoard's keeper
  if (m.map === mapNow()) shake(STRUCK.defeatShake, 0.12);   // v280: a defeat lands with a thump
  if (busyFloor && m.map === 'mine' && !creaturesOn('mine').length) { busyFloor = false; emit('mine:cleared'); }   // v259: the ladder opens   // 85c: drops for the Bestiary   // v37: the lodge's goals, the blast ring
  changed();
}
// v37: hurts a monster (bombs and the blast ring use it too); knock: [kx, ky] push. v74: crit marks a critical hit
// for the damage number (systems/animation.js listens to monster:hit).
// v396: resolved, the hit has been through systems/status/combat.js already (damage over time, reflection).
export function hitMonster(m, dmg, kx = 0, ky = 0, crit = false, resolved = false) {
  if (!slimes.includes(m) || untouchable(m)) return;   // v253: a burrower under the floor
  if (m.shade) { tell('monster:clang', m); return; }   // 279: the Sunless King in the dark (systems/sunstair.js): it can hurt you, and nothing hurts it
  if (m.hidden || m.shell) {   // v253: the first hit only cracks a mimic's shell
    wake(m); m.shell = false; m.hurt = 0.25;
    tell('monster:crack', m);
    return;
  }
  if (!resolved) dmg = resolveHit({ amount: dmg, type: 'physical', target: m, source: blading ? 'player' : null, crit }).amount;   // v396: resistances, shields
  dmg = creatureHit(dmg);   // the difficulty setting: more health, so each hit takes off less
  const kb = knockbackOf(m.kind);   // v350: heavy kinds are pushed less
  m.hp -= dmg; m.hurt = 0.25; m.kx = kx * kb; m.ky = ky * kb;
  emit('monster:hit', { map: m.map, x: m.x, y: m.y, dmg, crit, kx, ky, kind: m.kind || 'slime', color: m.color, blade: blading });   // v264: kind and colour for the chips; v280: blade, a weapon's blow (a slash mark)
  if (farmersOn(m.map).length) emit('sfx', m.hp <= 0 ? 'slay' : crit ? 'crit' : 'hit');   // v280: a blow you can hear
  if (m.hp <= 0) defeat(m);
}
// v272 (roadmap 90a, Nuno): a fight is on here: any mine floor, or living creatures on your map (the wild farm, the
// night creatures). In a fight the weapon tip stays quiet, and so do "+1 Gel"-style pickup notices, which the items
// flying in to you already show.
export const dangerOn = (map) => map === 'mine' || slimes.some((m) => m.map === map);
export const dangerHere = () => dangerOn(mapNow());
export const fightQuiet = (msg) => typeof msg === 'string' && /^\+\d/.test(msg) && dangerHere();
// v253: a mimic wakes: it climbs out of its rock, its shell still whole until the first hit.
function wake(m) {
  if (!m.hidden) return;
  m.hidden = false; m.shell = true;
  tell('monster:wake', m);
}

// How a combo step st of a weapon kind is drawn (playAnim's options): last, the finisher; base, the swing's seconds.
// Shared with tools/weapon_sweep.mjs, so its photographs show the swings the game plays.
export function swingLook(kind, st, last, base, tier = 0) {
  const arc = st.chop ? CHOP.arc : st.arc;
  return { gate: false, dur: base * (st.spin ? 1.3 : 1), from: arc[0], to: arc[1], strike: st.slam ? 0.4 : st.chop ? 0.3 : 0.1,
    weapon: kind, trail: !st.thrust, spin: st.spin, thrust: st.thrust, reach: st.spin ? 14 : 12, fin: last, slam: st.slam, tier,
    sweep: st.sweep, chop: !!st.chop, overhead: !!st.slam };
}

function strike() {
  const wk = weaponKind(), kind = weapon().kind, steps = COMBO[kind] || COMBO.sword, fb = forgeBonus();
  const f = fighter();
  if (f.since > COMBO.window || f.combo >= steps.length) f.combo = 0;
  const st = steps[f.combo], last = f.combo === steps.length - 1;
  f.combo = last ? 0 : f.combo + 1; f.since = 0;
  const base = wk.cooldown * (weapon().slow ? 1.5 : 1) * fb.speed / Math.max(0.25, statusValue('attackSpeed'));   // v39: ember quartz; v397: off balance, mossbound
  f.cooldown = base + (st.recover || 0);
  const map = mapNow(), dir = me().dir, [dx, dy] = DIRS[dir];
  const from = { x: me().x, y: me().y };   // 282: where the press was made
  moveBox(me(), dx * st.lunge, dy * st.lunge);   // a short step into the swing (v73: stops at walls)
  // v412: the chop is drawn foreshortened, a stab along the facing (v413: on every side). v420: so is the club's
  // overhead slam facing up or down, seen end on (v424: playAnim's overhead, shared with the tools).
  // v414: a blow that comes down or out lands when the weapon gets there (CHOP.land, STAB.land, SLAM.land of the
  // swing), not on the press; the farmer is rooted until then, so where they stand is where it lands.
  // v422: a spin with a dash slides the farmer forward over DASH.share of it first and strikes where the slide ends.
  const landAt = st.chop ? CHOP.land : st.stab ? STAB.land : st.slam ? SLAM.land : st.dash ? DASH.share : 0;
  const dur = swingLook(kind, st, last, base).dur;
  if (st.dash) {   // v423: only as far as it takes, so the slide never carries the farmer into what it can already reach
    const near = creaturesOn(map).filter((m) => !m.hidden && !untouchable(m) && inSight(m)).map((m) => ({ x: bodyAt(m, me().x), y: m.y }));
    const go = dashFor(me().x, me().y, dir, near, wk.reach + 6 - DASH.inside, st.dash);
    f.dash = { dx, dy, left: go, speed: st.dash / (dur * landAt) };
  }
  playAnim('sword', { ...swingLook(kind, st, last, base, tierOf()), root: Math.max(base * 0.6, dur * landAt) });
  emit('sfx', SWING_SFX[kind] || 'sword');   // v280: each weapon kind sounds its own
  const blow = () => {
    if (f.dash) { moveBox(me(), f.dash.dx * f.dash.left, f.dash.dy * f.dash.left); f.dash = null; }   // the rest of the slide, to the frame
    if (mapNow() === map) land(st, dir, wk.reach * (st.reach || 1), last, from, { ...swingLook(kind, st, last, base), dir });
  };
  // v417: a later landing runs as the farmer who swung (the updater's asFarmer), with their place and stats.
  if (landAt) f.landing = { t: dur * landAt, fn: blow }; else blow();
}
// v423 (Nuno: the spin dash moved into the creature, a crab): how far a spin should slide, for a farmer at (x, y)
// facing dir among creatures [{x, y}], striking r px round where it ends, at most cap px. None if any creature is
// already within r (the spin strikes it where the farmer stands); else the least slide that brings the nearest one
// ahead within r, or none if no creature ahead can be brought within r by cap px. Judged feet to feet, as hits are.
export function dashFor(x, y, dir, creatures, r, cap) {
  const [dx, dy] = DIRS[dir];
  let best = Infinity;
  for (const m of creatures) {
    const ox = m.x - x, oy = m.y - y;
    if (Math.hypot(ox, oy) <= r) return 0;
    const t = ox * dx + oy * dy, lat = Math.abs(ox * dy - oy * dx);
    if (t > 0 && lat <= r) best = Math.min(best, t - Math.sqrt(r * r - lat * lat));
  }
  return best <= cap ? best : 0;
}
// Where a combo step's blow lands, for the farmer in G.S facing dir: reach is the weapon's reach times the step's.
function land(st, dir, reach, last, from, blade) {
  const map = mapNow(), [dx, dy] = DIRS[dir];
  if (st.shake) shake(st.shake, 0.15);
  if (st.chop || st.stab) {   // v412 (roadmap 152): a narrow line from the farmer (data/animation.js CHOP.hit); v419: the dagger's stab too
    const seg = stabLine(me().x, me().y, dir, reach), [sx, sy, ex, ey] = seg, lift = stabLift(dir);
    // v415: the streak runs along the blade, at the blade's height (v417: the ground line it strikes, lifted).
    slash((sx + ex) / 2, (sy + ey) / 2 + lift, Math.atan2(dy, dx), 'rgba(255,255,255,.75)', Math.hypot(ex - sx, ey - sy));
    emit('swing', { map, x: (sx + ex) / 2, y: (sy + ey) / 2, reach: Math.hypot(ex - sx, ey - sy) / 2 });
    if (strikeArea(me().x, me().y - 4, 0, st.mult, st.knock || 1, [dx, dy], 0, seg, from, blade)) holdSwing(stopFor(last));
    return;
  }
  const k = st.reach || 1, px = me().x + dx * 12 * k, py = me().y - 4 + dy * 12 * k;
  if (st.slam) { quake(px, py + 4, SLAM_RADIUS); emit('sfx', 'slam'); }   // v420: the club comes down with a thud
  const cx = st.spin ? me().x : px, cy = st.spin ? me().y - 4 : py, r = st.spin ? reach + 6 : st.slam ? SLAM_RADIUS : reach;
  if (st.whirl) whirl(me().x, me().y, r);   // v421: the staff's spin shows how far it reaches
  emit('swing', { map, x: cx, y: cy, reach: r });   // v303: the Duskmarch's weeds (systems/duskmarch.js)
  if (strikeArea(cx, cy, r, st.mult, st.knock || 1, st.spin || st.slam ? null : [dx, dy], 0, null, from, blade)) holdSwing(stopFor(last));
}
// v280 (roadmap 93a): the swing's sound by weapon kind (audio/sfx.js), and how long a blow that landed holds.
const BLUNT = new Set(['club', 'staff']);
const SWING_SFX = { sword: 'sword', dagger: 'swingDagger', club: 'swingClub', staff: 'swingClub' };
export const stopFor = (finisher = false, s = lastStrike) => Math.max(HIT_STOP, finisher ? HIT_STOPS.finisher : 0, s.crit ? HIT_STOPS.crit : 0, s.defeats ? HIT_STOPS.defeat : 0);

// v227: every monster within reach of (cx, cy) takes a hit of the weapon's damage times mult, with crits, rings,
// professions and enchantments as a swing has them. dir: the push [dx, dy], or null to push outward from the centre.
// stun: seconds it stands frozen after (the club's slam). Returns how many were hit. The weapon specials use it.
// v263 (roadmap 87a): a swing reaches a creature only with no solid tile (a rock, a wall, a tree) on the line from you
// to it, traced in 4 px steps. Creatures that pass over rocks (flyers, phasers, the storm wing) and burrowers that are
// up can be hit over them (Nuno). Bombs and the blast ring are not swings and are unaffected.
const overRocks = (m) => { const d = MONSTERS[m.kind || 'slime']; return d.move === 'fly' || d.move === 'phase' || d.move === 'burrow' || !!d.fly; };
export function inSight(m, from = me()) {
  if (overRocks(m)) return true;
  const g = MAPS[m.map]?.grid;
  if (!g) return true;
  // 282: from where you stand to its middle or either side of its body (as wide as it is drawn, so a pillar does not hide
  // a guardian three times as wide; a side that lies over a wall does not count), along the ground: 6 px up, the line ran through the
  // wall above whenever you or it stood close under one, and creatures there could not be struck.
  const y = m.y - 2, open = (x) => !SOLID.has(g[Math.floor(y / T)]?.[Math.floor(x / T)]);
  return [m.x, bodyAt(m, -Infinity), bodyAt(m, Infinity)].some((x, i) => (!i || open(x)) && clearLine(g, from.x, from.y - 2, x, y));
}
function clearLine(g, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4), a = [Math.floor(x0 / T), Math.floor(y0 / T)], b = [Math.floor(x1 / T), Math.floor(y1 / T)];
  for (let i = 1; i < n; i++) {
    const tx = Math.floor((x0 + (x1 - x0) * i / n) / T), ty = Math.floor((y0 + (y1 - y0) * i / n) / T);
    if ((tx === a[0] && ty === a[1]) || (tx === b[0] && ty === b[1])) continue;
    if (SOLID.has(g[ty]?.[tx])) return false;
  }
  return true;
}
// v280: what the last strikeArea did, for its hit-stop: any critical hit, how many it defeated.
export let lastStrike = { crit: false, defeats: 0 };
let blading = false;   // v280: a weapon's blow is landing (monster:hit's blade)
// v417 (roadmap 152 review): a stab's line on the ground (the sword's chop, v419 the dagger's stab), [x0, y0, x1, y1],
// for a farmer standing at (x, y) facing dir with a reach of r px (data/animation.js CHOP.hit). This is the blow's reach on the ground, feet to feet, as every
// other swing has (283: what the blade is seen to touch is struck besides, bladeLines); the streak is this line drawn lifted to the blade's height (stabLift), so a creature a little
// further back or nearer than the farmer is judged by where it stands, not by where its sprite is drawn. It runs
// from `from` to reach + `tip` px out from the feet, the same on every side; facing up or down it lies under the
// hand (HAND_ANCHORS' sideways offset), facing left or right through the feet (the hand's offset there is height).
export function stabLine(x, y, dir, r) {
  const [dx, dy] = DIRS[dir], h = CHOP.hit, ax = x + (dy ? HAND_ANCHORS[dir][0] : 0), tip = r + h.tip;
  return [ax + dx * h.from, y + dy * h.from, ax + dx * tip, y + dy * tip];
}
// How far above the ground line the streak is drawn: the hand's height, lowered by CHOP.hit.drop.
export const stabLift = (dir) => HAND_ANCHORS[dir][1] + CHOP.hit.drop;
// Whether a creature standing at (mx, my) is struck by ground line seg: its footprint, a circle of CHOP.hit.foot
// px, comes within CHOP.hit.half px of the line. The same margin either side, ahead and behind.
export function onSegment(seg, mx, my) {
  const [x0, y0, x1, y1] = seg, vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy;
  const k = L2 ? Math.max(0, Math.min(1, ((mx - x0) * vx + (my - y0) * vy) / L2)) : 0;
  return Math.hypot(mx - (x0 + vx * k), my - (y0 + vy * k)) <= CHOP.hit.foot + CHOP.hit.half;
}
// seg (v416): strike the creatures a line touches instead of a circle (a stab, stabLine).
// 283 (Nuno: something better than judging by the feet alone). A blow lands two ways: on the ground, within its reach of a
// creature's feet, which is the generous one; and wherever the weapon or its light passes over the creature as both are
// drawn. The first alone missed a tenth to a third of what the blade was seen to touch, a tall creature's head above all.
// swing: how the blow is drawn (swingLook and the way it faces). Its line at even steps of the strike, on the map.
const BLADE_STEPS = 48;
function bladeLines(swing) {
  const { x, y } = me(), a = { kind: 'sword', key: weaponArt(heldWeapon(), tierOf()), ...swing };
  return Array.from({ length: BLADE_STEPS + 1 }, (_, i) => bladeLine(a, a.strike + (1 - a.strike) * i / BLADE_STEPS)).map(([x0, y0, x1, y1, half]) => [x + x0, y + y0, x + x1, y + y1, half]);
}
export function strikeArea(cx, cy, reach, mult, knock = 1, dir = null, stun = 0, seg = null, from = me(), blade = null) {
  lastStrike = { crit: false, defeats: 0 };
  const wk = weaponKind(), fb = forgeBonus();
  let hits = 0;
  const lines = blade ? bladeLines(blade) : [];
  for (const m of creaturesOn()) {
    const ox = m.x - cx, oy = m.y - 4 - cy, behind = dir && (m.x - me().x) * dir[0] + (m.y - me().y) * dir[1] < 0,
      d = Math.hypot((behind ? m.x : bodyAt(m, cx)) - cx, oy), od = Math.hypot(ox, oy) || 1;
    // 282: a blow struck forward does not reach further back for a wide body (behind); but whatever is close enough to hurt you is close enough to strike, whichever way you face and whatever the blow:
    // a stab's line starts ahead of you, so a slime on top of you went unhit. from: where you
    // pressed, before the swing's own step forward left behind what was on you.
    const onYou = [me(), from].some((f) => Math.hypot(m.x - f.x, m.y - f.y) < TOUCH);
    if (!(onYou || lines.some((l) => touches(m, l)) || (seg ? onSegment(seg, bodyAt(m, seg[0], seg[2], m.boss ? 0 : CHOP.hit.foot), m.y) : d <= reach)) || !inSight(m)) continue;   // v263: not through a rock; v416: or a stab's line
    if (Math.random() < statusValue('missChance')) { emit('combat:miss', { x: m.x, y: m.y }); continue; }   // v397: disoriented, sandblind, dazzled
    const crit = Math.random() < critChance() ? critPower() : 1;   // v34 scout, desperado; v36 rings; v39 forge (v399: systems/gear.js, shown on the equipment screen)
    const kn = wk.knock * fb.knock * knock, [ux, uy] = dir || [ox / od, oy / od];   // spins and slams push outward
    if (motion.hitstop) m.frozen = Math.max(m.frozen || 0, HIT_STOP);   // v125: hit-stop can be turned off
    if (stun) applyStatus(m, 'stunned', { duration: stun, source: 'player' });   // v396
    const armor = MONSTERS[m.kind || 'slime'].armored && !BLUNT.has(weapon().kind) ? ARMOR : 1;   // v257: blades glance off a shell (v402: a staff is blunt too)
    if (armor < 1 && !untouchable(m)) tell('monster:clang', m);
    blading = true;
    const dealt = damageOf() * crit * versus(m.kind) * mult * armor;
    hitMonster(m, dealt, ux * kn * armor, uy * kn * armor, crit > 1);
    const adds = elementalHit();   // v402: a catalyst adds its share of the blow as its element (through resistances)
    if (adds && slimes.includes(m)) dealDamage(m, dealt * adds.share, { type: adds.type, source: 'player' });
    blading = false;
    if (crit > 1) lastStrike.crit = true;
    if (!slimes.includes(m)) lastStrike.defeats++;
    hits++;
  }
  return hits;
}

// v227: a monster that touches you while you block (the sword's special) is thrown back instead of hurting you.
function blocked(m, f) {
  const dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy) || 1, kn = SPECIALS.sword.knock;
  m.kx = (dx / d) * kn * knockbackOf(m.kind); m.ky = (dy / d) * kn * knockbackOf(m.kind);   // v350: heavy kinds are thrown less
  if (motion.hitstop) m.frozen = Math.max(m.frozen || 0, HIT_STOP);
  if (f === G.S) G.hurtT = Math.max(G.hurtT, SPECIALS.sword.after); else f.hurtT = Math.max(f.hurtT || 0, SPECIALS.sword.after);   // v231
  if (m.cs === 'charge') daze(m, MONSTERS[m.kind].stun);   // v228: a blocked charge leaves it dazed
  emit('player:blocked', { x: m.x, y: m.y, who: f === G.S ? 'you' : 'p2' });
}
addInteraction(USE.weapon, ({ item }) => {
  if (item !== 'sword') return false;
  const f = fighter();
  if (f.cooldown > 0) { f.queued = Math.min(COMBO.queue, f.queued + 1); return true; }   // v417: kept from any point of the swing
  strike();
  return true;
});

// Roadmap 179: the shadow under a creature (data/casters.js), from its kind's footprint; a burrower under the ground
// shows its mound's, a sleeping mimic its sleeping shape's; grown as the creature is.
function casterOfMonster(m) {
  if (m.bs && m.bs !== 'up' && m.bs !== 'sink') { const { wide, tall } = moundRow(m.kind); return casterOf('mound', m.x, m.y, wide && { w: wide, h: tall }); }   // 419: a guardian's is as big as its mound
  const kind = !m.kind ? 'slime' : m.hidden ? SHEET.kinds[m.kind]?.sleep || 'crabrock' : m.kind, foot = SHEET.kinds[kind]?.shadow || SHEET.kinds.slime.shadow;
  const k = creatureCaster(foot), g = m.scale || 1;
  return { x: m.x + k.dx * g, y: m.y, w: k.w * g, h: k.h * g, a: k.a };
}
addEntities(() => creaturesOn().map((m) => ({
  y: m.y - heaped(m), shadow: casterOfMonster(m), draw: (c) => (ownArt(m) ? guardian(c, m) : burrowed(c, m) ? null : grown(c, m, () => struck(c, m, () => (m.elite && !m.hidden && !untouchable(m) && drawElite(c, m), !m.kind || m.kind === 'slime' ? drawSlime(c, m.x, m.y, m.color, m.hurt > 0, m.hop % HOP < HOP_ACTIVE ? (m.hop % HOP) / HOP_ACTIVE : 0)
    : MONSTERS[m.kind].move === 'split' ? drawSplitter(c, m)
    : m.ph ? drawPhaser(c, m)
    : m.cs ? drawCharger(c, m)
    : m.hidden && !MONSTERS[m.kind].disguise && drawBandRockAt(c, m.x, m.y, MAPS[m.map]?.base === 'cave' && MAPS[m.map].theme, Math.floor(m.x / T), Math.floor(m.y / T)) ? null   // a cave mimic sleeps as its band's own rock
    : m.hidden ? drawMonster(c, m.x, m.y, SHEET.kinds[m.kind]?.sleep || 'crabrock', MONSTERS[m.kind].disguise || ROCK_GREY, false, 0)   // v269: its own sleeping shape (the gourd's pumpkin)   // v253: a mimic asleep looks like a rock (v261: the gourd lurker a pumpkin)
    : m.bs === 'sink' ? drawSinking(c, m)   // v267
    : m.bs && m.bs !== 'up' ? drawMound(c, m.x + (m.bs === 'rise' ? (Math.floor(m.bt * 30) % 2 ? 1 : -1) : 0), m.y, m.hop, MONSTERS[m.kind].mound || 'earth', shellOf(m))   // v253: a burrower's mound (shaking: the tell); v254: a lava ripple
    : drawMonster(c, m.x, m.y, m.kind, m.aim && Math.floor(m.st * 14) % 2 === 0 ? MONSTERS[m.kind].glow || m.color : m.color, m.hurt > 0, m.hop, !!m.face, pose(m), !!m.aim))))),   // v255: a spitter flashes before it spits (v264: in its glow colour, not white)
})).concat(shots.filter((s) => s.map === mapNow()).map((s) => ({ y: s.y + 8, draw: (c) => drawShot(c, s.x, s.y, s.color) }))));
// 419: a guardian's mound is as tall as a farmer: whoever it has come up under is drawn on it, not lost behind it.
export const heaped = (m) => (m.bs === 'under' || m.bs === 'rise' ? moundRow(m.kind).tall || 0 : 0);
const ROCK_GREY = '#8a8580';
// 419: what shows of one under the ground, painted at its own size (never stretched to m.scale): rolling along, or
// shaking and splitting open in step with the tell. False while it is out, or until mounds.png has loaded.
function burrowed(c, m) {
  if (m.hidden || (m.bs !== 'under' && m.bs !== 'rise')) return false;
  const D = MONSTERS[m.kind], rise = m.bs === 'rise', tell = LAIRS[m.kind]?.move.warn || BURROW.tell;
  return paintMound(c, m.x + (rise && Math.floor(m.bt * 30) % 2 ? 1 : 0), m.y, m.hop, m.kind, D.mound, { part: rise ? 'up' : 'go', k: 1 - m.bt / tell, flip: !!m.face });
}
// 266: a guardian in its own art (render/guardianArt.js), at its own size; under the ground it is its mound, as before.
const ownArt = (m) => hasArt(m.kind) && !(m.bs && m.bs !== 'up') && guardianReady(m.kind);
function guardian(c, m) {
  const g = pose(m), open = hasStatus(m, 'lairopen') || m.shade === false, windup = m.cs === 'windup', phase = m.hop % HOP < HOP_ACTIVE ? (m.hop % HOP) / HOP_ACTIVE : 0;
  const shake = windup ? (Math.floor(m.ct * 30) % 2 ? 1 : -1) : 0, bob = SHEET.kinds[m.kind]?.bob;
  const rise = open ? 0 : (m.lift || 0) + (g?.rise || 0) + (bob ? Math.round(Math.sin(m.hop * bob) * 2) : 0) + (m.cs === 'charge' && Math.floor(m.hop * 9) % 2 ? 2 : 0);
  const draw = () => struck(c, m, () => drawGuardian(c, m.x + shake, m.y, m.kind, { pose: guardianPose(m, { open, cycle: g ? g.cycle : null, hop: phase }), stage: stageOf(m), flip: !!m.face, flash: m.hurt > 0.25 - GUARDIANS.flash.secs ? 'hit' : windup && Math.floor(m.ct * 14) % 2 === 0 ? 'warn' : null, t: m.hop, rise }));
  if (m.stand) m.stand(c, draw); else draw();
  if (m.cs === 'dazed' && !open) drawDazed(c, m.x, m.y - headOf(m, true) - 4, m.hop);
}
// 97c: a creature drawn bigger (the Gravewarden, m.scale), from its feet.
function grown(c, m, draw) {
  if (m.stand) return m.stand(c, () => sized(c, m, draw));   // 264: a guardian coming in (systems/lairMood.js)
  return sized(c, m, draw);
}
function sized(c, m, draw) {
  if (!m.scale) return draw();
  c.save(); c.translate(m.x, m.y - (m.lift || 0)); c.scale(m.scale, m.scale); c.translate(-m.x, -m.y);   // 263: lift, in the air
  draw();
  c.restore();
}
// v280 (roadmap 93a): a creature just struck squashes and hops (data/animation.js STRUCK), easing back over its
// hurt time; drawn about its feet so it stays on its spot.
export function struckPose(m) {
  const k = m.hurt > 0 ? Math.min(1, m.hurt / 0.25) : 0;
  if (!k || m.hidden || untouchable(m)) return null;
  return { sx: 1 + STRUCK.x * k * k, sy: 1 - STRUCK.y * k * k, lift: Math.sin((1 - k) * Math.PI) * STRUCK.up };
}
function struck(c, m, draw) {
  const p = struckPose(m);
  if (!p) return draw();
  c.save(); c.translate(m.x, m.y - p.lift); c.scale(p.sx, p.sy); c.translate(-m.x, -m.y);
  draw();
  c.restore();
}
// v267 (88b): a burrowing charger's back shows through its mound (its colour, and its rim if it has one), so the
// mound reads as that creature under the dirt.
const shellOf = (m) => (MONSTERS[m.kind]?.burrow ? [m.color, SHEET.kinds[m.kind]?.rim || m.color] : null);
// v267: a burrower digging down: sinking below the floor line into a mound that grows as it goes.
function drawSinking(c, m) {
  const k = Math.min(1, 1 - m.bt / BURROW.sink);
  c.save(); c.beginPath(); c.rect(m.x - 24, m.y - 40, 48, 38); c.clip();
  drawMonster(c, m.x, m.y + Math.round(k * 16), m.kind, m.color, false, m.hop, !!m.face);
  c.restore();
  if (k > 0.3 && !paintMound(c, m.x, m.y, m.hop, m.kind, MONSTERS[m.kind].mound, { part: 'in', k: (k - 0.3) / 0.7, flip: !!m.face })) drawMound(c, m.x, m.y, m.hop, MONSTERS[m.kind].mound || 'earth', shellOf(m));
}
// v260: an elite: a pulsing gold ring at its feet and a spark over it, drawn before the monster.
function drawElite(c, m) {
  const p = (Math.sin(m.hop * 6) + 1) / 2, x = Math.round(m.x), y = Math.round(m.y), w = 7 + Math.round(p * 2);
  c.save(); c.globalAlpha = 0.45 + p * 0.35;
  r(c, x - w, y - 2, w * 2, 1, ELITE_GOLD); r(c, x - w + 2, y - 3, w * 2 - 4, 1, ELITE_GOLD); r(c, x - w + 2, y, w * 2 - 4, 1, ELITE_GOLD);
  r(c, x - 1, y - 26 - Math.round(p * 2), 2, 2, '#fff1b8');
  c.restore();
}
const ELITE_GOLD = '#ffd25a';
// v257: a phaser: see-through while faded, flickering in the last moments before it changes.
function drawPhaser(c, m) {
  const flick = m.pt < PHASE.flicker && Math.floor(m.pt * 20) % 2 === 0, faint = (m.ph === 'faint') !== flick;
  c.save(); c.globalAlpha = faint ? 0.25 : 0.95;
  drawMonster(c, m.x, m.y, m.kind, m.color, m.hurt > 0, m.hop, !!m.face, pose(m));
  c.restore();
}
// v256: a splitting slime hops like a slime; whole, it is drawn SPLIT.scale times as big from its feet.
function drawSplitter(c, m) {
  const phase = m.hop % HOP < HOP_ACTIVE ? (m.hop % HOP) / HOP_ACTIVE : 0;
  if (m.small) return drawSlime(c, m.x, m.y, m.color, m.hurt > 0, phase, m.kind);
  c.save(); c.translate(m.x, m.y); c.scale(SPLIT.scale, SPLIT.scale); c.translate(-m.x, -m.y);
  drawSlime(c, m.x, m.y, m.color, m.hurt > 0, phase, m.kind);   // v265: the moss slime's moss cap
  c.restore();
}   // the colour of the Hollow's plain rocks

// v228: a charger mid-turn. Winding up it flashes and shakes (the tell); rushing it runs fast; winded or dazed it
// stands still, dazed with stars over it.
// v264 (87d): the wind-up pulses hot red (not the white of a hit) while it shakes.
const WINDUP_RED = '#e2584a';
function drawCharger(c, m) {
  const flash = m.cs === 'windup' && Math.floor(m.ct * 14) % 2 === 0, shake = m.cs === 'windup' ? (Math.floor(m.ct * 30) % 2 ? 1 : -1) : 0;
  const t = m.cs === 'charge' ? m.hop * 2.5 : m.cs === 'windup' ? m.hop : 0;
  drawMonster(c, m.x + shake, m.y, m.kind, flash ? WINDUP_RED : m.color, m.hurt > 0, t, !!m.face);
  if (m.cs === 'dazed') drawDazed(c, m.x, m.y - 14, m.hop);
}
// v253: a mimic waking or cracked, a burrower coming up or going down: a puff of grit.
for (const ev of ['monster:wake', 'monster:crack']) on(ev, ({ x, y, map }) => { puff(map, x, y - 3, IMPACT.stone, 6, { speed: 35, up: 25, size: 1, life: 0.35, shrink: true }); });
// v264 (87d): a burrower breaking the floor throws up a spray of earth (or lava, for the lurker).
// v267: digging down: a small spray and the dig sound; coming up: the sound too.
on('monster:dig', ({ x, y, kind, map }) => { puff(map, x, y - 2, MONSTERS[kind]?.mound === 'lava' ? ['#ffd98a', '#e9862a'] : IMPACT.dirt, 6, { speed: 25, up: 25, size: 1, life: 0.35, shrink: true }) });
on('monster:surface', ({ x, y, kind, map }) => { puff(map, x, y - 2, MONSTERS[kind]?.mound === 'lava' ? ['#ffd98a', '#e9862a', '#8a2a22'] : IMPACT.dirt, 14, { speed: 45, up: 55, size: 2, life: 0.5, shrink: true }); });
on('monster:clang', ({ x, y, map }) => { puff(map, x, y - 6, IMPACT.stone, 4, { speed: 50, up: 20, size: 1, life: 0.2, shrink: true }); });
on('monster:split', ({ x, y, map }) => { puff(map, x, y - 4, IMPACT.stone, 8, { speed: 45, up: 30, size: 2, life: 0.4, shrink: true }); });
on('monster:spit', ({ x, y, map }) => { puff(map, x, y - 8, IMPACT.stone, 3, { speed: 20, up: 10, size: 1, life: 0.25, shrink: true }); });
// 243: a golem's foot comes down: a low puff out to both sides.
on('monster:stomp', ({ x, y, map }) => { puff(map, x, y - 1, IMPACT.stone, 5, { speed: 26, up: 8, size: 1, life: 0.35, shrink: true }); });
// v228: a charger setting off kicks up dust; one that runs into a wall shakes the ground.
on('monster:charge', ({ x, y, map }) => { puff(map, x, y - 2, IMPACT.stone, 5, { speed: 30, up: 15, size: 1, life: 0.35, shrink: true }); });
on('monster:bump', ({ x, y, map }) => { puff(map, x, y - 4, IMPACT.stone, 10, { speed: 60, up: 35, size: 2, life: 0.45, shrink: true }); if (map === mapNow()) shake(1.5, 0.12); });

// v346: the creatures' own sounds, played where they happen (data/audio.js HEARING): quieter further off, nothing from
// another map. MONSTER_SOUNDS maps each creature event to its sound; voices add each kind's alert and death cry.
// 449: to the nearer farmer on that map.
export function cry(id, x, y, map = mapNow()) {
  const by = farmersOn(map);
  if (!by.length) return;
  const vol = heard(Math.min(...by.map((f) => Math.hypot(x - f.x, y - f.y))));
  if (vol > 0) emit('sfx', { id, vol });
}
for (const [ev, id] of Object.entries(MONSTER_SOUNDS)) on(ev, ({ x, y, map }) => cry(id, x, y, map));
on('monster:slain', ({ kind, x, y, map }) => cry(`${MONSTERS[kind].voice}Death`, x, y, map));

// v396 (roadmap 126): creatures in the status system: which still exist (their statuses go with them), damage from
// a status (over time, reflected) taken as a hit, and their health for lifesteal and healing effects.
const isCreature = (o) => o !== 'player' && typeof o === 'object' && o !== null && 'hp' in o;
addLifeCheck(isCreature, (m) => slimes.includes(m));
addDamageSink(isCreature, (m, hit) => hitMonster(m, hit.amount, 0, 0, hit.crit, true));
// A creature heals no higher than it stood when its first status took hold (most kinds keep no top of their own).
const tops = new WeakMap();
on('status:applied', ({ owner }) => { if (isCreature(owner) && !tops.has(owner)) tops.set(owner, owner.maxHp ?? owner.hp); });
addResource('health', isCreature, (m) => m.hp, (m, n) => { m.hp = Math.min(tops.get(m) ?? m.hp, m.hp + n); });
