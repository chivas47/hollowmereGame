// v129: the second farmer (data/partner.js). G.P2 is null until a second controller presses A (ui/gamepad.js
// calls join and steers with partnerKeys). They walk the same map with your collision rules, are drawn like
// you in their own look, and are set down beside you whenever you change map.
// v130: partnerUse() runs the same Use as yours (systems/interact.js) as them, so every tool and talk works for them
// without a second copy. 178: as them means me() (core/game.js) is them for that moment: their place, facing, slot,
// stats and swing, read and written where they live (G.P2, G.S.partner); nothing is swapped into G.S. A door they
// open takes you both. Their energy is saved in G.S.partner.
// v131: their Use prompt (partnerPrompt, ui/prompt.js) and energy bar (ui/hud.js); your bed ends the day for both
// (they wake beside you, rested as you are: map:changed and day:start below).
// v137: not on a phone (onPhone below): their A shows a note instead of joining.
// v138 (item 73c): they carry their own map (G.P2.map), walk and use against it, and only follow you while
// PARTNER.tethered (until split screen, item 73e).
// v140 (item 73e): untethered. They take map exits and doors alone; in the mine whoever changes floor brings the
// other along (one floor at a time, Nuno's 73a call), and whoever comes in joins the other's floor (449, systems/mine.js); each morning they wake beside you.
// v142 (item 73g): saved (G.S.partner): their look, picked the first time they join on a farm, where they stood
// and their hotbar slot, so they come back there; their own bed in the farmhouse (placeBed). The day ends when
// both are in bed (bedtime(), and their Use at a bed), moving gets either of you up again, and if they leave
// while you wait in bed the night comes at once. Passing out at 2 am still takes you both home.
// v134: they fish too (systems/fishing.js); 450: with their own line (G.P2.fishing), which holds them still and draws from
// their rod, and their own seat (systems/seats.js). 447: their own outfit, from the wardrobe you share.
// v136: they ride the horse too (systems/stable.js), when you are not on it.
// v332 (roadmap 116a): their own skills and professions (Stardew co-op; Nuno). OWN_STATS (core/game.js) live in
// G.S.partner: they are theirs with their place for their Use (asPartner), and alone (asPartnerStats) for what
// happens to them outside it: the morning, loading, a monster's hit, their fishing line. Every system that reads
// me().skills or me().professions (bonus items, tool energy, the catch bar, prices) so works for them unchanged.
// Gold, the bag, tools, books and mastery stay shared (73a).
import { SANITY } from '../data/sanity.js';
import { G, mapNow, me, actAs, OWN_STATS } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, notify, changed, emit, holdChanges } from '../core/events.js';
import { addUpdater, addWorldUpdater, addEntities } from '../core/registry.js';
import { PARTNER } from '../data/partner.js';
import { HOTBAR, slotKind } from '../data/hotbar.js';
import { drawPerson, drawRider, drawSeatedPerson, drawInBed, bedDepth } from '../render/sprites.js';
import { drawRidden } from '../render/beasts.js';
import { pace, stride } from './pace.js';   // 454
import { grips } from './ice.js';
import { drawCarried, drawRod, drawRodCarried, handPoint, heldAngle, drawTinted } from '../render/animation.js';
import { HURT, tinted } from '../data/animation.js';
import { farmersOn, moveBox, blocked, facing, tileAt, mover, placePlayer, bedOf } from './world.js';
import { stepSeat, sit, seated, seatDepth } from './seats.js';
import { outfitPal } from './clothing.js';
import { placeKey } from '../core/tilekey.js';
import { slide, surfaceUnder, walked } from './traction.js';
import { CLOTHES } from '../data/clothing.js';   // v375: ice for farmer two too
import { sleep, staysUp } from './days.js';
import { MAPS } from '../data/maps.js';
import { promptFor } from '../core/registry.js';
import { lean } from './wind.js';
import { act } from './interact.js';
import { selectSlot } from './slots.js';
import { stepAnim, playAnim, flyGains } from './animation.js';
import { rodBend } from './player.js';
import { syncEnergyBonus } from './skills.js';
import { syncHealth, pending } from './professions.js';
import { recalcStats } from './upgrades.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it
import { TILE } from '../data/tiles.js';

G.P2 = null;   // { map, x, y, dir, moving, walkT, keys, slot, anim } (energy lives in G.S.partner, saved)
G.bed = { you: false, p2: false };   // v142: who lies in bed waiting for the other

// The first free tile beside a farmer (you, unless another is named; their own tile if every one is taken).
export function besideYou(f = G.S) {
  const tx = Math.floor(f.x / T), ty = Math.floor(f.y / T), map = f.map || G.S.map;
  for (const [dx, dy] of PARTNER.beside) {
    const x = (tx + dx) * T + 8, y = (ty + dy) * T + 12;
    if (!blocked(x, y, undefined, map)) return { x, y };
  }
  return { x: f.x, y: f.y };
}

// v137: a phone is a touch-only device (coarse pointer, no fine one anywhere) with a short side under
// PARTNER.phone.short. `m` answers a media query, `screen` gives the size; both default to the browser's.
export function onPhone(m = (q) => !!globalThis.matchMedia?.(q).matches, screen = globalThis.screen) {
  if (!screen || !m('(pointer: coarse)') || m('(any-pointer: fine)')) return false;
  return Math.min(screen.width, screen.height) < PARTNER.phone.short;
}

// 443: whether the farm is being played, so there is one to join: not on the title screen, over the new farm screen or
// during a scene (the opening one above all). ui/gamepad.js asks before it lets them in.
export const mayJoin = () => !G.title && !G.cut && !G.credits && !!G.S?.profile && !!G.S.firstWeek.arrived;

export function join() {
  if (G.P2) return;
  if (onPhone()) { notify(PARTNER.phone.note); return; }
  const P = G.S.partner, at = backTo(P.at);
  G.P2 = { ...(at || { map: G.S.map, ...besideYou(), dir: G.S.dir }), moving: false, walkT: 0, keys: {}, slot: P.slot || 0, anim: null };
  notify(`${P.name} joins you.`); asPartner(() => notify(PARTNER.joins));   // v231
  if (!P.played) { P.played = true; placeBed(); }
  if (!P.picked) asPartner(() => emit('ui:partnerLook'));   // v142: their look, in their half; 443: asked at each joining until they press Done (ui/creation.js)
  changed();   // their energy bar
}

// v142: a saved place they can come back to, or null (a map rebuilt every visit, or a spot now blocked).
function backTo(at) {
  if (!at || PARTNER.fresh.includes(at.map) || !MAPS[at.map] || blocked(at.x, at.y, undefined, at.map)) return null;
  return { map: at.map, x: at.x, y: at.y, dir: at.dir || 'down' };
}
const keep = () => { const p = G.P2; if (p) Object.assign(G.S.partner, { at: { map: p.map, x: p.x, y: p.y, dir: p.dir }, slot: p.slot }); };

// v142: their bed: the first free pair of floor tiles in PARTNER.beds, written into the farmhouse once they have
// played here. Nothing placed is ever moved: a pair with anything on it is skipped.
let bed2 = null;
export function placeBed() {
  const g = MAPS.house.grid;
  if (bed2) bed2.forEach(([x, y]) => { if (g[y][x] === TILE.bed) g[y][x] = TILE.boards; });   // one bed for them, never a second
  bed2 = null;
  if (!G.S?.partner?.played) return null;
  const free = ([x, y]) => g[y]?.[x] === TILE.boards && !G.S.placed[placeKey('house', x, y)];
  bed2 = PARTNER.beds.find((pair) => pair.every(free)) || null;
  if (bed2) bed2.forEach(([x, y]) => { g[y][x] = TILE.bed; });
  return bed2;
}
on('game:loaded', placeBed); on('world:changed', () => { if (bed2 && MAPS.house.grid[bed2[0][1]][bed2[0][0]] !== TILE.bed) placeBed(); });

// v142: your Sleep. With farmer two in and not yet in bed you lie down and wait; otherwise the night comes.
export function bedtime() {
  if (!G.P2 || G.bed.p2) { G.bed = { you: false, p2: false }; sleep(false); return true; }
  G.bed.you = true; G.keys = {};
  notify(PARTNER.waitYou);
  return false;
}
export function leave() {
  if (!G.P2) return;
  keep();
  G.P2 = null;   // their line goes with them (a horse they rode stays where they left it)
  G.bed.p2 = false;
  if (G.bed.you) { G.bed.you = false; sleep(false); }   // v142: you were waiting for them
  notify(`${G.S.partner.name} heads home.`);
  emit('partner:left');   // 422: their dialog goes with them (ui/modal.js)
  changed();
}
export const partnerKeys = (keys) => { if (G.P2) G.P2.keys = keys; };

// Their hotbar: the next or previous slot.
export function partnerSlot(step) {
  if (!G.P2) return;
  asThem(() => {   // 442: as them, so what it says shows in their half, and the seeds and the kit say which
    selectSlot((G.P2.slot + step + HOTBAR.length) % HOTBAR.length);   // 445: what they hold always shows in their half (ui/hotbar.js)
  });
}

// fn as the second farmer: me() is them (core/game.js actAs), with their place, facing, slot, stats and swing, and
// G.partnerActing says so. While tethered, if fn takes them through a door, you are set down beside them on the other
// side. v332: changes are sent once they are done. v333: gains false for a look that changes nothing (their prompt).
function asPartner(fn, { gains = true } = {}) { return holdChanges(() => asPartnerNow(fn, gains)); }
function asPartnerNow(fn, gains) {
  if (G.partnerActing) return fn();   // already them (a nested call)
  const p = G.P2, from = p.map;
  G.partnerActing = true;
  try {
    return actAs(p, G.S.partner, () => {
      try { return fn(); } finally { if (gains) flyGains(); }   // v333 (roadmap 116b): what they gathered flies to them, from where they face
    });
  } finally {
    G.partnerActing = false;
    if (p.map !== from && PARTNER.tethered) Object.assign(G.S, { map: p.map }, besideYou(p));   // through a door: you come too, beside them
    afterPartner();
  }
}

// v332 (roadmap 116a): what is each farmer's own (core/game.js OWN_STATS); their values live in G.S.partner.
export { OWN_STATS };
let statsOnly = false;
// fn with farmer two's stats (place and map stay yours), whether or not they are playing right now.
export function asPartnerStats(fn) {
  if (statsOnly || G.partnerActing) return fn();
  return holdChanges(() => { statsOnly = true; try { return actAs(G.S, G.S.partner, fn); } finally { statsOnly = false; } });
}
// fn as the farmer named (who: 'p2' or 'you'): their whole self while they play, else just their stats.
export const asFarmer = (who, fn) => (who !== 'p2' ? asYou(fn) : G.P2 ? asPartner(fn) : asPartnerStats(fn));
// 449: fn as you, in the middle of something farmer two does (their bomb reaches you too).
function asYou(fn) {
  if (!G.partnerActing) return fn();
  G.partnerActing = false;
  try { return actAs(G.S, G.S, fn); } finally { G.partnerActing = true; }
}

// 448: fn as each farmer on a map, each as themselves; how many there were.
export function everyoneOn(map, fn) {
  let n = 0;
  for (const [who, p] of [['you', G.S], ['p2', G.P2]]) if (p?.map === map) { n++; asFarmer(who, fn); }
  return n;
}

// ---- 452: a place two farmers can be in ----
// A place (a crypt, a wood, a mine floor) has a visit: what is under way in it, kept while anyone is there.
// fn as a farmer who is on the map: whoever is acting, if they are, else the other; not at all with nobody there.
export function asOneOn(map, fn) { return me()?.map === map ? fn() : mover() === 'you' && G.P2?.map === map ? asFarmer('p2', fn) : undefined; }
// Its clock (traps, waves, what it notices): fn(dt, map) while anyone is there, once a frame, as one of them. What it
// asks of a farmer it asks of each, in everyoneOn(map, fn).
export function addPlaceClock(maps, fn) { for (const map of [maps].flat()) addWorldUpdater((dt) => { if (!G.paused) asOneOn(map, () => fn(dt, map)); }); }
// On a map:changed to `id`: whether the place starts over. So as someone comes in with nobody else there, or once the
// last one has left; never as one of two comes or goes.
export function visitOver(map, id) { return (mover() === 'p2' ? G.S : G.P2)?.map !== map && (id === map || me()?.map !== map); }
// Says something to everyone there, each in their own half.
export function tellAll(map, msg) { everyoneOn(map, () => notify(msg)); }
// As a gate falls: whoever stands on one of its tiles ([x, y]) is set down beside the farmer `by`, not in the iron.
export function clearGate(map, tiles, by) {
  for (const f of farmersOn(map)) if (f !== by && tiles.some(([x, y]) => x === Math.floor(f.x / T) && y === Math.floor((f.y - 2) / T))) Object.assign(f, besideYou(by));
}

const atBed = () => { const { tx, ty } = facing(), t = tileAt(tx, ty); return mapNow() === 'house' ? t === TILE.bed : t === TILE.isleCamp && G.S.isle.camp; };   // 274: or the island's hammock

// What their A would do where they stand, and the tile it is over: { tx, ty, text } (text null for nothing).
export function partnerPrompt() {
  let out = null;
  if (G.P2) asPartner(() => {
    const { tx, ty } = facing(), item = slotKind(me());
    const text = atBed() ? (G.bed.p2 ? null : 'Sleep') : promptFor({ tx, ty, tile: tileAt(tx, ty), mapId: mapNow(), item });
    out = { tx, ty, text };
  }, { gains: false });
  return out;
}

// v141: runs fn as the second farmer (their dialog's buttons, ui/modal.js), or as you when they are not in.
export function asThem(fn) { if (G.P2) { asPartner(fn); changed(); } else fn(); }

// The second farmer presses A: Use as you would, from where they stand.
export function partnerUse() {
  const p = G.P2;
  if (!p || G.paused || G.dialog.p2) return;   // v141: their own dialog takes their A
  if (p.anim?.gate && p.anim.t < p.anim.dur) return;   // mid-swing: dropped (your Use queues presses; theirs does not, so none is replayed as yours)
  const line = p.fishing;
  asPartner(() => {
    if (atBed()) { if (!G.bed.p2) { G.bed.p2 = true; p.keys = {}; if (!G.bed.you) notify(PARTNER.waitThem); } } else act();
    if (p.fishing && !line) playAnim('rod');   // their cast (G.anim is theirs while they act)
  });
  if (G.bed.p2 && G.bed.you) { G.bed = { you: false, p2: false }; sleep(false); }   // v142: both in bed (outside their Use)
  changed();
}

addUpdater((dt) => {
  if (G.bed.you && ['up', 'down', 'left', 'right'].some((d) => G.keys[d])) G.bed.you = false;   // v142: walking gets you up
  const p = G.P2;
  if (!p || G.cut) return;   // v240: farmer two waits out a cutscene
  if (G.bed.p2 && ['up', 'down', 'left', 'right'].some((d) => p.keys[d])) G.bed.p2 = false;
  keep();
  if (p.anim) p.anim = stepAnim(p.anim, dt, p);
  if (stepSeat('p2', dt)) asPartner(() => { const { tx, ty } = facing(); sit(tx, ty); });   // 450: as you sit (systems/seats.js)
  if ((p.anim && p.anim.t < (p.anim.root || 0)) || p.fishing || seated('p2')) { p.moving = false; p.ease = 0; return; }   // held on the wind-up, as you are, and while their line is out
  const k = p.keys, dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  if (!p.moving && (dx || dy)) p.walkT = 0;
  p.moving = !!(dx || dy);
  const theirs = (fn) => asPartner(fn, { gains: false }), surf = grips() ? null : surfaceUnder(p, p.map);   // v375: slippery ground: momentum (systems/traction.js); 454: the boots are worn for both, cleats too
  if (surf) { if (p.moving) p.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); p.ease = 1; slide(p, dx, dy, theirs(() => pace(p.riding)), dt, surf); if (p.moving) p.walkT += dt; return; }
  if (!p.moving) { walked(p, 0, 0); p.ease = 0; return; }
  p.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  const go = theirs(() => stride(p, dt, { held: !!k.run, riding: !!p.riding })), step = go.speed * dt * (dx && dy ? 0.7071 : 1);   // 454: by your rules, from their own energy
  moveBox(p, dx * step, dy * step);
  walked(p, dx * step / dt, dy * step / dt);
  p.walkT += dt * go.legs;
  if (PARTNER.tethered) return;   // map exits were yours: they followed you instead of leading
  const exit = MAPS[p.map].exits?.[`${Math.floor(p.x / T)},${Math.floor((p.y - 2) / T)}`];
  if (exit) asPartner(() => { placePlayer(exit.to, exit.x, exit.y, exit.dir); emit('map:changed', exit.to); });
});

// Your map change brings them along while tethered (theirs is handled in asPartner).
on('map:changed', (id) => {
  const p = G.P2, laid = newFloor;
  newFloor = false;
  if (!p) return;
  if (mover() === 'you' && PARTNER.tethered) { Object.assign(p, { map: G.S.map }, besideYou(), { dir: G.S.dir, moving: false }); return; }
  if (id !== 'mine' || !laid) return;   // 449: joining the floor the other is on moves nobody else
  // v140: the mine holds one floor, rebuilt whenever someone changes floor: the other farmer down there comes too.
  if (mover() === 'you' && p.map === 'mine') Object.assign(p, besideYou(), { moving: false });
  if (mover() === 'p2') mineTogether = true;   // you are moved once their Use is done
});
let mineTogether = false, newFloor = false;
on('mine:floor', () => { newFloor = true; });
// After their Use: if they changed the mine floor while you were in the mine, you come to them.
function afterPartner() {
  if (!mineTogether) return;
  mineTogether = false;
  if (mapNow() !== 'mine' || G.P2.map !== 'mine') return;
  const { x, y } = G.P2, spot = PARTNER.beside.map(([dx, dy]) => ({ x: x + dx * T, y: y + dy * T })).find((s) => !blocked(s.x, s.y)) || { x, y };
  Object.assign(G.S, spot);
}
// They wake beside you. 451: up all night they stay where they are, as you do (systems/days.js), or are home if the day resets that place.
on('day:report', ({ awake } = {}) => {
  if (!G.P2 || (awake && staysUp(G.P2.map))) return;
  const home = MAPS.house.spawn, by = awake ? { map: 'house', x: home.x * T + 8, y: home.y * T + 12, dir: home.dir } : G.S;
  Object.assign(G.P2, { map: by.map }, besideYou(by), { dir: by.dir, moving: false });
});
on('game:reset', () => { if (!G.P2) return; G.P2 = null; G.bed.p2 = false; emit('partner:left'); });   // 443: and whatever they had open
on('day:start', () => { G.bed = { you: false, p2: false }; });
on('day:start', (report = {}) => asPartnerStats(() => {   // they sleep when you do; v332: to their own top (138e: report may be absent)
  recalcStats(); syncHealth();
  if (report.awake) return;   // roadmap 138a: up all night, only sleep restores
  const S = me();
  S.energy = report.passedOut ? Math.round(S.maxEnergy * SANITY.collapse.energy) : S.maxEnergy;
  S.hp = S.maxHp;
}));
// v332: a profession they left for later is offered again each morning they play, in their own half.
on('day:start', () => { if (G.P2 && asPartnerStats(pending)) asPartner(() => emit('ui:profession')); });
// v332: their energy and health tops follow their own skills, worked out on loading as yours are.
on('game:loaded', () => asPartnerStats(() => { syncEnergyBonus(); syncHealth(); }));   // they sleep when you do

const theirLook = () => outfitPal(G.S.partner, G.S.partner.outfit);   // 447
const theirBed = () => (G.bed.p2 ? bedOf(G.P2) : null);
const SWUNG = new Set(['hoe', 'pick', 'axe', 'can', 'sword', 'rod', 'pan']);
function drawPartner(c) {
  if (tinted(G.P2.hurtT)) return drawTinted(c, G.P2.x, G.P2.y, HURT.col, HURT.tintAlpha, drawPartnerBody);   // v281: red for a moment, as you are
  if (G.P2.hurtT > 0 && Math.floor(performance.now() / 80) % 2) return;   // v143: blink while hurt, as you do
  drawPartnerBody(c);
}
function drawPartnerBody(c) {
  const p = G.P2, a = p.anim, held = a && SWUNG.has(a.kind), dir = a ? a.dir : p.dir, look = theirLook(), bed = theirBed(), s = seated('p2');
  if (bed) return drawInBed(c, bed, look);   // 451
  if (s) return drawSeatedPerson(c, s.x, s.y, s.dir, look, lean(s.x));
  if (p.riding) {   // as you ride (systems/player.js); 183f: seated on it, facing its way
    if (p.dir === 'left' || p.dir === 'right') p.rideSide = p.dir;
    drawRidden(c, p.x, p.y, p.rideSide || 'right', p.moving); drawRider(c, p.x, p.y, p.rideSide || 'right', look, lean(p.x)); return;
  }
  const rod = p.fishing && a?.kind !== 'rod';   // their line is out: the rod held out over the water
  if (held) drawCarried(c, a, p.x, p.y, look, 'behind');
  if (rod && dir === 'up') drawRod(c, p.x, p.y, dir, rodBend(p.fishing));
  drawPerson(c, p.x, p.y, dir, p.moving && !a, p.walkT, look, lean(p.x));
  if (held) drawCarried(c, a, p.x, p.y, look, 'front');
  if (rod) p.rodTip = drawRodCarried(c, p.x, p.y, dir, rodBend(p.fishing), look);
  if (a?.kind === 'rod') p.rodTip = handPoint(p.x, p.y, a.dir, heldAngle(a, Math.min(1, a.t / a.dur)), 13);
}
addEntities(() => (G.P2?.map === mapNow() ? [{ y: theirBed() ? bedDepth(theirBed()) : seated('p2') ? seatDepth(seated('p2')) : G.P2.y, draw: drawPartner, shadow: theirBed() || seated('p2') ? null : casterOf(G.P2.riding ? 'horse' : 'person', G.P2.x, G.P2.y) }] : []));   // v138: only on the map on screen
