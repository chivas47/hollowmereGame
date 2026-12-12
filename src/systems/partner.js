// v129: the second farmer (data/partner.js). G.P2 is null until a second controller presses A (ui/gamepad.js
// calls join and steers with partnerKeys). They walk the same map with your collision rules, are drawn like
// you in their own look, and are set down beside you whenever you change map.
// v130: partnerUse() runs the same Use as yours (systems/interact.js) with their place, facing, hotbar slot,
// energy and tool swing swapped into G.S and G.anim for that moment, so every tool and talk works for them
// without a second copy. A door they open takes you both. Their energy is saved in G.S.partner.
// v131: their Use prompt (partnerPrompt, ui/prompt.js) and energy bar (ui/hud.js); your bed ends the day for both
// (they wake beside you, rested as you are: map:changed and day:start below).
// v137: not on a phone (onPhone below): their A shows a note instead of joining.
// v138 (item 73c): they carry their own map (G.P2.map), walk and use against it, and only follow you while
// PARTNER.tethered (until split screen, item 73e).
// v140 (item 73e): untethered. They take map exits and doors alone; in the mine whoever changes floor brings the
// other along (one floor at a time, Nuno's 73a call); each morning they wake beside you.
// v142 (item 73g): saved (G.S.partner): their look, picked the first time they join on a farm, where they stood
// and their hotbar slot, so they come back there; their own bed in the farmhouse (placeBed). The day ends when
// both are in bed (bedtime(), and their Use at a bed), moving gets either of you up again, and if they leave
// while you wait in bed the night comes at once. Passing out at 2 am still takes you both home.
// v134: they fish too (systems/fishing.js), one line at a time; their line holds them still and draws from their rod.
// v136: they ride the horse too (systems/stable.js), when you are not on it.
// v332 (roadmap 116a): their own skills and professions (Stardew co-op; Nuno). OWN_STATS live in G.S.partner and are
// swapped into G.S with their place for their Use (asPartner), and alone (asPartnerStats) for what happens to them
// outside it: the morning, loading, a monster's hit, their fishing line. Every system that reads G.S.skills or
// G.S.professions (bonus items, tool energy, the catch bar, prices) so works for them unchanged. Gold, the bag,
// tools, books and mastery stay shared (73a).
import { SANITY } from '../data/sanity.js';
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, notify, changed, emit, holdChanges } from '../core/events.js';
import { addUpdater, addEntities } from '../core/registry.js';
import { PARTNER } from '../data/partner.js';
import { HOTBAR, slotKind } from '../data/hotbar.js';
import { drawPerson, drawHorse } from '../render/sprites.js';
import { STABLE } from '../data/upgrades.js';
import { drawHeld, drawRod, handPoint, heldAngle, drawTinted } from '../render/animation.js';
import { drawHeldPose } from '../render/holding.js';
import { HURT } from '../data/animation.js';
import { tinted } from './health.js';   // v281: used only while drawing (health.js imports this file)
import { moveBox, blocked, playerTile, facing, tileAt, mover, placePlayer, placeKey } from './world.js';
import { slide, surfaceUnder, walked } from './traction.js';
import { CLOTHES } from '../data/clothing.js';   // v375: ice for farmer two too
import { sleep } from './days.js';
import { MAPS } from '../data/maps.js';
import { promptFor } from '../core/registry.js';
import { lean } from './wind.js';
import { act } from './interact.js';
import { stepAnim, playAnim, flyGains } from './animation.js';
import { rodBend } from './player.js';
import { syncEnergyBonus } from './skills.js';
import { syncHealth, pending } from './professions.js';
import { recalcStats } from './upgrades.js';
import { castOf } from '../data/lighting.js';   // the sun's shadow (systems/lighting.js castShadows)

G.P2 = null;   // { map, x, y, dir, moving, walkT, keys, slot, anim } (energy lives in G.S.partner, saved)
G.bed = { you: false, p2: false };   // v142: who lies in bed waiting for the other

// The first free tile beside the first farmer (their own tile if every one is taken).
export function besideYou() {
  const { tx, ty } = playerTile();
  for (const [dx, dy] of PARTNER.beside) {
    const x = (tx + dx) * T + 8, y = (ty + dy) * T + 12;
    if (!blocked(x, y)) return { x, y };
  }
  return { x: G.S.x, y: G.S.y };
}

// v137: a phone is a touch-only device (coarse pointer, no fine one anywhere) with a short side under
// PARTNER.phone.short. `m` answers a media query, `screen` gives the size; both default to the browser's.
export function onPhone(m = (q) => !!globalThis.matchMedia?.(q).matches, screen = globalThis.screen) {
  if (!screen || !m('(pointer: coarse)') || m('(any-pointer: fine)')) return false;
  return Math.min(screen.width, screen.height) < PARTNER.phone.short;
}

export function join() {
  if (G.P2) return;
  if (onPhone()) { notify(PARTNER.phone.note); return; }
  const P = G.S.partner, at = backTo(P.at);
  G.P2 = { ...(at || { map: G.S.map, ...besideYou(), dir: G.S.dir }), moving: false, walkT: 0, keys: {}, slot: P.slot || 0, anim: null };
  notify(`${P.name} joins you. X on their controller is their weapon special; B leaves.`);   // v231
  if (!P.picked) { P.picked = true; placeBed(); asPartner(() => emit('ui:partnerLook')); }   // v142: their look, in their half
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
  if (bed2) bed2.forEach(([x, y]) => { if (g[y][x] === 'Z') g[y][x] = 'h'; });   // one bed for them, never a second
  bed2 = null;
  if (!G.S?.partner?.picked) return null;
  const free = ([x, y]) => g[y]?.[x] === 'h' && !G.S.placed[placeKey('house', x, y)];
  bed2 = PARTNER.beds.find((pair) => pair.every(free)) || null;
  if (bed2) bed2.forEach(([x, y]) => { g[y][x] = 'Z'; });
  return bed2;
}
on('game:loaded', placeBed); on('world:changed', () => { if (bed2 && MAPS.house.grid[bed2[0][1]][bed2[0][0]] !== 'Z') placeBed(); });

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
  G.P2 = null;
  G.bed.p2 = false;
  if (G.bed.you) { G.bed.you = false; sleep(false); }   // v142: you were waiting for them
  if (G.fishing?.p2) G.fishing = null;   // their line comes in with them (a horse they rode stays where they left it)
  notify(`${G.S.partner.name} heads home.`);
  changed();
}
export const partnerKeys = (keys) => { if (G.P2) G.P2.keys = keys; };

// Their hotbar: the next or previous slot.
export function partnerSlot(step) {
  if (!G.P2) return;
  G.P2.slot = (G.P2.slot + step + HOTBAR.length) % HOTBAR.length;
  notify(`Farmer two holds the ${HOTBAR[G.P2.slot]}.`);
}

// Swaps the second farmer's map, place, facing, slot, energy and swing into play for fn, then back. While
// tethered, if fn takes them through a door, you are set down beside them on the other side.
// v332: changes are sent once you are you again. v333: gains false for a look that changes nothing (their prompt).
function asPartner(fn, { gains = true } = {}) { return holdChanges(() => asPartnerNow(fn, gains)); }
function asPartnerNow(fn, gains) {
  if (G.partnerActing) return fn();   // already them (a nested call): swapping again would hand everything back
  const p = G.P2, S = G.S, me = { map: S.map, x: S.x, y: S.y, dir: S.dir, slot: S.slot, anim: G.anim }, from = p.map;
  Object.assign(S, { map: p.map, x: p.x, y: p.y, dir: p.dir, slot: p.slot }); swapStats(); G.anim = p.anim; G.partnerActing = true;
  try { return fn(); } finally {
    if (gains) flyGains();   // v333 (roadmap 116b): what they gathered flies to them, from where they face, before you are you again
    G.partnerActing = false;
    const moved = S.map !== from, follow = moved && PARTNER.tethered;
    const spot = follow ? { map: S.map, ...besideYou() } : me;   // through a door: you come too, beside them (G.S is them here)
    Object.assign(p, { map: S.map, x: S.x, y: S.y, dir: S.dir, slot: S.slot, anim: G.anim }); swapStats();
    Object.assign(S, { map: spot.map, x: spot.x, y: spot.y, dir: me.dir, slot: me.slot }); G.anim = me.anim;
    afterPartner();
  }
}

// v332 (roadmap 116a): what is each farmer's own. Their values wait in G.S.partner while you play.
export const OWN_STATS = ['skills', 'professions', 'energyBonus', 'maxEnergy', 'maxHp', 'energy', 'hp', 'sanity'];   // 138e: sanity
let statsSwapped = false;
function swapStats() {
  const S = G.S, P = S.partner;
  for (const k of OWN_STATS) [S[k], P[k]] = [P[k], S[k]];
  statsSwapped = !statsSwapped;
}
// fn with farmer two's stats in G.S (place and map stay yours), whether or not they are playing right now.
export function asPartnerStats(fn) {
  if (statsSwapped) return fn();
  return holdChanges(() => { swapStats(); try { return fn(); } finally { swapStats(); } });
}
// fn as the farmer named (who: 'p2' or 'you'): their whole self while they play, else just their stats.
export const asFarmer = (who, fn) => (who !== 'p2' ? fn() : G.P2 ? asPartner(fn) : asPartnerStats(fn));

const atBed = () => { const { tx, ty } = facing(); return mapNow() === 'house' && tileAt(tx, ty) === 'Z'; };

// What their A would do where they stand, and the tile it is over: { tx, ty, text } (text null for nothing).
export function partnerPrompt() {
  let out = null;
  if (G.P2) asPartner(() => {
    const { tx, ty } = facing(), item = slotKind(G.S);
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
  const line = G.fishing;
  asPartner(() => {
    if (atBed()) { if (!G.bed.p2) { G.bed.p2 = true; p.keys = {}; if (!G.bed.you) notify(PARTNER.waitThem); } } else act();
    if (G.fishing?.p2 && !line) playAnim('rod');   // their cast (G.anim is theirs in here)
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
  if ((p.anim && p.anim.t < (p.anim.root || 0)) || G.fishing?.p2) { p.moving = false; return; }   // held on the wind-up, as you are, and while their line is out
  const k = p.keys, dx = (k.right ? 1 : 0) - (k.left ? 1 : 0), dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  if (!p.moving && (dx || dy)) p.walkT = 0;
  p.moving = !!(dx || dy);
  const surf = surfaceUnder(p, p.map);   // v375: slippery ground: momentum (systems/traction.js); farmer two has no wardrobe, so no cleats
  if (surf) { if (p.moving) p.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); slide(p, dx, dy, PARTNER.speed * (p.riding ? STABLE.speed : 1), dt, surf); if (p.moving) p.walkT += dt; return; }
  if (!p.moving) { walked(p, 0, 0); return; }
  p.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  const step = PARTNER.speed * (p.riding ? STABLE.speed : 1) * dt * (dx && dy ? 0.7071 : 1);
  moveBox(p, dx * step, dy * step);
  walked(p, dx * step / dt, dy * step / dt);
  p.walkT += dt;
  if (PARTNER.tethered) return;   // map exits were yours: they followed you instead of leading
  const exit = MAPS[p.map].exits?.[`${Math.floor(p.x / T)},${Math.floor((p.y - 2) / T)}`];
  if (exit) asPartner(() => { placePlayer(exit.to, exit.x, exit.y, exit.dir); emit('map:changed', exit.to); });
});

// Your map change brings them along while tethered (theirs is handled in asPartner).
on('map:changed', (id) => {
  const p = G.P2;
  if (!p) return;
  if (mover() === 'you' && PARTNER.tethered) { Object.assign(p, { map: G.S.map }, besideYou(), { dir: G.S.dir, moving: false }); return; }
  if (id !== 'mine') return;
  // v140: the mine holds one floor, rebuilt whenever someone enters a floor: the other farmer down there comes too.
  if (mover() === 'you' && p.map === 'mine') Object.assign(p, besideYou(), { moving: false });
  if (mover() === 'p2') mineTogether = true;   // you are moved once their Use is done (G.S is them in there)
});
let mineTogether = false;
// After their Use: if they changed the mine floor while you were in the mine, you come to them.
function afterPartner() {
  if (!mineTogether) return;
  mineTogether = false;
  if (mapNow() !== 'mine' || G.P2.map !== 'mine') return;
  const { x, y } = G.P2, spot = PARTNER.beside.map(([dx, dy]) => ({ x: x + dx * T, y: y + dy * T })).find((s) => !blocked(s.x, s.y)) || { x, y };
  Object.assign(G.S, spot);
}
on('day:report', () => { if (G.P2) Object.assign(G.P2, { map: G.S.map }, besideYou(), { dir: G.S.dir, moving: false }); });   // they wake beside you
on('game:reset', () => { G.P2 = null; });
on('day:start', () => { G.bed = { you: false, p2: false }; });
on('day:start', (report = {}) => asPartnerStats(() => {   // they sleep when you do; v332: to their own top (138e: report may be absent)
  recalcStats(); syncHealth();
  if (report.awake) return;   // roadmap 138a: up all night, only sleep restores
  G.S.energy = report.passedOut ? Math.round(G.S.maxEnergy * SANITY.collapse.energy) : G.S.maxEnergy;
  G.S.hp = G.S.maxHp;
}));
// v332: a profession they left for later is offered again each morning they play, in their own half.
on('day:start', () => { if (G.P2 && asPartnerStats(pending)) asPartner(() => emit('ui:profession')); });
// v332: their energy and health tops follow their own skills, worked out on loading as yours are.
on('game:loaded', () => asPartnerStats(() => { syncEnergyBonus(); syncHealth(); }));   // they sleep when you do

const SWUNG = new Set(['hoe', 'pick', 'axe', 'can', 'sword', 'rod', 'pan']);
function drawPartner(c) {
  if (tinted(G.P2.hurtT)) return drawTinted(c, G.P2.x, G.P2.y, HURT.col, HURT.tintAlpha, drawPartnerBody);   // v281: red for a moment, as you are
  if (G.P2.hurtT > 0 && Math.floor(performance.now() / 80) % 2) return;   // v143: blink while hurt, as you do
  drawPartnerBody(c);
}
function drawPartnerBody(c) {
  const p = G.P2, a = p.anim, held = a && SWUNG.has(a.kind), dir = a ? a.dir : p.dir;
  if (p.riding) { drawHorse(c, p.x, p.y, p.dir, p.moving); drawPerson(c, p.x, p.y - 7, p.dir, false, 0, G.S.partner.look, lean(p.x)); return; }   // as you ride (systems/player.js)
  const rod = G.fishing?.p2 && a?.kind !== 'rod';   // their line is out: the rod held out over the water
  const behind = held && dir === 'up';
  if (behind) drawHeld(c, a, p.x, p.y, null, { drawEffects: false });
  if (rod && dir === 'up') drawRod(c, p.x, p.y, dir, rodBend());
  drawPerson(c, p.x, p.y, dir, p.moving && !a, p.walkT, G.S.partner.look, lean(p.x));
  if (held) drawPartnerCarried(c, a, p.x, p.y, !behind);
  if (rod) p.rodTip = drawPartnerRod(c, p.x, p.y, dir, dir !== 'up');
  if (a?.kind === 'rod') p.rodTip = handPoint(p.x, p.y, a.dir, heldAngle(a, Math.min(1, a.t / a.dur)), 13);
}
function drawPartnerCarried(c, a, x, y, drawItem = true) {
  drawHeldPose(c, { px: x, py: y, dir: a.dir, look: G.S.partner.look, pose: 'oneHanded' }, (_, grip) => drawHeld(c, a, x, y, grip, { drawItem }));
}
function drawPartnerRod(c, x, y, dir, drawPole = true) {
  let tip;
  drawHeldPose(c, { px: x, py: y, dir, look: G.S.partner.look, pose: 'oneHanded' }, (_, grip) => { tip = drawRod(c, x, y, dir, rodBend(), grip, drawPole); });
  return tip;
}
addEntities(() => (G.P2?.map === mapNow() ? [{ y: G.P2.y, draw: drawPartner, cast: castOf('person', G.P2.x) }] : []));   // v138: only on the map on screen
