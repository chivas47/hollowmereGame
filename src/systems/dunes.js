// Roadmap 276: the Dunes beyond the coach's end, and the Sun Vault under them (data/dunes.js).
// G.S.dunes: found (places named), discs, gate (open), court and mirrors (how each mirror stands), eyes (lit), beaten
// (the last hall), chests, token (the driver's: free rides at any hour), digs of digDay, and the week's cache (week,
// nook, taken). A fight under way is not saved: leaving starts it again.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify } from '../core/events.js';
import { addInteraction, addPrompt, addLayer, addEntities, addLight } from '../core/registry.js';
import { USE } from '../data/useOrder.js';
import { motion } from '../core/motion.js';
import { MAPS } from '../data/maps.js';
import { DUNES as D, VAULT as V, DISC_KEYS, EYE_KEYS, CHEST_KEYS, beam, within } from '../data/dunes.js';
import { SOLID, TILE } from '../data/tiles.js';
import { WIND, TRUTH, PAGES, windy, wagonAt } from '../data/dunewinds.js';   // 279
import { STAIR } from '../data/sunstair.js';
import { ITEMS, amounts } from '../data/items.js';
import { placePlayer, useEnergy, rewrite, farmersOn, mover } from './world.js';
import { everyoneOn, addPlaceClock, visitOver, tellAll } from './partner.js';
import { creaturesOn } from './monsters.js';
import { raise, alive, tileOf } from './catacombs.js';
import { swingAt } from './effects.js';
import { addItem } from './quality.js';
import { drawPalm } from '../render/dunesLand.js';   // 273
import { lean } from './wind.js';
import { shiftOf } from '../render/sway.js';
import { casterOf } from './castshadows.js';
import { memoGrid } from '../core/tilekey.js';
import { views } from '../render/views.js';
import { drawBeam, drawDig, drawBlown } from '../render/dunes.js';
import { drawMark, drawGate, columnOf, hides } from '../render/dunesMarks.js';   // 277
import { MARKS } from '../data/dunesLand.js';

const S_ = () => G.S.dunes, has = (k) => S_().discs.includes(k), grid = (id) => MAPS[id].grid;
const OUT = D.map, IN = D.vault;
const any = (list) => list[Math.floor(Math.random() * list.length)];
function pick(list) { let t = Math.random() * list.reduce((a, [, w]) => a + w, 0); for (const [k, w] of list) if ((t -= w) < 0) return k; return list[0][0]; }
const between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));

// What is under way, never saved. 452: a fight for each map; rested: who has sat by the water.
export const run = {};
function reset() { Object.assign(run, { t: 0, fights: {}, night: false, rested: new Set() }); }
export const fightIn = (map = me().map) => run.fights[map] || null;
reset();

// ---- the beams ----
export const sunUp = () => !windy(G.S.day) && G.S.time >= D.court.hours[0] && G.S.time < D.court.hours[1];
const clear = (id) => (x, y) => { const t = grid(id)[y]?.[x]; return t !== undefined && !SOLID.has(t); };
export const courtBeam = () => beam(D.court, S_().court, (x, y) => within(D.places.court.rect, x, y) && clear(OUT)(x, y));
export const vaultBeam = () => beam(V, S_().mirrors, clear(IN));

// Every tile that shows a step, set from the save.
export function setDunes() { rewrite([OUT, IN], layDunes); }
function layDunes() {
  const s = S_(), o = grid(OUT), v = grid(IN), face = (t) => (t ? TILE.sunMirrorTurned : TILE.sunMirror);
  D.court.mirrors.forEach(([x, y], i) => { o[y][x] = face(s.court[i]); });
  { const [x, y] = D.court.eyes.court; o[y][x] = has('court') ? TILE.sunEyeLit : TILE.sunEye; }
  D.nooks.forEach(({ at: [x, y] }, i) => { o[y][x] = i !== s.nook || s.week < 0 ? TILE.grass : s.taken ? TILE.duneChestOpen : TILE.duneChest; });
  V.mirrors.forEach(([x, y], i) => { v[y][x] = face(s.mirrors[i]); });
  for (const k of EYE_KEYS) { const lit = s.eyes.includes(k), [x, y] = V.eyes[k]; v[y][x] = lit ? TILE.sunEyeLit : TILE.sunEye; for (const [a, b] of V.doors[k]) v[b][a] = lit ? TILE.caveFloor : TILE.vaultDoor; }
  for (const k of CHEST_KEYS) { const [x, y] = V.chests[k]; v[y][x] = s.chests.includes(k) ? TILE.duneChestOpen : TILE.duneChest; }
  for (const [x, y] of WIND.wagons) o[y][x] = o[y][x + 1] = windy(G.S.day) && wagonAt(G.S.day).join() === `${x},${y}` ? TILE.wagon : TILE.grass;   // 279
  v[STAIR.from[1]][STAIR.from[0]] = s.chests.includes('hoard') ? TILE.sunStair : TILE.caveFloor;
}

// ---- each morning, each week ----
// Open sand past the coach's end and outside the named places.
const quiet = (x, y) => within(D.settled, x, y) || Object.values(D.places).some((p) => within(p.rect, x, y));
const SANDS = grid(OUT).flatMap((row, y) => row.flatMap((t, x) => (t === TILE.grass && !quiet(x, y) && !D.nooks.some((n) => n.at[0] === x && n.at[1] === y) ? [[x, y]] : [])));
export function newDay() {
  const S = G.S, s = S?.dunes;
  if (!s) return;
  setDunes();   // 279: the day's wagon first, so no mark lies under it
  if (s.digDay !== S.day) {
    const free = SANDS.filter(([x, y]) => grid(OUT)[y][x] === TILE.grass);
    s.digs = []; s.digDay = S.day;
    while (s.digs.length < D.digs + (windy(S.day) ? WIND.digs : 0)) { const k = any(free).join(); if (!s.digs.includes(k)) s.digs.push(k); }
  }
  const week = Math.floor((S.day - 1) / 7);
  if (s.week !== week) { s.nook = (s.nook + 1 + Math.floor(Math.random() * (D.nooks.length - 1))) % D.nooks.length; s.week = week; s.taken = false; }
  { const [x, y] = D.nooks[s.nook].at, f = S.areaForage; if (f?.[OUT]) f[OUT] = f[OUT].filter((q) => (q.x !== x || q.y !== y) && grid(OUT)[q.y][q.x] !== TILE.wagon); }   // nothing lies under the cache
  setDunes();
}
on('game:loaded', () => { reset(); newDay(); });
on('game:reset', () => { if (G.S?.dunes) { reset(); newDay(); } });
on('day:start', () => { reset(); newDay(); });

export const cacheHint = () => `Word is the wind has laid something bare ${D.nooks[S_().nook].say}.`;
// What the coach's end has heard: the next thing to do out there (Salma and the trader say it, ui/desert.js).
export function rumour() {
  const s = S_();
  if (s.chests.includes('hoard') && !G.S.sunstair.king) return `The hoard sat in front of a stair, you say? Then it goes on down. ${G.S.sunstair.best ? `Hall ${G.S.sunstair.best} of ${STAIR.halls}, and the last is the King's.` : 'Nobody told me that part.'} ${s.taken ? '' : cacheHint()}`.trim();   // 279
  if (s.token) return s.taken ? 'You have had this week\'s cache. Look for dig marks.' : cacheHint();
  if (s.gate) return 'They say you opened the Gate. Nobody has seen the last hall under it in living memory.';
  const left = DISC_KEYS.filter((k) => !has(k));
  if (!left.length) return 'Three discs! Take them to the Buried Gate, south of where the road ends.';
  const p = D.places[left[0]];
  return `${s.discs.length ? `${s.discs.length} of 3 discs found. ` : 'Three bronze discs open the Buried Gate, and what is under it. '}Try ${p.name[0].toLowerCase()}${p.name.slice(1)}, ${p.where}.`;
}

// ---- creatures ----
function out({ kinds, n }) {
  const there = farmersOn(OUT).map(tileOf), far = SANDS.filter(([x, y]) => there.every(([px, py]) => Math.hypot(x - px, y - py) >= D.away));
  raise(OUT, Array.from({ length: between(n) }, () => [pick(kinds), ...any(far)]), D.tough);
}
const dark = () => G.S.time >= D.night.from;
on('map:changed', (id) => {
  if (!G.S?.dunes) return;
  if (id !== OUT && id !== IN) run.rested.delete(mover());
  for (const map of [OUT, IN]) if (visitOver(map, id)) { delete run.fights[map]; if (map === OUT) run.night = false; }
  if (id !== OUT || !visitOver(OUT, id)) return;   // the other farmer is already out here
  newDay(); out(D.day); if (windy(G.S.day)) { run.night = true; out(D.night); }   // 279: they walk in the wind
  const s = S_();
  if (s.found.length && !s.taken) notify(cacheHint());
});
// The coach's end is safe: what follows you in stops at its edge.
function keepOut() {
  const [, , x1, y1] = D.settled, X = (x1 + 1) * T, Y = (y1 + 1) * T;
  for (const m of creaturesOn(OUT)) if (m.x < X && m.y < Y) { if (X - m.x < Y - m.y) m.x = X + 1; else m.y = Y + 4; }
}

// ---- fights: waves that rise in a place, then done() ----
function fight(map, rect, waves, tough, done) { wave(run.fights[map] = { map, rect, waves: [...waves], tough, done, foes: [] }); }
function wave(F) {
  const there = farmersOn(F.map).map(tileOf), g = grid(F.map), spots = [];
  for (let y = F.rect[1]; y <= F.rect[3]; y++) for (let x = F.rect[0]; x <= F.rect[2]; x++) if (!SOLID.has(g[y][x]) && there.every(([px, py]) => Math.hypot(x - px, y - py) >= 3)) spots.push([x, y]);
  F.foes = raise(F.map, F.waves.shift().flatMap(([k, n]) => Array.from({ length: n }, () => [k, ...any(spots)])), F.tough);
  emit('sfx', 'hurt');
}

// ---- discs ----
function claim(k, how) {
  S_().discs.push(k); setDunes(); emit('sfx', 'levelup');
  const n = S_().discs.length;
  notify(`${how} You have ${D.discs[k]}. ${n < DISC_KEYS.length ? `${n} of ${DISC_KEYS.length}.` : 'That is all three. The Buried Gate will open now.'}`);
  changed();
}
export function turnMirror(id, i) {
  const s = S_(), list = id === OUT ? s.court : s.mirrors;
  if (id === OUT && has('court')) { notify('The mirrors have locked where they stand.'); return; }
  list[i] = list[i] ? 0 : 1; setDunes(); emit('sfx', 'chime');
  if (id === OUT) { if (!sunUp()) notify(windy(G.S.day) ? 'The mirror turns, but the wind has the sun. Come back on a still day.' : 'The mirror turns, but there is no sun in it. Come back by day.'); else if (courtBeam().eye) claim('court', 'The beam strikes the stone eye, and it opens like a drawer.'); }
  else { const { eye } = vaultBeam(); if (eye && !s.eyes.includes(eye)) openEye(eye); }
  changed();
}
function openEye(k) {
  S_().eyes.push(k); setDunes(); emit('sfx', 'levelup');
  notify(k === 'north' ? 'The north eye fills with light, and the tall doors sink into the floor.' : `The ${k} eye fills with light. A door grinds open to the ${k}.`);
  if (k === 'east') raise(IN, V.guard.flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => [kind, 31 + (i % 2), 14 + i])), D.vaultTough);
}
export function useSkull() {
  if (has('ribs')) { notify('The skull looks past you, toward the sea it must have come from.'); return; }
  if (fightIn(OUT)) { notify('Not now!'); return; }
  notify('Bronze, deep in the eye socket. As your fingers close on it, the sand between the ribs begins to move.');
  fight(OUT, D.ribs.field, D.ribs.waves, D.tough, () => claim('ribs', 'The sand lies still again, and the skull lets go.'));
}

// ---- digging ----
const haul = (loot) => { for (const [k, n] of Object.entries(loot)) addItem(k, n); return amounts(loot); };
export function dig(x, y) {
  const s = S_(), k = `${x},${y}`;
  if (s.digs.includes(k)) {
    s.digs = s.digs.filter((d) => d !== k);
    const it = pick(D.dig); addItem(it); emit('sfx', 'pickup');
    notify(`You dig up ${ITEMS[it].name.toLowerCase()}.`); emit('dunes:found', {}); changed();
    return;
  }
  if (truthAt(x, y)) { s.truth = true; emit('sfx', 'levelup'); emit('dunes:truth'); changed(); return; }   // 279
  if (has('sisters')) return;
  const [a, b] = D.sisters.dig, d = Math.max(Math.abs(a - x), Math.abs(b - y));
  if (d === 0) claim('sisters', 'The hoe rings on bronze.');
  else notify(d <= 2 ? 'Loose, soft sand. Somebody has dug very near here before.' : D.sisters.stones.some((q) => Math.max(Math.abs(q.at[0] - x), Math.abs(q.at[1] - y)) <= 1) ? 'Hard ground, never dug. She has had you on.' : 'Sand, and under it, sand.');
}
const truthAt = (x, y) => { const s = S_(); return has('sisters') && s.pages >= PAGES.length && !s.truth && x === TRUTH.at[0] && y === TRUTH.at[1]; };   // 279: what the middle sister hid
const canDig = (x, y) => truthAt(x, y) || S_().digs.includes(`${x},${y}`) || (!has('sisters') && within(D.places.sisters.rect, x, y) && grid(OUT)[y][x] === TILE.grass);
addInteraction(USE.put, ({ tx, ty, mapId, item }) => {
  if (item !== 'hoe' || mapId !== OUT || !canDig(tx, ty)) return false;
  if (useEnergy(D.digEnergy)) swingAt(tx, ty, 'hoe', () => { if (canDig(tx, ty)) dig(tx, ty); });
  return true;
});

// ---- the gate, the vault, the chests ----
export function useGate() {
  const s = S_();
  if (!s.gate) {
    if (s.discs.length < DISC_KEYS.length) { notify(`Three round sockets in the door, each a hand across. You have ${s.discs.length} of the discs. ${rumour()}`); return; }
    s.gate = true; emit('sfx', 'levelup');
    notify('The discs turn in their sockets like eyes waking. The Buried Gate opens on cool dark, and a thread of sun.');
  }
  placePlayer(IN, V.land.x, V.land.y, 'up'); emit('map:changed', IN); changed();
}
export function openVaultChest(k) {
  const s = S_();
  if (s.chests.includes(k)) { notify('The chest is empty.'); return; }
  if (k === 'hoard' && !s.beaten) { notify(fightIn(IN) ? 'Not while the court is on its feet!' : 'The lid will not lift. Somewhere behind you, something breathes in.'); return; }
  s.chests.push(k); setDunes(); emit('sfx', 'chime');
  const got = haul(V.loot[k]);
  if (k === 'hoard') { s.token = true; emit('sfx', 'levelup'); }
  notify(k === 'hoard' ? `Gold, dust, and under it all: ${got}. And a brass token stamped with a coach: the driver will take you at any hour now, for nothing.` : `Bronze hinges give with a sigh: ${got}.`);
  changed();
}
export function openCache() {
  const s = S_();
  if (s.taken) { notify('The cache is empty. The wind will show another next week.'); return; }
  s.taken = true; setDunes(); emit('sfx', 'chime');
  notify(`A caravan's cache, laid bare by the wind: ${haul(any(D.cache))}.`); emit('dunes:found', { sure: true });
  changed();
}
export function rest() {
  const S = me();
  if (run.rested.has(mover())) { notify('The water is cool and very still.'); return; }
  run.rested.add(mover()); S.hp = S.maxHp;
  notify('You drink, and sit in the palm shade until nothing aches. It will do that once each time you come.');
  changed();
}

const mirrorAt = (id, x, y) => (id === OUT ? D.court : V).mirrors.findIndex(([a, b]) => a === x && b === y);
addInteraction(USE.landmark, ({ tx, ty, tile, mapId }) => {
  if (mapId !== OUT && mapId !== IN) return false;
  const i = mirrorAt(mapId, tx, ty);
  if (i >= 0) { turnMirror(mapId, i); return true; }
  switch (tile) {
    case TILE.sunGate: useGate(); return true;
    case TILE.beastSkull: useSkull(); return true;
    case TILE.rib: notify('A rib, smooth as a banister. The wind plays one low note in it.'); return true;
    case TILE.restStone: rest(); return true;
    case TILE.duneChest: case TILE.duneChestOpen: if (mapId === OUT) openCache(); else openVaultChest(CHEST_KEYS.find((k) => V.chests[k][0] === tx && V.chests[k][1] === ty)); return true;
    case TILE.sister: { const s = D.sisters.stones.find(({ at }) => at[0] === tx && at[1] === ty); emit('ui:message', mapId === IN ? { title: 'The arch', text: V.says } : { title: `${s.name[0].toUpperCase()}${s.name.slice(1)}`, text: s.text }); return true; }
    case TILE.sunEye: notify('A stone eye, shut. It looks as if it is waiting for the light.'); return true;
    case TILE.sunEyeLit: notify('The stone eye is open, and warm.'); return true;
    case TILE.sunWell: notify(mapId === OUT && !sunUp() ? 'A slot cut in the stone. No sun comes through it now.' : 'Sun pours through a slot in the stone, straight as a rule.'); return true;
    case TILE.vaultDoor: notify('A slab with no handle. A line cut in the floor runs from it to a stone eye.'); return true;
    default: return false;
  }
});
addPrompt(USE.landmark, ({ tile, mapId }) => (mapId !== OUT && mapId !== IN ? null : { [TILE.sunMirror]: 'Turn the mirror', [TILE.sunMirrorTurned]: 'Turn the mirror', [TILE.sunGate]: S_().gate ? 'Go down' : 'Look at the gate',
  [TILE.beastSkull]: has('ribs') ? 'Look' : 'Reach into the skull', [TILE.restStone]: 'Rest by the water', [TILE.duneChest]: 'Open the chest', [TILE.sister]: 'Read the stone' }[tile] || null));

addPlaceClock([OUT, IN], (dt, map) => {
  const s = S_(), F = fightIn(map);
  if (!s) return;
  run.t += dt;
  if (F && !alive(F.foes)) {
    if (F.waves.length) { wave(F); tellAll(map, 'More of them!'); }
    else { delete run.fights[map]; F.done(); }
  }
  if (map === IN) {
    if (!s.beaten && !fightIn(IN) && farmersOn(IN).some((f) => within(V.hall, ...tileOf(f)))) {
      tellAll(IN, 'Along the walls, one after another, the court of the sun gets to its feet.');
      fight(IN, V.hall, V.waves, D.vaultTough, () => { s.beaten = true; tellAll(IN, 'The court lies down again, all at once. The chest at the head of the hall clicks.'); emit('sfx', 'levelup'); changed(); });
    }
    return;
  }
  keepOut();
  if (dark() && !run.night) { run.night = true; out(D.night); tellAll(OUT, 'The heat goes out of the sand, and shapes stand up out of it. The dead walk the Dunes by night.'); }
  everyoneOn(OUT, () => {
    const at = tileOf(), k = Object.keys(D.places).find((p) => !s.found.includes(p) && within(D.places[p].rect, ...at));
    if (k) { s.found.push(k); emit('sfx', 'chime'); emit('gather', { skill: 'foraging', xp: 10 }); notify(`${D.places[k].name}. ${D.places[k].say}`); changed(); }
  });
});

// ---- drawing ----
const still = () => !motion.shake;   // the reduced-motion choice
addLayer(12, (c) => {
  const id = mapNow(), s = G.S?.dunes;
  if (!s) return;
  if (id === OUT) {
    for (const k of s.digs) drawDig(c, ...k.split(',').map(Number));
    if (sunUp()) drawBeam(c, courtBeam().pts, still() ? 0 : run.t);
  } else if (id === IN) drawBeam(c, vaultBeam().pts, still() ? 0 : run.t);
});
// 273: the palms stand among everyone, their crowns leaning in the wind, and turn see-through over whoever walks behind.
const palms = grid(OUT).flatMap((row, y) => row.flatMap((t, x) => (t === TILE.palm ? [[x, y]] : [])));
const behind = (x, y) => views().some(({ map, farmer: f }) => map === OUT && f.y < (y + 1) * T - 2 && f.y > y * T - 34 && Math.abs(f.x - x * T - 8) < 26);
// 277: a landmark standing with its foot at (X, Y): it casts a shadow, and turns see-through over whoever walks behind it.
export function mark(k, n, X, Y, caster, draw = (c) => drawMark(c, k, n, X, Y)) {
  return { y: Y, ...(caster && { shadow: casterOf(caster, X, Y) }), draw: (c) => {
    if (views().some(({ map, farmer: f }) => map === mapNow() && hides(k, n, X, Y, f.x, f.y))) c.globalAlpha = 0.55;
    draw(c, X, Y); c.globalAlpha = 1;
  } };
}
addEntities(() => (mapNow() !== OUT ? [] : [
  ...palms.map(([x, y]) => ({ y: (y + 1) * T - 2, shadow: casterOf('palm', x * T, y * T), draw: (c) => { const l = lean(x * T + 8); if (behind(x, y)) c.globalAlpha = 0.55; drawPalm(c, x, y, [shiftOf(l, 2), shiftOf(l, 1)]); c.globalAlpha = 1; } })),
  ...D.ribs.bones.flatMap((x, i) => [mark('ribs', i, x * T + 8, 30 * T - 2, 'rib'), mark('ribs', MARKS.ribs.each + i, x * T + 8, 36 * T - 2, 'rib')]),
  ...D.ribs.spine.map(([x, y], i) => mark('spine', i % MARKS.spine.count, x * T + 8, (y + 1) * T - 4)),
  mark('skull', has('ribs') ? 1 : 0, 6 * T, 34 * T - 2, 'skull'),
  ...D.sisters.stones.map(({ at: [x, y] }, i) => mark('sisters', i, x * T + 8, (y + 1) * T - 2, 'stele')),
  mark('rest', 0, D.rest[0] * T + 8, (D.rest[1] + 1) * T - 2, 'bench'),
  mark('gate', 0, D.gate.at[1][0] * T + 8, 20 * T - 2, null, (c, X, Y) => drawGate(c, X, Y, G.S.dunes.gate, G.S.dunes.discs)),
]));
// 277: old columns, wherever a map has them, but for the gate's own walls, which are in its picture.
const columnsOn = (id) => memoGrid(id, 'columns', (g) => (g || []).flatMap((row, y) => row.flatMap((t, x) => (t === TILE.duneRuin && !(id === OUT && within(D.gate.walls, x, y)) ? [[x, y]] : []))).map(([x, y], i) => [x, y, columnOf(i, id !== OUT)]));
addEntities(() => columnsOn(mapNow()).map(([x, y, n]) => mark('ruins', n, x * T + 8, (y + 1) * T - 2, 'column')));
addLayer(60, (c) => { if (mapNow() === OUT) drawBlown(c, MAPS[OUT].grid[0].length, MAPS[OUT].grid.length, still() ? 0 : run.t); });
// In the vault the beam lights what it passes, and each eye it has opened.
addLight(({ mapId }) => {
  if (mapId !== IN || !G.S?.dunes) return null;
  const at = ([x, y], r) => ({ x: x * T + 8, y: y * T + 8, r: r * T, cut: 0.85, flick: 0.03, rate: 2, glow: { rgb: '255,220,130', a: 0.25, r: r * T * 0.7 } });
  return [...vaultBeam().pts.map((p) => at(p, 3.2)), ...S_().eyes.map((k) => at(V.eyes[k], 3))];
});
