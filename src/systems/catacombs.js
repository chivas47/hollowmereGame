// 97c: the crypt key in three pieces, Mournfield's north tomb and the chapel catacombs (data/catacombs.js).
// Saved in G.S.dusk: key (the key whole), door (the chapel door unlocked), blade (taken), pieces (the pieces found),
// barrowChest (the north tomb's chest opened), cata { sconces (lit, by index), levers, brazier, gallery (braced),
// waves, boss } (each step of the catacombs solved). What is under way (a fight, levers half pulled, floor falling)
// is not saved: leaving the map, or fainting, starts that step again.
import { G, mapNow, me } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit, changed, notify, retile } from '../core/events.js';
import { addInteraction, addLayer, addDark, addLight } from '../core/registry.js';
import { sceneDue } from '../data/bossScenes.js';   // 319
import { USE } from '../data/useOrder.js';
import { MAPS, SOLID } from '../data/maps.js';
import { WEAPONS } from '../data/weapons.js';
import { venueMap } from '../data/venues.js';
import { CRYPT, CHEST, CHEST_OPEN, CRYPT_DOOR, CRYPT_DOOR_OPEN, SARCOPHAGUS, SARCOPHAGUS_OPEN } from '../data/duskmarch.js';
import { PIECES, PIECE_KEYS, STONE, TOUGH, BARROW, CATA, GATES, SCONCES, GATE, GATE_OPEN, SCONCE, SCONCE_LIT, LEVER, LEVER_DOWN,
  PLAQUE, SPIKES, CRUMBLE, PIT, BRAZIER, BRAZIER_LIT, BIER, BIER_EMPTY, cataZone, barrowRoom, spikeUp, OSSUARY_DARK, DARK, COFFIN_OPEN, LAMP, LAMP_LIT, LOOSE, seals } from '../data/catacombs.js';
import { freshYard, cleanYard } from '../data/mournfield.js';   // 204
import { COFFIN } from '../data/duskmarch.js';
import { nicheAt, drawStair } from '../render/crypts.js';
import { memoGrid } from '../core/tilekey.js';
import { freshBriar, cleanBriar } from '../data/briarwild.js';   // 203
import { placePlayer, rewrite, farmersOn, mover } from './world.js';
import { everyoneOn, addPlaceClock, visitOver, tellAll, clearGate } from './partner.js';
import { giveFind } from './gear.js';
import { spawnAt, slimes, spawnBoss, riseOn, clearCreatures } from './monsters.js';
import { addItem } from './quality.js';
import { hurtPlayer } from './health.js';
import { burst } from './animation.js';
import { drawSpikes, drawGallery, drawSeals } from '../render/catacombs.js';
import { SHAPES } from '../data/lighting.js';
import { TILE } from '../data/tiles.js';
import { amounts } from '../data/items.js';   // 420

export const freshDusk = () => ({ key: false, door: false, blade: false, pieces: [], barrowChest: false,
  cata: { sconces: [], levers: false, brazier: false, gallery: false, waves: false, boss: false }, briar: freshBriar(), yard: freshYard() });
const D = () => G.S.dusk;
const C = () => G.S.dusk.cata;

// Tiles as the maps were built, so they can be put back (cracked floor, spike plates).
const CRUMBLES = MAPS.crypt.grid.flatMap((row, y) => row.flatMap((t, x) => (t === CRUMBLE ? [`${x},${y}`] : [])));
const PLATES = MAPS.crypt.grid.flatMap((row, y) => row.flatMap((t, x) => (t === SPIKES ? [[x, y]] : [])));

// 204: the coffins with someone in them, by map: they burst open as you come near.
const COFFINS = { barrow: BARROW.rooms, crypt: CATA.zones };
for (const [map, list] of Object.entries(COFFINS)) COFFINS[map] = list.flatMap((z) => z.dead.filter(([, x, y]) => MAPS[map].grid[y][x] === COFFIN).map(([, x, y]) => [x, y]));
export const BURST_AT = 3.2;   // tiles
// The great gate stands open once its three seals are broken (or the choir past it was won before 204), the bier's
// chamber once its lamps burned together (or its piece is long since taken).
export const greatOpen = () => C().waves || seals(C()).every(([, broken]) => broken);
export const bierOpen = () => D().yard.lamps || D().pieces.includes('barrow') || D().key;

// What is under way, never saved. 452: kept for each place while anyone is in it; warmed: who has rested at the brazier.
export const run = { t: 0, live: new Set(), zones: new Set(), fight: null, wave: 0, foes: [], next: 0, pulled: [], cracking: new Map(), fallen: new Set(),
  guard: null, guardBeaten: false, warmed: new Set(), boss: null, burst: new Set(), lamps: new Map() };
const PLACES = {
  gloamwood() { Object.assign(run, { guard: null, guardBeaten: false }); },
  barrow() { run.lamps.clear(); },
  crypt() { callOff(); run.pulled = []; run.warmed.clear(); run.cracking.clear(); run.fallen.clear(); },
};
const callOff = () => Object.assign(run, { fight: null, wave: 0, foes: [], next: 0, boss: null });
function resetRun(map) {
  PLACES[map](); run.live.delete(map);
  for (const set of [run.zones, run.burst]) for (const k of set) if (k.startsWith(`${map}:`)) set.delete(k);
}
const resetAll = () => Object.keys(PLACES).forEach(resetRun);

// Every tile that shows a step: the chest, the doors, the tomb's chest and bier, the catacombs' sconces, levers,
// gates, brazier, cracked floor and sarcophagus.
export function setPieces() { rewrite(['tangle', 'mournfield', 'barrow', 'crypt'], layPieces); }
function layPieces() {
  const d = D(), c = d.cata, set = (map, x, y, t) => { MAPS[map].grid[y][x] = t; };
  set('tangle', CRYPT.chest.x, CRYPT.chest.y, CHEST_OPEN);   // 203: what it held is in the Briarwild
  set('mournfield', CRYPT.door.x, CRYPT.door.y, d.door ? CRYPT_DOOR_OPEN : CRYPT_DOOR);
  set('mournfield', BARROW.door.x, BARROW.door.y, CRYPT_DOOR_OPEN);   // the north tomb stands open
  set('barrow', BARROW.chest.x, BARROW.chest.y, d.barrowChest ? CHEST_OPEN : CHEST);
  set('barrow', BARROW.bier.x, BARROW.bier.y, d.pieces.includes('barrow') ? BIER_EMPTY : BIER);
  SCONCES.forEach(([x, y], i) => set('crypt', x, y, c.sconces.includes(i) ? SCONCE_LIT : SCONCE));
  CATA.levers.forEach((l) => set('crypt', l.x, l.y, c.levers || run.pulled.includes(l.mark) ? LEVER_DOWN : LEVER));
  set('crypt', CATA.brazier.x, CATA.brazier.y, c.brazier ? BRAZIER_LIT : BRAZIER);
  set('crypt', CATA.sarcophagus.x, CATA.sarcophagus.y, d.blade ? SARCOPHAGUS_OPEN : SARCOPHAGUS);
  const gate = (id, open, raised = GATE_OPEN) => GATES[id].forEach(([x, y]) => set('crypt', x, y, open ? raised : GATE));
  gate('sealedIn', greatOpen() && run.fight !== 'waves');
  gate('sealedOut', c.waves && !run.fight);
  gate('back', c.boss);
  // 204: the north tomb's lamps and gate, the coffins burst this visit, the loose niche and the chest past it
  BARROW.lamps.forEach(([x, y], i) => set('barrow', x, y, bierOpen() || run.lamps.has(i) ? LAMP_LIT : LAMP));
  for (const [x, y] of BARROW.gate) set('barrow', x, y, bierOpen() ? GATE_OPEN : GATE);
  for (const [map, list] of Object.entries(COFFINS)) for (const [x, y] of list) set(map, x, y, run.burst.has(`${map}:${x},${y}`) ? COFFIN_OPEN : COFFIN);
  set('crypt', CATA.loose.x, CATA.loose.y, d.yard.loose ? TILE.caveFloor : LOOSE);
  set('crypt', CATA.hoard.x, CATA.hoard.y, d.yard.hoard ? CHEST_OPEN : CHEST);
  for (const k of CRUMBLES) { const [x, y] = k.split(',').map(Number); set('crypt', x, y, c.gallery ? TILE.caveFloor : run.fallen.has(k) ? PIT : CRUMBLE); }
}
on('game:loaded', () => {
  const S = me(), f = freshDusk();
  S.dusk = { ...f, ...(S.dusk || {}), cata: { ...f.cata, ...(S.dusk?.cata || {}) }, briar: cleanBriar(S.dusk?.briar), yard: cleanYard(S.dusk?.yard) };
  resetAll(); setPieces();
});
on('game:reset', () => { if (G.S?.dusk) { resetAll(); setPieces(); } });

// ---- helpers ----
export const tileOf = (who = me()) => [Math.floor(who.x / T), Math.floor(who.y / T)];
// The open tile nearest (x, y) on the map that is not solid, not an exit, not a trap; and, if given, at least `away`
// tiles from every farmer there.
function openNear(map, x, y, away = 0) {
  const g = MAPS[map].grid, there = farmersOn(map).map(tileOf), ok = (a, b) => { const t = g[b]?.[a]; return t !== undefined && !SOLID.has(t) && t !== TILE.exit && t !== CRUMBLE && t !== SPIKES && there.every(([px, py]) => Math.hypot(a - px, b - py) >= away); };
  for (let rad = 0; rad < 8; rad++) for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) === rad && ok(x + dx, y + dy)) return [x + dx, y + dy];
  }
  return [x, y];
}
// Creatures at set spots, made tougher underground (tough: false, or { hp, dmg } of a place's own,
// with the floor strength of kinds from the mines: 276).
export function raise(map, list, tough = true) {
  const made = spawnAt(map, list.map(([kind, x, y]) => { const [a, b] = openNear(map, x, y, 2); return { kind, x: a, y: b, floor: tough?.floor }; }));
  const k = tough === true ? TOUGH : tough;
  if (k) for (const m of made) { m.hp = Math.ceil(m.hp * k.hp); m.dmg = Math.round(m.dmg * k.dmg); }
  return made;
}
// `n` creatures of weighted `kinds` in a ring round (x, y), out to `r` tiles.
function ring(map, x, y, kinds, n, r) {
  const list = [], total = kinds.reduce((a, [, w]) => a + w, 0);
  for (let i = 0; i < n; i++) {
    let t = Math.random() * total, kind = kinds[0][0];
    for (const [k, w] of kinds) if ((t -= w) < 0) { kind = k; break; }
    const a = (i / n) * Math.PI * 2, d = 2 + Math.random() * (r - 2);
    list.push([kind, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d)]);
  }
  return list;
}
export const alive = (foes) => foes.some((m) => slimes.includes(m));

// ---- the three pieces ----
export function claim(k) {
  const d = D();
  if (d.pieces.includes(k)) return;
  d.pieces.push(k); setPieces(); emit('sfx', 'chime');
  const left = PIECE_KEYS.filter((p) => !d.pieces.includes(p));
  notify(left.length
    ? `You found ${PIECES[k].name} of an old iron key, stamped with a chapel. ${d.pieces.length} of 3. Still missing: ${left.map((p) => `${PIECES[p].name} (${PIECES[p].where})`).join('; ')}.`
    : `You found ${PIECES[k].name}. All three pieces of the chapel key! Corvin at the Anvil in town could make them one key again.`);
  changed();
}
// The Tangle's old chest, broken open: its piece was dragged off into the Briarwild (203, systems/briarwild.js).
export function openChest() {
  notify(D().pieces.includes('tangle') || D().key ? 'The old chest is empty.'
    : 'The old chest is smashed in and empty. Hoof prints as wide as your hand, and a trail of torn briar, lead off to the west.');
}
// Gloamwood's mossy stone: fast in the ground by day; after dark the dead come up round it.
export function tryStone() {
  const d = D(), S = me();
  if (d.pieces.includes('gloam') || d.key) { notify('Moss, and a hollow under the stone where something lay.'); return; }
  if (S.time < STONE.from) { notify('Something glints under the mossy stone, but it is fast in the ground. Old tales say this stone lets go only after dark.'); return; }
  if (run.guard && alive(run.guard)) { notify('The dead stand between you and the stone.'); return; }
  if (!run.guardBeaten && !run.guard) {
    const [x, y] = STONE.tiles[0];
    run.guard = raise('gloamwood', ring('gloamwood', x, y + 1, STONE.kinds, STONE.n, STONE.r), false);
    emit('sfx', 'hurt');
    notify('The stone rocks loose, and the ground round it splits. The dead climb out to guard it!');
    return;
  }
  claim('gloam');
}
// Corvin puts the three back together, in the Anvil (not over the phone).
on('ui:smithy', () => {
  const d = G.S?.dusk;
  if (!d || d.key || d.pieces.length < PIECE_KEYS.length || mapNow() !== venueMap('smithy')) return;
  d.key = true; emit('sfx', 'levelup');
  notify('Corvin turns the three pieces over in his hands. "Chapel iron, this. Old." A few blows at the forge and they are one key again: the chapel crypt key.');
  changed();
});

// ---- doors ----
export function useCryptDoor() {
  const d = D();
  if (!d.door) {
    if (!d.key) {
      const n = d.pieces.length;
      notify(n ? `The crypt door is locked. You have ${n} of the 3 pieces of its key; Corvin at the Anvil could join them once you have them all.`
        : 'The crypt door is locked. Its keyhole is green with age. They say the sexton\'s key was broken in three and lost across the Duskmarch: the Briarwild past the Tangle, Gloamwood, and the north tomb.');
      return;
    }
    d.door = true; setPieces();
    notify('The old key turns, grinding. The crypt door swings open.');
  }
  emit('sfx', 'door');
  const at = C().brazier ? CATA.camp : CATA.land;
  if (C().brazier) notify('You make your way down through the dark to the brazier you lit.');
  placePlayer('crypt', at.x, at.y, 'up');
  emit('map:changed', 'crypt');
}
export function useBarrowDoor() {
  emit('sfx', 'door');
  placePlayer('barrow', BARROW.land.x, BARROW.land.y, 'up');
  emit('map:changed', 'barrow');
}

// ---- the north tomb ----
export function openBarrowChest() {
  const d = D();
  if (d.barrowChest) { notify('The chest is empty.'); return; }
  d.barrowChest = true; setPieces(); emit('sfx', 'chime');
  for (const [k, n] of Object.entries(BARROW.loot)) addItem(k, n);
  notify(`Grave goods: ${amounts(BARROW.loot)}.`);
  changed();
}
// Three grave lamps, each burning BARROW.burn seconds: all alight at once raise the bier's gate, for good.
export function lightLamp(i) {
  if (bierOpen()) { notify('The grave lamp burns, though nobody tends it.'); return; }
  run.lamps.set(i, BARROW.burn); emit('sfx', 'chime');
  if (run.lamps.size >= BARROW.lamps.length) {
    D().yard.lamps = true; run.lamps.clear(); setPieces(); emit('sfx', 'levelup');
    notify('Three lamps, three families, all alight. In the middle of the tomb an iron gate grinds up.');
  } else { setPieces(); notify(`The grave lamp catches. Its oil is nearly gone: it will not last long. ${run.lamps.size} of ${BARROW.lamps.length} burn.`); }
  changed();
}
const haul = (loot) => {
  for (const [k, n] of Object.entries(loot)) addItem(k, n);
  return amounts(loot);
};
export function pushLoose() {
  if (D().yard.loose) return;
  D().yard.loose = true; setPieces(); emit('sfx', 'pick');
  notify('Nobody was ever laid in this niche. You put your shoulder to the back of it, and the slab falls away into the dark. Below, water.');
  changed();
}
export function openHoard() {
  if (D().yard.hoard) { notify('The chest is empty.'); return; }
  D().yard.hoard = true; setPieces(); emit('sfx', 'chime');
  notify(`What the monks hid from the flood: ${haul(CATA.loot)}.`);
  changed();
}
export function takeBier() {
  if (D().pieces.includes('barrow') || D().key) { notify('An empty stone bier.'); return; }
  claim('barrow');
}

// ---- the catacombs ----
const sealSaid = (what) => { const left = seals(C()).filter(([, b]) => !b).length; return `${what} ${left ? `A seal cracks on the great gate at the head of the nave. ${left} left.` : 'The last seal breaks, and at the head of the nave the great gate rises.'}`; };
export function lightSconce(x, y) {
  const c = C(), i = SCONCES.findIndex(([a, b]) => a === x && b === y);
  if (i < 0 || c.sconces.includes(i)) return;
  c.sconces.push(i); setPieces(); emit('sfx', 'chime');
  notify(c.sconces.length >= SCONCES.length ? sealSaid('The last sconce catches, and the bones round you settle.') : `The sconce catches. ${c.sconces.length} of ${SCONCES.length} burn.`);
  changed();
}
export function pullLever(mark) {
  const c = C();
  if (c.levers) { notify('The levers are locked down.'); return; }
  if (run.pulled.includes(mark)) { notify('That lever is already down.'); return; }
  run.pulled.push(mark); emit('sfx', 'pick');
  const i = run.pulled.length - 1;
  if (CATA.order[i] !== mark) {
    run.pulled = []; setPieces();
    raise('crypt', Array.from({ length: CATA.wrong }, (_, k) => { const [x, y] = tileOf(); return ['rattler', x + (k ? 3 : -3), y + 2]; }));
    notify('Clank. Every lever snaps back up, and the dead climb out of the floor.');
    return;
  }
  if (run.pulled.length === CATA.order.length) {
    c.levers = true; setPieces(); emit('sfx', 'levelup');
    notify(sealSaid('The last lever thunks down, and the broken bell gives one low note.'));
    changed();
    return;
  }
  setPieces();
}
export function useBrazier() {
  const c = C(), S = me();
  if (!c.brazier) { c.brazier = true; setPieces(); emit('sfx', 'chime'); notify('The brazier catches and roars up. Its warmth mends you. From now on, the chapel door will bring you down to it.'); }
  else if (run.warmed.has(mover())) { notify('The brazier burns steadily.'); return; }
  else notify('You warm yourself at the brazier. It mends you.');
  run.warmed.add(mover()); S.hp = S.maxHp; changed();
}
export function openSarcophagus() {
  const d = D();
  if (d.blade) { notify('The great sarcophagus lies open and empty.'); return; }
  if (!d.cata.boss) { notify('The lid will not move while its warden walks.'); return; }
  d.blade = true; setPieces(); emit('sfx', 'levelup');
  giveFind(CATA.blade, 'Beneath the lid, on the bones of the old gravewarden, you found');
  notify(`The ${WEAPONS[CATA.blade].name.toLowerCase()} strikes the dead twice as hard.`);
  changed();
}

const SEAL_SAYS = { ossuary: 'a SKULL (west)', levers: 'a BELL (east)', gallery: 'a BROKEN FLOOR (north-east)' };
const greatSays = () => `The great gate is held by three seals of black wax. Unbroken: ${seals(C()).filter(([, b]) => !b).map(([k]) => SEAL_SAYS[k]).join(', ')}.`;
addInteraction(USE.landmark, ({ tx, ty, mapId }) => {
  const t = MAPS[mapId]?.grid[ty]?.[tx];
  if (mapId === 'tangle' && (t === CHEST || t === CHEST_OPEN) && tx === CRYPT.chest.x && ty === CRYPT.chest.y) { openChest(); return true; }
  if (mapId === 'gloamwood' && STONE.tiles.some(([x, y]) => x === tx && y === ty)) { tryStone(); return true; }
  if (mapId === 'mournfield' && tx === CRYPT.door.x && ty === CRYPT.door.y) { useCryptDoor(); return true; }
  if (mapId === 'mournfield' && tx === BARROW.door.x && ty === BARROW.door.y) { useBarrowDoor(); return true; }
  if (mapId === 'barrow' && (t === CHEST || t === CHEST_OPEN)) { openBarrowChest(); return true; }
  if (mapId === 'barrow' && (t === LAMP || t === LAMP_LIT)) { lightLamp(BARROW.lamps.findIndex(([x, y]) => x === tx && y === ty)); return true; }
  if (mapId === 'barrow' && t === GATE) { notify('An iron gate, and three lamps carved over it, all alight. Yours to do, then.'); return true; }
  if (mapId === 'barrow' && (t === BIER || t === BIER_EMPTY)) { takeBier(); return true; }
  if (mapId !== 'crypt') return false;
  if (t === SCONCE) { lightSconce(tx, ty); return true; }
  if (t === SCONCE_LIT) { notify('The sconce burns.'); return true; }
  if (t === LEVER || t === LEVER_DOWN) { const l = CATA.levers.find((v) => v.x === tx && v.y === ty); notify(`A lever under a carved ${l.mark}.`); pullLever(l.mark); return true; }
  if (t === PLAQUE) { notify(CATA.verse); return true; }
  if (t === BRAZIER || t === BRAZIER_LIT) { useBrazier(); return true; }
  if (t === SARCOPHAGUS || t === SARCOPHAGUS_OPEN) { openSarcophagus(); return true; }
  if (t === LOOSE) { pushLoose(); return true; }
  if (t === CHEST || t === CHEST_OPEN) { openHoard(); return true; }
  const keeper = CATA.keepers.find(({ tomb: [x, y] }) => ty === y && (tx === x || tx === x + 1));
  if (keeper) { notify(keeper.text); return true; }
  if (t === GATE && ty === GATES.sealedIn[0][1] && !run.fight) { notify(greatSays()); return true; }
  if (t === GATE) { notify('An iron gate, rusted fast. It will rise for something, not for you.'); return true; }
  return false;
});

// Each visit starts over: the rooms' dead, a fight under way, levers half pulled, fallen floor.
on('map:changed', (id) => {
  if (!G.S?.dusk) return;
  if (id === 'crypt') run.warmed.delete(mover());
  const over = Object.keys(PLACES).filter((map) => (map === id || run.live.has(map)) && visitOver(map, id));
  over.forEach(resetRun);
  if (over.length) setPieces();
});
on('day:start', () => { if (G.S?.dusk) { resetAll(); setPieces(); } });

// Walking into a room or zone brings up its dead; the sealed hall and the warden's chamber shut behind you.
function fall() {
  const S = me(), b = CATA.gallery.back;
  placePlayer('crypt', b.x, b.y, 'down');
  emit('sfx', 'hurt');
  notify('The floor gives way! You climb out of the pit, back where the gallery began.');
  hurtPlayer(CATA.gallery.dmg, S.x, S.y - 8, { type: 'environmental' });
}
function startWave() {
  run.foes = raise('crypt', CATA.waves[run.wave]);
  tellAll('crypt', run.wave === 0 ? 'The gates slam shut behind you. The dead come up out of the floor!' : run.wave === CATA.waves.length - 1 ? 'The last of them rise!' : 'More of them rise!');
}
function startBoss() {
  const B = CATA.boss, m = spawnBoss('crypt', B.kind, B.x, B.y);   // v347: its stats, calls and rage are its creature entry's
  run.boss = m; run.foes = [m];
  emit('sfx', 'hurt');
  if (!sceneDue(me(), B.kind)) tellAll('crypt', 'The gate drops behind you. Something huge rises from beside the sarcophagus: the Gravewarden!');
}
// 204: walking into a place raises those who lie loose in it; the ones in coffins wait until you are close.
const near = (x, y) => farmersOn(me().map).some((f) => Math.hypot(f.x / T - 0.5 - x, f.y / T - 0.5 - y) < BURST_AT);
function wake(map, z) {
  const here = `${map}:${z.id}`, lying = (x, y) => COFFINS[map].some(([a, b]) => a === x && b === y);
  if (!run.zones.has(here)) { run.zones.add(here); const loose = z.dead.filter(([, x, y]) => !lying(x, y)); if (loose.length) raise(map, loose); }
  for (const d of z.dead) {
    const [, x, y] = d, k = `${map}:${x},${y}`;
    if (!lying(x, y) || run.burst.has(k) || !near(x, y)) continue;
    run.burst.add(k); MAPS[map].grid[y][x] = COFFIN_OPEN; retile(map, [[x, y]]); emit('sfx', 'hurt');
    burst(x * T + 8, y * T + 8, ['#6e4e36', '#94704e', '#3a281c', '#c8bb98'], 14, { speed: 60, up: 50, size: 2, life: 0.5, gravity: 180, shrink: true });
    raise(map, [d]);
  }
}
function burnDown(dt) {
  let out = 0;
  for (const [i, t] of run.lamps) { if (t - dt > 0) run.lamps.set(i, t - dt); else { run.lamps.delete(i); out++; } }
  if (out) { setPieces(); tellAll('barrow', run.lamps.size ? 'Behind you, a grave lamp gutters and goes out.' : 'The last of the grave lamps goes out.'); }
}
addPlaceClock('gloamwood', () => {
  run.live.add('gloamwood');
  // the stone's guard, once beaten
  if (run.guard && !alive(run.guard)) { run.guard = null; run.guardBeaten = true; tellAll('gloamwood', 'The last of the dead crumbles. The stone lies loose.'); }
});
addPlaceClock('barrow', (dt) => {
  run.live.add('barrow');
  everyoneOn('barrow', () => { const room = barrowRoom(...tileOf()); if (room) wake('barrow', BARROW.rooms.find((r) => r.id === room)); });
  burnDown(dt);
});
addPlaceClock('crypt', (dt) => {
  run.live.add('crypt'); run.t += dt;
  everyoneOn('crypt', () => {
    const S = me(), [x, y] = tileOf(), zone = cataZone(x, y);
    if (zone) wake('crypt', CATA.zones.find((z) => z.id === zone));
    if (MAPS.crypt.grid[y]?.[x] === SPIKES && spikeUp(x, run.t)) hurtPlayer(CATA.spikes.dmg, S.x + 8, S.y, { type: 'environmental' });
  });
  if (!C().gallery) gallery(dt);
  fights();
});
// The gallery's cracked floor: it gives under whoever steps on it, and mends once someone has gone through.
function gallery(dt) {
  const c = C(), here = () => farmersOn('crypt').map((f) => tileOf(f)), [x0, y0, x1, y1] = CATA.gallery.end, gone = new Set();
  for (const [x, y] of here()) if (MAPS.crypt.grid[y]?.[x] === CRUMBLE && !run.cracking.has(`${x},${y}`)) run.cracking.set(`${x},${y}`, CATA.gallery.fall);
  for (const [key, t] of run.cracking) {
    if (t - dt > 0) { run.cracking.set(key, t - dt); continue; }
    run.cracking.delete(key); run.fallen.add(key); gone.add(key);
    const [a, b] = key.split(',').map(Number); MAPS.crypt.grid[b][a] = PIT; retile('crypt', [[a, b]]);   // 343: the pit is painted anew round it
  }
  if (here().some((at) => gone.has(at.join()))) {
    run.cracking.clear(); run.fallen.clear(); setPieces();
    everyoneOn('crypt', () => { if (gone.has(tileOf().join())) fall(); });
    return;
  }
  if (!here().some(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) return;
  c.gallery = true; run.cracking.clear(); run.fallen.clear(); setPieces(); emit('sfx', 'chime');
  tellAll('crypt', sealSaid('Old timber braces drop into place under the cracked floor behind you. It will hold now.'));
  changed();
}
// The ground each fight is shut in with, between its gates.
const [CHOIR, APSE] = [GATES.sealedIn[0][1], GATES.sealedOut[0][1]];
const SHUT = { waves: ([x, y]) => y > APSE && y < CHOIR && x > 30 && x < 54, boss: ([, y]) => y < APSE };
function shut(fight, by) {
  run.fight = fight; run.wave = 0;
  clearGate('crypt', [...GATES.sealedIn, ...GATES.sealedOut], by); setPieces();
}
function fights() {
  const c = C(), there = farmersOn('crypt'), first = (id, y) => there.find((f) => cataZone(...tileOf(f)) === id && tileOf(f)[1] <= y);
  // 452: everyone in it was carried out, while the other farmer is still down here: the gates rise, and it can be tried again
  if (run.fight && !there.some((f) => SHUT[run.fight](tileOf(f)))) {
    const inside = SHUT[run.fight]; clearCreatures('crypt', (m) => inside(tileOf(m)));
    callOff(); setPieces(); tellAll('crypt', 'Beyond the gate it goes quiet, and the iron grinds up again.');
  }
  const choir = !c.waves && !run.fight && first('sealed', 29), apse = !c.boss && !run.fight && first('warden', 12);
  if (choir) { shut('waves', choir); startWave(); }
  if (run.fight === 'waves' && !alive(run.foes)) {
    if (!run.next) run.next = run.t + 1.5;
    else if (run.t >= run.next) {
      run.next = 0; run.wave++;
      if (run.wave < CATA.waves.length) startWave();
      else { c.waves = true; callOff(); setPieces(); emit('sfx', 'levelup'); tellAll('crypt', 'The last of the dead falls. Both gates rise.'); changed(); }
    }
  }
  // the warden's chamber
  if (apse && !run.fight) { shut('boss', apse); startBoss(); }
  if (run.fight === 'boss' && !slimes.includes(run.boss)) {
    c.boss = true; callOff(); setPieces(); emit('sfx', 'levelup');
    tellAll('crypt', 'The Gravewarden falls apart in a clatter of old bones. The sarcophagus lid shifts, and a gate opens on a stair up, to the east.');
    changed();
  }
}
// v347: the dead a boss calls rise as the catacombs' own do (on open floor, tougher underground), and it is said.
for (const map of ['crypt', 'barrow']) riseOn(map, (mp, list) => raise(mp, list));

// The catacombs' look: the ossuary's dark, lit sconces and the brazier, spikes, fallen floor, the warden's bar.
const STAIRS = { mournfield: [[7, 5, 0], [24, 18, -1]], barrow: [[BARROW.up.x, BARROW.up.y, -1], [BARROW.out.x, BARROW.out.y, 0]], crypt: [[CATA.up.x, CATA.up.y, 1], [CATA.out.x, CATA.out.y, 0]] };   // 204
addLayer(9, (c) => {
  for (const [x, y, side] of STAIRS[mapNow()] || []) drawStair(c, x, y, side);
  if (mapNow() !== 'crypt') return;
  if (!greatOpen()) drawSeals(c, GATES.sealedIn, seals(C()).map(([, b]) => b));
  drawSpikes(c, PLATES, (x) => spikeUp(x, run.t));
  if (run.cracking.size) drawGallery(c, run.cracking, run.t);
});
const litSconces = () => SCONCES.filter((_, i) => C().sconces.includes(i));
// Both crypts are dark (data/catacombs.js DARK), the ossuary darker; lifted round you, and by whatever burns: candle
// stands, candles in the niches, lit lamps, sconces and the brazier.
const litLamps = () => (bierOpen() ? BARROW.lamps : BARROW.lamps.filter((_, i) => run.lamps.has(i)));
const O = OSSUARY_DARK, OSSUARY = CATA.zones.find((z) => z.id === 'ossuary').rect, IN = { crypt: 1, barrow: 1 };
addDark(({ mapId }) => (!IN[mapId] ? null : [{ rgb: DARK.rgb, alpha: DARK.alpha }, ...(mapId === 'crypt' ? [{ rgb: O.rgb, alpha: O.alpha, rect: OSSUARY }] : [])]));
const flame = (x, y, { r, cut }, a = 0.3) => ({ x, y, r: r * T, cut, shape: SHAPES.sconce, flick: 0.12, rate: 7, ph: (x * 0.7 + y * 0.3) % 6.283,
  glow: { rgb: O.sconce.glow.rgb, a, r: r * T * 0.7, shape: SHAPES.linear }, walls: true, fixed: true });
const wallAt = (g, x, y) => g[y]?.[x] === TILE.caveWall;
const candles = (mapId) => memoGrid(mapId, 'candles', (g) => [
  ...(MAPS[mapId].pieces || []).filter((p) => p.kind === 'candles').map((p) => flame(p.x * T + 8, p.y * T + 6, DARK.candles)),
  ...g.flatMap((row, y) => row.flatMap((t, x) => (t === TILE.caveWall && !wallAt(g, x, y + 1) && wallAt(g, x, y - 1) && g[y + 1]?.[x] !== undefined
    && [0, 1].some((s) => nicheAt(x, y, s) === 'candle') ? [flame(x * T + 8, y * T + 20, DARK.niche, 0.22)] : []))),
  ...(STAIRS[mapId] || []).map(([x, y]) => ({ x: x * T + 8, y: y * T + 8, r: DARK.stair.r * T, cut: DARK.stair.cut, shape: SHAPES.sconce, glow: { rgb: '170,190,230', a: 0.16, r: DARK.stair.r * T * 0.7 }, walls: true, fixed: true })),
]);
addLight(({ mapId, viewer }) => {
  if (!IN[mapId]) return null;
  const out = [...candles(mapId), { x: viewer.x, y: viewer.y - 6, r: DARK.you.r * T, cut: DARK.you.cut, shape: SHAPES.sconce }];
  if (mapId === 'barrow') { for (const [x, y] of litLamps()) out.push(flame(x * T + 8, y * T + 6, DARK.lamp)); return out; }
  for (const [x, y] of litSconces()) out.push({ x: x * T + 8, y: y * T + 10, r: O.sconce.r * T, cut: 1, shape: SHAPES.sconce, wobble: O.sconce.wobble,
    glow: { rgb: O.sconce.glow.rgb, a: O.sconce.glow.a, r: O.sconce.r * T * O.sconce.glow.r, shape: SHAPES.linear }, walls: true, fixed: true });
  if (C().brazier) out.push(flame(CATA.brazier.x * T + 8, CATA.brazier.y * T + 6, DARK.brazier));
  return out;
});
