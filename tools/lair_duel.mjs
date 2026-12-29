// Roadmap 263: plays every guardian's fight through the game's own combat (its swings, its creatures, its blows), so a
// change to a boss is judged by fights and not by a formula (tools/delve.mjs seldom gets as far as one). A farmer dressed
// for that depth fights it on Normal, some of the time failing to step off ground marked for a blow, two ways:
//   room   working the room's pieces (data/lairs.js) whenever one is ready
//   plain  never touching them
//   node tools/lair_duel.mjs                        every guardian, 10 fights each way
//   node tools/lair_duel.mjs --kinds emberwyrm --n 30
//   node tools/lair_duel.mjs --why                  what the health went to: the boss (its touch and its blows on the ground),
//                                                  the creatures it called, lasting harm; and how much fell while it stood open
//   node tools/lair_duel.mjs --room              whether its room is big enough (323): how its rushes end (run out, against a piece
//                                                  of its room, against anything else, on you) and how far they get; and of the
//                                                  blows marked under you, how many left no way to walk out in time
//   node tools/lair_duel.mjs --root ../main         the same farmer against another copy of the game (one from before
//                                                   263 has no rooms to work: only the plain way is played)
// Prints: fights won, seconds a win takes, health lost a fight (dishes eaten on the way), openings a fight.
import { resolve, join } from 'node:path';
import { existsSync } from 'node:fs';
import { arg, ROOT } from './browser.mjs';

const ROOTED = resolve(arg('root', ROOT)), N = +arg('n', 10), ONLY = arg('kinds', '').split(',').filter(Boolean);
const load = (p) => import(join(ROOTED, p));
const rooms = existsSync(join(ROOTED, 'src/data/lairs.js'));
const { G } = await load('src/core/game.js'), { newState } = await load('src/core/state.js'), { T } = await load('src/core/constants.js');
const { runUpdaters, runInteractions } = await load('src/core/registry.js'), { on, emit } = await load('src/core/events.js');
const { MONSTERS } = await load('src/data/monsters.js'), { ZONES } = await load('src/data/zones.js'), { MAPS, SOLID } = await load('src/data/maps.js');
const { slimes, spawnBoss, untouchable, shots } = await load('src/systems/monsters.js'), { moveBox, placePlayer } = await load('src/systems/world.js');
const { enterMine } = await load('src/systems/mine.js'), { giveGear, equip } = await load('src/systems/gear.js'), { apply } = await load('src/systems/status/index.js');
await load('src/systems/animation.js'); await load('src/systems/briarwild.js'); await load('src/systems/catacombs.js');
const { touchGap } = await load('src/systems/bodies.js').catch(() => ({}));   // 296: a copy from before it is touched round its middle
const { LAIRS = {} } = rooms ? await load('src/data/lairs.js') : {}, L = rooms ? await load('src/systems/lairs.js') : null, K = rooms ? await load('src/systems/lairKit.js') : null;

// What the farmer has by the time they meet each: weapon, armor, health, dishes and what a dish heals.
const EARLY = ['cutlass', 110, 6, 60], MID = ['greatsword', 135, 8, 80], LATE = ['duneblade', 150, 8, 100];
const KIT = { rootgnawer: [...EARLY, 3], thornback: [...EARLY, 5], mossmother: [...EARLY, 5], gravewarden: [...MID, 7], rimehorn: [...MID, 8], boneabbot: [...MID, 10], emberwyrm: [...LATE, 14], prismgolem: [...LATE, 14], tombking: [...LATE, 15], drownedregent: [...LATE, 16] };
const DT = 1 / 30, WALK = 62, SEES = 0.75, CAP = 420;   // SEES: the chance it steps off a mark (tools/delver.mjs dodge)
const WHERE = {};
for (const [zone, Z] of Object.entries(ZONES)) for (const b of Z.bands?.list || []) if (b.guardian) WHERE[b.guardian.kind] = [zone, b.to];
let lost = 0, fell = false, opened = 0, why = {}, now = null;   // why: health lost, by what took it
const WHY = process.argv.includes('--why'), ROOM = process.argv.includes('--room');
on('player:hurt', (e) => { if (e.who !== 'you') return; lost += e.n; const by = !e.source ? 'lasting' : e.source.boss ? 'boss' : 'called'; why[by] = (why[by] || 0) + e.n; if (now && K?.isOpen(now)) why.open = (why.open || 0) + e.n; }); on('player:fainted', () => { fell = true; }); on('boss:open', () => { opened++; });

function fight(kind, work) {
  const S = (G.S = newState()), [weapon, hp, dishes, heal, def] = KIT[kind] || [...LATE, 14];
  slimes.length = shots.length = 0; if (L) L.fights.length = K.marks.length = 0;
  Object.assign(G, { paused: false, cut: null, P2: null, graceT: 0, hurtT: 0, block: 0, dialog: { you: false, p2: false }, anim: null });
  S.cutscenes = new Proxy({}, { get: () => 1, has: () => true }); S.hp = S.maxHp = hp;
  equip(giveGear(weapon), 'mainHand'); apply('player', 'food', { until: 1e9, params: { levels: { defense: def } } });
  let m;
  if (WHERE[kind]) { enterMine(WHERE[kind][1], WHERE[kind][0]); m = slimes.find((o) => o.boss); }
  else if (kind === 'thornback') { placePlayer('briarwild', 39, 28, 'left'); m = spawnBoss('briarwild', kind, 34, 28); }
  else { placePlayer('crypt', 42, 12, 'up'); emit('game:reset'); runUpdaters(0.01); m = slimes.find((o) => o.boss); }
  G.cut = null; lost = opened = 0; fell = false; why = {};
  const map = S.map, F = L?.fightOn(map), grid = MAPS[map].grid, seen = new Map(); now = F;
  let left = dishes, t = 0, flee = 0;
  const open = (x, y) => { const c = grid[y]?.[x]; return c !== undefined && !SOLID.has(c); };
  // Walking somewhere, it goes round a guardian that can hurt it, as anyone would, where there is a way round.
  const wide = (MONSTERS[kind].boss.scale || 1) * 8 + 14;
  const clear = (x, y) => open(x, y) && (untouchable(m) || (F && K.isOpen(F)) || Math.hypot(x * T + 8 - m.x, y * T + 10 - m.y) > wide);
  // one step toward (x, y) px, round what is solid (a flood over the tiles, asked again when the way's end moves tile)
  function go(x, y, round = false) {
    if (round && Math.hypot(S.x - m.x, S.y - m.y) > wide && Math.hypot(x - m.x, y - m.y) > wide && walk(x, y, clear)) return;
    walk(x, y, open);
  }
  function walk(x, y, open) {
    const px = Math.floor(S.x / T), py = Math.floor((S.y - 2) / T), ex = Math.floor(x / T), ey = Math.floor((y - 2) / T);
    let gx = x, gy = y;
    if (px !== ex || py !== ey) {
      const d = new Map([[`${ex},${ey}`, 0]]), q = [[ex, ey]];
      for (const [a, b] of q) { if (a === px && b === py) break; for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (!d.has(`${i},${j}`) && open(i, j)) { d.set(`${i},${j}`, d.get(`${a},${b}`) + 1); q.push([i, j]); } }
      const best = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [px + a, py + b]).filter(([a, b]) => d.has(`${a},${b}`)).sort((a, b) => d.get(a.join()) - d.get(b.join()))[0];
      if (best) { gx = best[0] * T + 8; gy = best[1] * T + 10; } else if (open === clear) return false;
    }
    const dx = gx - S.x, dy = gy - S.y, l = Math.hypot(dx, dy);
    if (l > 1) { const n = Math.min(l, WALK * DT); moveBox(S, dx / l * n, dy / l * n); S.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
    return true;
  }
  const face = (x, y) => { const dx = x - S.x, dy = y - S.y; S.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; };
  const sees = (o) => { if (!seen.has(o)) seen.set(o, Math.random() < SEES); return seen.get(o); };
  // off marked ground: the nearest open tile no seen mark covers
  function dodge() {
    if (!K) return false;
    const bad = K.marks.filter((k) => (k.dmg > 0 && !k.down) || k.stayDmg > 0 || (k.look === 'tide' && !k.down)).filter(sees);
    const hot = (p, by = 0) => bad.some((k) => (k.look === 'tide' && k.down ? p.y > k.shape.rect[1] - by && p.y < k.shape.rect[3] + by && (k.right ? k.shape.rect[2] < p.x + 60 : k.shape.rect[0] > p.x - 60) && Math.abs((k.right ? k.shape.rect[2] : k.shape.rect[0]) - p.x) < 200 : [[0, 0], [by, 0], [-by, 0], [0, by], [0, -by]].some(([a, b]) => K.inside(k.shape, { x: p.x + a, y: p.y + b }))));
    if (!hot(S, 5)) return false;
    let best = null; const px = Math.floor(S.x / T), py = Math.floor(S.y / T);
    for (let y = py - 6; y <= py + 6; y++) for (let x = px - 6; x <= px + 6; x++) { const p = { x: x * T + 8, y: y * T + 10 }; if (open(x, y) && !hot(p, 4)) { const d = Math.hypot(p.x - S.x, p.y - S.y); if (!best || d < best.d) best = { ...p, d }; } }
    if (best) go(best.x, best.y);
    return !!best;
  }
  // How far a creature is from hurting by touch: the farmer keeps clear of its body, not of its middle.
  const gap = (o) => (touchGap ? touchGap(o, S.x, S.y, 11) : Math.hypot(o.x - S.x, o.y - S.y));
  const beside = (p) => [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [p.x + a, p.y + b]).filter(([a, b]) => open(a, b)).map(([a, b]) => ({ x: a * T + 8, y: b * T + 10 })).sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[0];
  const use = (p) => { face(p.x * T + 8, p.y * T + 8); return runInteractions({ mapId: map, tx: p.x, ty: p.y, tile: grid[p.y][p.x], item: 'sword' }); };
  // The farmer's way with each room; true when that is what they are doing this moment.
  let chosen = null;
  function working() {
    if (!work || !F || K.isOpen(F)) return false;
    const P = F.D.piece, near = (p) => Math.hypot(p.x * T - S.x, p.y * T - S.y);
    if (P.seal && chosen && K.ready(chosen) && K.dist(K.mid(chosen), m) > 34) { /* it is still on its way over */ }
    else if (P.seal) chosen = F.pieces.filter(K.ready).sort((a, b) => K.dist(K.mid(b), m) - K.dist(K.mid(a), m))[0];   // the winch across the seal from it, so it walks over
    else if (!chosen || !K.ready(chosen)) chosen = F.pieces.filter(K.ready).sort((a, b) => near(a) - near(b))[0];
    if (!chosen) return false;
    const p = chosen, c = K.mid(p), by = Math.hypot(m.x - c.x, m.y - c.y);
    if (P.flat) {   // past the plate until it comes near, then over it
      if (P.at.length && by > 75) { chosen = F.pieces.filter(K.ready).sort((a, b) => K.dist(K.mid(a), m) - K.dist(K.mid(b), m))[0]; return false; }   // none near it: fight where it is
      if (by < 40) { go(c.x, c.y); return true; }
      const a = Math.atan2(c.y - m.y, c.x - m.x), x = c.x + Math.cos(a) * 20, y = c.y + Math.sin(a) * 20;
      if (Math.hypot(x - S.x, y - S.y) < 6) return true;
      go(x, y); return true;
    }
    if (kind === 'prismgolem') { if (F.next > 1.5 && !F.own.aim) return false; const a = Math.atan2(c.y - m.y, c.x - m.x); go(c.x + Math.cos(a) * 17, c.y + 2 + Math.sin(a) * 17, true); return true; }
    if (kind === 'rimehorn') { if (m.cs === 'recover' || m.cs === 'dazed') return false; const a = Math.atan2(c.y - m.y, c.x - m.x); go(c.x + Math.cos(a) * 20, c.y + 2 + Math.sin(a) * 20); return true; }
    const s = beside(p), there = Math.hypot(s.x - S.x, s.y - S.y) < 5;
    const now = kind === 'mossmother' ? Math.abs(m.y - c.y) < P.half - 4 : P.seal ? K.dist(m, P.seal) < P.seal.r - 6 : kind === 'drownedregent' ? K.marks.some((k) => k.look === 'tide' && k.down) || by < P.r : by < Math.min(P.r - 6, kind === 'emberwyrm' ? 50 : 26);
    if (kind === 'boneabbot' && there && by < 70) { use(p); return true; }
    if (there && now && !untouchable(m)) { use(p); flee = ['rootgnawer', 'thornback'].includes(kind) ? 0.9 : 0; return true; }
    if (there && gap(m) < 22) return false;   // it is on you: fight where you stand
    go(s.x, s.y, true); return true;
  }
  // 323: what the room does to the fight.
  const room = { rushes: 0, ran: 0, piece: 0, solid: 0, you: 0, px: 0, under: 0, shut: 0 }, met = new Set();
  let from = null, was = null;
  function watch() {
    const cs = m.cs;
    if (cs === 'charge' && was !== 'charge') from = [m.x, m.y];
    if (was === 'charge' && cs !== 'charge' && from) {
      room.rushes++; room.px += Math.hypot(m.x - from[0], m.y - from[1]); from = null;
      if (cs !== 'dazed' && !(F && K.isOpen(F))) room.ran++;
      else if (S.block > 0 || G.block > 0) room.you++;
      else room[F && F.pieces.some((p) => Math.hypot(p.x * T + 8 - m.x, p.y * T + 8 - m.y) < (MONSTERS[kind].boss.scale || 1) * 8 + 20) ? 'piece' : 'solid']++;
    }
    was = cs;
    for (const k of K?.marks || []) if (!met.has(k)) { met.add(k); if (k.dmg > 0 && !k.down && k.t > 0 && K.inside(k.shape, S)) { room.under++; if (!out(k.t)) room.shut++; } }
  }
  // Is there ground no blow is coming to that a farmer at a walk reaches in `secs`? (a flood over the tiles, from where they stand)
  function out(secs) {
    const bad = K.marks.filter((k) => (k.dmg > 0 && !k.down) || k.stayDmg > 0), px = Math.floor(S.x / T), py = Math.floor((S.y - 2) / T), d = new Map([[`${px},${py}`, 0]]), q = [[px, py]];
    for (const [a, b] of q) {
      const p = { x: a * T + 8, y: b * T + 10 };
      if (Math.hypot(p.x - S.x, p.y - S.y) <= secs * WALK && !bad.some((k) => K.inside(k.shape, p))) return true;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = a + i, y = b + j, far = d.get(`${a},${b}`) + Math.hypot(i, j) * T; if (!d.has(`${x},${y}`) && open(x, y) && (!i || !j || (open(x, b) && open(a, y))) && far <= secs * WALK + T) { d.set(`${x},${y}`, far); q.push([x, y]); } }
    }
    return false;
  }
  while (slimes.includes(m) && !fell && S.hp > 0 && t < CAP) {
    if (S.hp < S.maxHp * 0.4 && left > 0) { S.hp = Math.min(S.maxHp, S.hp + heal); left--; }
    if ((flee -= DT) > 0) { const a = Math.atan2(S.y - m.y, S.x - m.x); moveBox(S, Math.cos(a) * WALK * DT, Math.sin(a) * WALK * DT); }
    else if (!dodge() && !working()) {
      const foe = slimes.filter((o) => !untouchable(o)).sort((a, b) => Math.hypot(a.x - S.x, a.y - S.y) - (a.boss && F && K.isOpen(F) ? 200 : 0) - Math.hypot(b.x - S.x, b.y - S.y) + (b.boss && F && K.isOpen(F) ? 200 : 0))[0];
      if (foe) {
        const d = Math.hypot(foe.x - S.x, foe.y - S.y) || 1, near = gap(foe);
        if (near > 22) go(foe.x, foe.y);
        else { face(foe.x, foe.y); const tx = Math.floor(S.x / T), ty = Math.floor(S.y / T); runInteractions({ mapId: map, tx, ty, tile: grid[ty][tx], item: 'sword' }); if (near < 15 && !(F && K.isOpen(F) && foe === m)) moveBox(S, (S.x - foe.x) / d * WALK * DT, (S.y - foe.y) / d * WALK * DT); }   // it steps back between swings
      }
    }
    runUpdaters(DT); t += DT; if (ROOM) watch();
  }
  return { won: !slimes.includes(m) && !fell, t, lost, opened, why, room };
}
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN), f0 = (n) => (Number.isNaN(n) ? '-' : n.toFixed(0));
console.log('| Guardian | Way | Won | Seconds to win | Health lost | Openings |\n|---|---|---|---|---|---|');
for (const kind of Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss && (!ONLY.length || ONLY.includes(k)))) for (const way of rooms ? ['room', 'plain'] : ['plain']) {
  const runs = Array.from({ length: N }, () => fight(kind, way === 'room')), won = runs.filter((r) => r.won);
  console.log(`| ${MONSTERS[kind].name} | ${way} | ${won.length} of ${N} | ${f0(mean(won.map((r) => r.t)))} | ${f0(mean(runs.map((r) => r.lost)))} | ${mean(runs.map((r) => r.opened)).toFixed(1)} |`);
  if (ROOM) {
    const sum = (k) => runs.reduce((s, r) => s + r.room[k], 0), of = (k, n) => `${f0((100 * sum(k)) / Math.max(1, n))}%`, n = sum('rushes');
    if (n) console.log(`  rushes ${(n / N).toFixed(1)} a fight, ${f0(sum('px') / n)} px each: ran out ${of('ran', n)}, against a piece ${of('piece', n)}, against the room ${of('solid', n)}, blocked ${of('you', n)}`);
    console.log(`  blows marked under you ${(sum('under') / N).toFixed(1)} a fight, no way out in time ${of('shut', sum('under'))}`);
  }
  if (WHY) console.log(`  ${['boss', 'called', 'lasting', 'open'].map((k) => `${k} ${f0(mean(runs.map((r) => r.why[k] || 0)))}`).join(', ')}`);
}
process.exit(0);
