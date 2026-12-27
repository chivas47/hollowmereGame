// Roadmap 279: what lies past the hoard (systems/sunstair.js): the Sunless Stair, twelve dark halls under the Sun Vault,
// laid out anew each week. Nuno (25 December 2026): "Make it even better, upgrade it further, create more depth".
// In each hall a beam of sun comes in at the west wall. Bronze mirrors carry it to the stone eyes, and the way down opens
// once every eye is lit at the same time. What makes it more than the vault's puzzle again:
//   the sun burns the dead, so a beam laid across the floor is a weapon too (it is in the vault and the Mirror Court as well)
//   from hall 4 there are glass eyes: light goes through one and on, so one beam has to thread several
//   there are mirrors the answer does not use, more dead, and stronger, the further down you are
//   hall 12 is the Sunless King's. No blade touches him in the dark: put the beam on him first. He puts it out again.
// Every third hall is a landing: a chest (once a week), and a place to start from next time.
// Stardew by role: the Skull Cavern's dangerous, reshuffled depth and its checkpoints; the King's blade is the step after
// its obsidian edge, short of its lava katana.
import { TILE, SOLID } from './tiles.js';
import { beam } from './dunes.js';

export const STAIR = {
  map: 'sunstair', halls: 12, landing: 3,
  size: { w: 24, h: 16 }, room: [2, 3, 21, 13], out: [11, 14], land: { x: 11, y: 13 }, down: [11, 2], chest: [15, 3],
  from: [21, 2], back: { x: 21, y: 3 },          // where it opens in the vault's last hall, and where you come up again
  foes: { away: 5, floor: 100, kinds: [['wraith', 3], ['scuttler', 1]] },
  burn: { every: 0.5, dead: 14, other: 5, near: 9 },   // a creature within `near` px of a beam: this much each half second
  chests: { 3: { goldbar: 3, ambergem: 3 }, 6: { goldbar: 4, emberquartz: 2, frostgeode: 3 }, 9: { umbritebar: 1, heartstone: 1, emberquartz: 2 }, 12: { umbritebar: 3, heartstone: 2 } },
  // the King (data/monsters.js sunlessking). shade: nothing hurts him until the beam finds him; then for `open` seconds he
  // can be struck, and at the end of it he turns one of the mirrors that lit him and for `cloak` seconds the light does not
  // take. The first mirror stands beside the sun, so he cannot be held in the beam without one. While he can be struck he kneels where he is and harms nobody (294), as
  // the guardians do. At each third of his health
  // more of the dead get up.
  // 321: as he gets up he also throws his dark over the mirror beside the sun: no light at all until a farmer has worked
  // it off. move: his own attack while he is in the dark, as a guardian's (data/lairs.js: first, every, warn, dmg, stages):
  // the dark closes on you in a circle r px wide, falls times, again seconds apart. It follows you until lock
  // seconds before it lands. It cannot close where the beam lies, so
  // the light is a place to stand as well as a weapon.
  king: { kind: 'sunlessking', at: [18, 6], open: 6, cloak: 3, calls: 3, blade: 'sunbrand', grid: { xs: [3, 9, 15], ys: [5, 8, 11] }, sun: [1, 8],
    move: { first: 3, every: 5.5, warn: 1.4, lock: 0.8, dmg: 1.4, r: 34, falls: 2, again: 0.9 },
    stages: [{ move: { falls: 3 } }, { move: { falls: 4 } }],
    mood: { rgb: '68,56,136', enter: 'gather', stuff: ['#08051a', '#2a2050', '#443888'], cry: 'thunder' },   // 319: how he comes in (as data/lairs.js mood)
    title: 'King of the dark under the Dunes', last: 'The sun comes down to him.',   // 294: under his name, as he gets up and as he falls
    hints: { dark: 'Turn the mirrors until the sun finds him', shut: 'Clear his dark off the mirror by the sun', cloak: 'The light will not take. Keep away from him', open: 'The sun holds him down: strike now' } },
};
export const tierOf = (n) => n / STAIR.landing;
// How hard hall n is: mirrors on the way, glass eyes, mirrors that are not, pillars, the dead and their strength.
export const hallPlan = (n) => ({ mirrors: Math.min(6, 3 + Math.floor((n - 1) / 3)), glass: n < 4 ? 0 : n < 8 ? 1 : 2, spare: n < 3 ? 0 : n < 7 ? 1 : 2, pillars: 4 + (n % 3) * 2,
  foes: 2 + Math.floor(n / 2), tough: { floor: STAIR.foes.floor, hp: 0.45 + n * 0.03, dmg: 0.65 + n * 0.03 } });

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const at = (x, y) => `${x},${y}`, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const [X0, Y0, X1, Y1] = STAIR.room;
// Kept clear: where you land, before the stair down, and before the chest.
const CLEAR = new Set([[10, 13], [11, 13], [12, 13], [11, 12], [10, 3], [11, 3], [12, 3], [11, 4], [15, 3], [14, 3], [15, 4], [14, 4]].map((p) => at(...p)));
const inRoom = (x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1;

// Hall n of a week: { n, sun, mirrors, turns (how they stand when you come in), eyes, glass, pillars, king }, the same
// each time it is asked. It is built from its answer: a beam is walked mirror to mirror, the eyes are set on it, and the
// rest is put where it does not stand in the way. Then the mirrors are turned from it.
export function hallOf(week, n) {
  if (n === STAIR.halls) return kingsHall(week);
  const P = hallPlan(n), R = seeded(week * 131 + n * 7919 + 270), int = (a, b) => a + Math.floor(R() * (b - a + 1));
  for (let tries = 0; tries < 2000; tries++) {
    const sun = [X0 - 1, int(Y0 + 2, Y1 - 2)], used = new Map(), mirrors = [], answer = [], legs = [];
    let [x, y] = sun, dx = 1, dy = 0, ok = true;
    for (let i = 0; i <= P.mirrors && ok; i++) {
      const len = int(i ? 2 : 3, dx ? 8 : 6), leg = [];
      for (let k = 0; k < len && ok; k++) { x += dx; y += dy; const was = used.get(at(x, y)); ok = inRoom(x, y) && was !== 'stands' && !(k === len - 1 && was) && !(k === len - 1 && CLEAR.has(at(x, y))); if (k < len - 1) leg.push([x, y]); used.set(at(x, y), k === len - 1 ? 'stands' : 'light'); }
      if (!ok) break;
      legs.push(leg);
      if (i === P.mirrors) break;
      const up = R() < 0.5 ? 1 : -1, [nx, ny] = dx ? [0, up] : [up, 0];
      mirrors.push([x, y]); answer.push(nx === dy && ny === dx ? 1 : 0); [dx, dy] = [nx, ny];   // '\\' (1) swaps the two, '/' (0) swaps and turns them about
    }
    if (!ok) continue;
    const eyes = { last: [x, y] }, glass = [];
    const crossed = new Map(); for (const p of legs.flat()) crossed.set(at(...p), (crossed.get(at(...p)) || 0) + 1);
    // a glass eye well along the way, on ground the beam crosses once
    for (let i = 0; i < P.glass; i++) {
      const spots = legs.slice(1 + i * 2, 3 + i * 2).flat().filter((p) => crossed.get(at(...p)) === 1 && !CLEAR.has(at(...p)) && !Object.values(eyes).some((e) => at(...e) === at(...p)));
      if (!spots.length) { ok = false; break; }
      eyes[`glass${i}`] = spots[int(0, spots.length - 1)]; glass.push(`glass${i}`);
    }
    if (!ok) continue;
    const free = () => { for (let k = 0; k < 200; k++) { const p = [int(X0 + 1, X1 - 1), int(Y0 + 1, Y1 - 1)], q = at(...p); if (!used.has(q) && !CLEAR.has(q)) { used.set(q, 'stands'); return p; } } return null; };
    const spare = Array.from({ length: P.spare }, free), pillars = Array.from({ length: P.pillars }, free);
    if ([...spare, ...pillars].includes(null)) continue;
    const hall = { n, sun, mirrors: [...mirrors, ...spare], eyes, glass, pillars, king: false };
    hall.answer = [...answer, ...spare.map(() => 0)];
    hall.turns = hall.answer.map((t) => (R() < 0.6 ? 1 - t : t));
    if (hall.turns.filter((t, i) => t !== hall.answer[i] && i < mirrors.length).length < 2) continue;
    if (litBy(hall, hall.turns).length || !allLit(hall, hall.answer) || !walkable(hall)) continue;
    return hall;
  }
  throw new Error(`no hall ${n} in week ${week}`);
}
function kingsHall(week) {
  const { xs, ys } = STAIR.king.grid, R = seeded(week * 131 + 1212), mirrors = ys.flatMap((y) => xs.map((x) => [x, y]));
  return { n: STAIR.halls, sun: STAIR.king.sun, mirrors, turns: mirrors.map(() => (R() < 0.5 ? 1 : 0)), answer: null, eyes: {}, glass: [], pillars: [[3, 4], [20, 4], [3, 12], [20, 12]], king: true };
}

export function hallGrid(hall, turns, { open = false, chest = null, lit = [] } = {}) {
  const { w, h } = STAIR.size, m = Array.from({ length: h }, () => Array(w).fill(TILE.caveWall)), put = ([x, y], t) => { m[y][x] = t; };
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) m[y][x] = TILE.caveFloor;
  put(STAIR.out, TILE.exit); put(STAIR.down, open ? TILE.sunStair : TILE.vaultDoor); put(hall.sun, TILE.sunWell);
  for (const p of hall.pillars) put(p, TILE.duneRuin);
  hall.mirrors.forEach((p, i) => put(p, turns[i] ? TILE.sunMirrorTurned : TILE.sunMirror));
  for (const [k, p] of Object.entries(hall.eyes)) { const on = lit.includes(k); put(p, hall.glass.includes(k) ? (on ? TILE.glassEyeLit : TILE.glassEye) : on ? TILE.sunEyeLit : TILE.sunEye); }
  if (chest) put(STAIR.chest, chest === 'open' ? TILE.duneChestOpen : TILE.duneChest);
  return m;
}
// The hall's beam as its mirrors stand: { pts, eye, lit }.
export function hallBeam(hall, turns, m = hallGrid(hall, turns, { chest: chestIn(hall.n) }), dark = null) { return beam(hall, turns, (x, y) => { const t = m[y]?.[x]; return t !== undefined && !SOLID.has(t); }, dark); }
const chestIn = (n) => (n % STAIR.landing ? null : 'shut');
export const litBy = (hall, turns) => hallBeam(hall, turns).lit;
export const allLit = (hall, turns) => { const lit = litBy(hall, turns); return !hall.king && Object.keys(hall.eyes).every((k) => lit.includes(k)); };
// Whether you can walk to every mirror, the stair down and the chest, and no bit of floor is cut off.
function walkable(hall) {
  const m = hallGrid(hall, hall.turns, { chest: chestIn(hall.n) }), seen = new Set([at(STAIR.land.x, STAIR.land.y)]), todo = [[STAIR.land.x, STAIR.land.y]];
  for (const [x, y] of todo) for (const [a, b] of SIDES) { const k = at(x + a, y + b); if (!seen.has(k) && m[y + b]?.[x + a] === TILE.caveFloor) { seen.add(k); todo.push([x + a, y + b]); } }
  const by = ([x, y]) => SIDES.some(([a, b]) => seen.has(at(x + a, y + b)));
  return m.flat().filter((t) => t === TILE.caveFloor).length === seen.size && [...hall.mirrors, STAIR.down, STAIR.chest].every(by);
}

export const freshStair = () => ({ best: 0, week: -1, chests: [], king: false });
export function cleanStair(v) {
  const o = v && typeof v === 'object' ? v : {}, int = (n, a, b, d) => (Number.isInteger(n) ? Math.max(a, Math.min(b, n)) : d);
  return { best: int(o.best, 0, STAIR.halls, 0), week: int(o.week, -1, 1e6, -1), chests: [...new Set(Array.isArray(o.chests) ? o.chests : [])].filter((n) => Object.hasOwn(STAIR.chests, n)), king: !!o.king };
}
// The halls you may start from: the first, and the one under each landing you have lit.
export const startsOf = (best) => Array.from({ length: STAIR.halls / STAIR.landing }, (_, i) => i * STAIR.landing + 1).filter((n) => n === 1 || best >= n - 1);
