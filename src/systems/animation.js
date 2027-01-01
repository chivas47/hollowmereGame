// v74: the animation module. Player action poses (tool swings, weapon combos, casting, placing, the crafted pose),
// pickups that fly into the player with a "+n Name" label, particles (dirt, chips, sparks, dust, splashes), damage
// numbers and screen shake. Logic only; art is in render/animation.js. Nothing here is saved.
// v333 (roadmap 116b): every effect knows the map it happened on (map), and a pickup whose it is (who), so each half
// of split screen draws its own map's effects and farmer two's gains fly to them. An effect takes mapNow() when made
// (farmer two's map during their Use, systems/partner.js), or the map given to onMap() for one made outside a Use.
import { heldWeapon, tierOf, weapon } from './gear.js';   // v398
import { G, mapNow, me } from '../core/game.js';
import { T, DIRS } from '../core/constants.js';
import { on } from '../core/events.js';
import { addUpdater, addLayer } from '../core/registry.js';
import { TRAILS, SWINGS, PICKUP, CRAFTED, PLACE, IMPACT, PERK, MOTION_LEVELS, MATERIAL, MATERIALS, SLASH, HURT, HIT_STAR, SLAM, WHIRL, CHOP, IMPACT_FX, WEAPON_LOOK, WEAPON_MOTES, BLOWS, CLINK, HIT_AT } from '../data/animation.js';
import { motion } from '../core/motion.js';
import { ITEMS } from '../data/items.js';
import { weaponArt, toolTier } from '../data/sprites.js';
import { PLACEABLES } from '../data/crafting.js';
import { drawFx, contactAt, weaponTip } from '../render/animation.js';
import { rng } from '../core/random.js';
import { facing, mover, tileAt } from './world.js';
import { artOf } from './bodies.js';   // 423
import { ROCKS } from '../data/minerals.js';
import { land } from '../core/landing.js';

// Cosmetic randomness has its own generator, so effects never shift the game's rolls (tools/balance.mjs seeds Math.random).
const rand = rng(0x5eed);

// Starts a player action. kind: a SWINGS key, 'sword', 'place' or 'crafted'; opts override the timings.
export function playAnim(kind, opts = {}) {
  land(G.anim?.land);   // v425: a swing cut short still lands what it was carrying first (core/landing.js)
  const base = SWINGS[kind] || {};
  G.anim = { kind, t: 0, dur: 0.3, from: 0, to: 0, strike: 0.3, root: 0, ...base, ...opts, dir: me().dir, hold: 0, hit: false };
  // v424: an overhead swing (a tool's, the club's slam) seen end on, facing up or down, is drawn foreshortened.
  if (G.anim.overhead && DIRS[me().dir][1] !== 0) Object.assign(G.anim, { chop: true, from: CHOP.arc[0], to: CHOP.arc[1] });
  if (kind === 'sword') G.anim.key = weaponArt(heldWeapon(), tierOf());   // the weapon in use at its tier, drawn in the hand
  else if (toolTier(me(), kind)) G.anim.key = toolTier(me(), kind);   // v411: an upgraded tool in its metal
  return G.anim;
}
// v75: a tool swing is under way; Use waits for it (systems/interact.js).
export const busy = () => !!G.anim?.gate && G.anim.t < G.anim.dur;
export const busyLeft = () => (busy() ? G.anim.dur - G.anim.t : 0);
// The player cannot walk during the first part of a tool action (the wind-up and the strike).
export const rooted = () => !!G.anim && G.anim.t < (G.anim.root || 0);
export const shake = (mag, t = 0.18) => { if (motion.shake && (!G.shake || G.shake.mag <= mag)) G.shake = { mag, t, max: t }; };
// Holds the current swing still for a moment on contact (hit-stop).
export const holdSwing = (t) => { if (G.anim && motion.hitstop) G.anim.hold = Math.max(G.anim.hold, t); };

let fxMap = null;
const here = () => fxMap ?? mapNow();
// fn's effects belong to map (a hit on farmer two, a creature falling: events that say where they happened).
export function onMap(map, fn) { const was = fxMap; fxMap = map; try { return fn(); } finally { fxMap = was; } }
// The farmer a pickup flies to (or a label rises over): you, or farmer two while they are in.
const target = (who) => (who === 'p2' && G.P2 ? G.P2 : G.S);

// n particles from x, y. opts: speed, up (initial lift), size, life, gravity, shrink, spread (angle range around `angle`).
export function burst(x, y, cols, n, o = {}) {
  const lv = MOTION_LEVELS[motion.particles], want = lv.share ? Math.max(1, Math.round(n * lv.share)) : 0;   // v125
  for (let i = 0; i < want && G.fx.parts.length < lv.cap; i++) {
    const a = (o.angle ?? -Math.PI / 2) + (rand() - 0.5) * (o.spread ?? Math.PI * 2), sp = (o.speed ?? 40) * (0.5 + rand() * 0.7);
    const life = (o.life ?? 0.4) * (0.7 + rand() * 0.6);
    G.fx.parts.push({ map: here(), x, y, z: o.z ?? 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: (o.up ?? 30) * (0.6 + rand() * 0.8), g: o.gravity ?? 160,
      size: o.size ?? 2, col: cols[Math.floor(rand() * cols.length)], life, max: life, shrink: o.shrink, drag: o.drag ?? 0 });
  }
}
export const ring = (x, y, col, rad = 12, life = 0.3) => { if (G.fx.parts.length < MOTION_LEVELS[motion.particles].cap) G.fx.parts.push({ map: here(), ring: true, x, y, col, rad, life, max: life }); };
// v280 (roadmap 93a): a blade's mark, a bright line across (x, y) at angle ang (radians), shrinking as it fades.
export const slash = (x, y, ang, col = SLASH.col, len = SLASH.len, life = SLASH.life) => { if (G.fx.parts.length < MOTION_LEVELS[motion.particles].cap) G.fx.parts.push({ map: here(), slash: true, x, y, ang, len, col, life, max: life }); };
// 189: a blunt blow's burst of light at (x, y), rays len px long (render/smear.js pow).
export const pow = (x, y, col, len, life) => { if (G.fx.parts.length < MOTION_LEVELS[motion.particles].cap) G.fx.parts.push({ map: here(), pow: true, x, y, col, len, life, max: life }); };
// v420: a blow into the ground at (x, y), its shockwave rad px across (the club's slam and Ground slam, data SLAM):
// a ring, stone chips, cracks running out from the point (each ray [angle, length, kink], drawn on the ground plane)
// and dust rolling outward. chips: how many stone chips (a bigger blow throws more).
export function quake(x, y, rad, chips = SLAM.chips) {
  ring(x, y, 'rgba(255,241,184,.9)', rad, SLAM.ring);
  burst(x, y, IMPACT.stone, chips, { speed: 60 + rad, up: 40 + rad / 4, size: 2, life: 0.45, shrink: true });
  burst(x, y, ['rgba(232,224,208,.6)', 'rgba(200,188,166,.55)'], SLAM.dust, { speed: rad * 2, up: 4, size: 3, life: 0.5, gravity: 0, drag: 4, shrink: true });
  if (G.fx.parts.length >= MOTION_LEVELS[motion.particles].cap || !MOTION_LEVELS[motion.particles].share) return;
  const rays = [];
  for (let i = 0; i < SLAM.cracks; i++) rays.push([(i + rand() * 0.6) / SLAM.cracks * Math.PI * 2, rad * SLAM.crack * (0.45 + rand() * 0.65), (rand() - 0.5) * 1.2]);
  G.fx.parts.push({ map: here(), crack: true, x, y, rays, life: SLAM.crackLife, max: SLAM.crackLife });
}
// v421: a whirl round a farmer standing at (x, y), out to rad px (the staff's spin and Sweep, data WHIRL).
export function whirl(x, y, rad) {
  ring(x, y, WHIRL.col, rad, WHIRL.ring);
  burst(x, y - 4, WHIRL.cols, WHIRL.motes, { speed: rad * 2.5, up: 18, size: 1, life: 0.5, gravity: -30, drag: 3, shrink: true });
}
// v412: a four-pointed flash where a blade lands (render/animation.js drawFx).
export const star = (x, y, col = HIT_STAR.col) => { if (G.fx.parts.length < MOTION_LEVELS[motion.particles].cap) G.fx.parts.push({ map: here(), star: true, x, y, col, life: HIT_STAR.life, max: HIT_STAR.life }); };
export function floatText(x, y, text, col = '#fffbe8', o = {}) {
  if (G.fx.floats.length > 24) G.fx.floats.shift();
  if (o.stack) y -= 9 * G.fx.floats.filter((f) => f.stack && f.max - f.life < 0.5).length;   // labels in a burst stack up
  G.fx.floats.push({ map: here(), stack: o.stack, x, y, text, col, life: o.life ?? 0.8, max: o.life ?? 0.8, rise: o.rise ?? 12, pop: o.pop, big: o.big });
}

// Impact particles where a tool lands.
function impact(kind, x, y) {
  const cols = IMPACT[kind];
  if (!cols) return;
  if (kind === 'water') { burst(x, y, cols, 7, { speed: 18, up: 35, size: 1, life: 0.45 }); ring(x, y + 2, 'rgba(159,211,242,.8)', 8, 0.35); return; }
  if (kind === 'seed') { burst(x, y, cols, 5, { speed: 22, up: 25, size: 1, life: 0.35 }); return; }
  burst(x, y, cols, kind === 'stone' ? 8 : 6, { speed: 45, up: 45, size: 2, life: 0.45, shrink: true });
  const fx = IMPACT_FX[kind] || {};   // v424: dust, sparks and a flash by kind
  burst(x, y + 1, ['rgba(232,224,208,.7)', 'rgba(200,188,166,.6)'], fx.dust ?? 3, { speed: 22, up: 4, size: 3, life: 0.4, gravity: 0, drag: 4, shrink: true });
  if (fx.ring) ring(x, y + 2, 'rgba(232,224,208,.55)', fx.ring, 0.3);
  if (fx.sparks) burst(x, y - 1, IMPACT.hit, fx.sparks, { speed: 90, up: 30, size: 1, life: 0.18, gravity: 120 });
  if (fx.star) star(x, y - 2, kind === 'stone' ? HIT_STAR.critCol : HIT_STAR.col);
  if (fx.shake) shake(fx.shake, 0.1);
}

// ---- pickups: anything new in the bag flies in from the faced tile (or where a monster fell) ----
let last = {}, ready = false, dropAt = null;
const snapshot = () => { last = { ...G.S.bag }; };
on('game:loaded', () => { snapshot(); ready = false; G.anim = null; G.fx = { parts: [], floats: [], pickups: [] }; });
on('game:reset', () => { G.anim = null; G.fx = { parts: [], floats: [], pickups: [] }; });
// v333: effects on a map neither farmer is on any more are dropped; the rest play on where they are.
on('map:changed', () => {
  const kept = (e) => e.map === mapNow() || e.map === G.P2?.map;
  for (const k of ['pickups', 'parts', 'floats']) G.fx[k] = G.fx[k].filter(kept);
  G.anim = null;   // v140: G.anim is the mover's
});
// v264 (87d): a defeat bursts in what the creature is made of (data/animation.js MATERIAL), with a soft flash.
// 423: in the material's own colours, or its art's; a slime, tinted by the floor, in the colour it has on.
export const stuff = (kind, color = '#7fbf5a') => { const m = MATERIALS[MATERIAL[kind]] || MATERIALS.fur; return { ...m, cols: m.cols || artOf(kind)?.chips || [color, '#ffffff', color] }; };
on('monster:slain', ({ x, y, kind, color, map }) => onMap(map ?? null, () => {   // v333: on the map it fell on
  dropAt = { x, y: y - 6, at: performance.now() };
  const m = stuff(kind, color);
  burst(x, y - 6, m.cols, 16, { speed: 50, up: m.up, size: 2, life: 0.6, gravity: m.gravity, shrink: true });
  burst(x, y - 4, IMPACT.slain, 5, { speed: 20, up: 10, size: 3, life: 0.35, gravity: 0, shrink: true });
  ring(x, y - 2, 'rgba(255,255,255,.55)', 9, 0.25);
}));
on('state:changed', () => flyGains());
// What came into the bag since the last look flies in, from the faced tile (or where a creature fell), to whoever is
// acting: you, or farmer two when systems/partner.js calls this at the end of their Use (G.S is them then).
export function flyGains() {
  if (!G.S?.bag) return;
  if (G.paused || G.dialog.you || G.dialog.p2 || !ready) { snapshot(); return; }   // v141: dialogs no longer pause in two-player   // shops, dialogs and loading change the bag without a gather
  const f = G.lastUse || facing(), src = dropAt && performance.now() - dropAt.at < 300 ? dropAt : { x: f.tx * T + 8, y: f.ty * T + 6 };
  const who = G.partnerActing && G.P2 ? 'p2' : 'you';
  let shown = 0;
  for (const k of Object.keys(G.S.bag)) {
    const n = (G.S.bag[k] || 0) - (last[k] || 0);
    if (n > 0 && ITEMS[k] && shown < PICKUP.max) pickup(k, n, src.x, src.y, shown++, false, who);
  }
  snapshot();
}
// v123: each pops out, bounces where it came from (sx: how far it skips sideways), then flies in.
function pickup(key, n, x, y, i, kit, who = G.partnerActing && G.P2 ? 'p2' : 'you') {
  const name = kit ? PLACEABLES[key]?.name : ITEMS[key]?.name;
  G.fx.pickups.push({ map: here(), who, key, n, kit, name, x: x + i * 3, y, sx: (rand() - 0.5) * 2 * PICKUP.scatter, t: -i * 0.06, pop: PICKUP.pop, fly: PICKUP.fly, hop: PICKUP.hop + i * 2 });
}
// v71's 'picked': a placed object taken back up flies to the player too.
on('picked', (p) => { if (ready && p?.kind) { const f = facing(); pickup(p.kind, 1, f.tx * T + 8, f.ty * T + 8, 0, true); } });

// ---- v123: watered crops perk up and drip ----
const perks = new Map();   // "map:x,y" -> seconds since the crop was watered
on('watered', ({ map, x, y }) => perks.set(`${map}:${x},${y}`, 0));
on('map:changed', () => perks.clear());
// How many pixels the crop on a tile is lifted right now (0 when it was not just watered).
export function perkLift(map, x, y) {
  if (!perks.size) return 0;
  const t = perks.get(`${map}:${x},${y}`);
  return t === undefined || t > PERK.dur ? 0 : Math.round(Math.sin(t / PERK.dur * Math.PI) * PERK.lift);
}

// ---- combat: damage numbers, sparks, the player's hurt flash ----
on('monster:hit', ({ x, y, dmg, crit, kx, ky, kind, color, blade, map }) => onMap(map ?? null, () => {   // 449: on the map it was struck on
  const n = Math.max(1, Math.round(dmg));
  floatText(x + (rand() - 0.5) * 6, y - 14, crit ? `${n}!` : `${n}`, crit ? '#ffd36a' : '#fffbe8', { life: 0.7, rise: 12, pop: true, big: crit });
  const a = Math.atan2(ky || 0, kx || 0.001);
  burst(x, y - 5, IMPACT.hit, crit ? 7 : 3, { speed: 55, up: 10, size: 1, life: 0.2, gravity: 0, angle: a, spread: Math.PI * 0.9 });
  if (kind) {   // v264 (87d): chips of what it is made of, thrown the way the blow pushed, and a flash where the blade met it
    const m = stuff(kind, color);
    burst(x, y - 5, m.cols, crit ? 8 : 5, { speed: 45, up: m.up * 0.6, size: 2, life: 0.4, gravity: m.gravity, angle: a, spread: Math.PI * 0.7, shrink: true });
    ring(x, y - 5, 'rgba(255,255,255,.85)', crit ? 9 : 6, 0.12);
  }
  if (blade) blowMark(x, y, a, crit);
  if (crit) shake(2, 0.15);
}));
// The mark a weapon leaves on what it strikes at (x, y), pushing along angle a: v280 a slash, two crossed and gold on a
// critical hit; 189 by the kind of weapon (data BLOWS) and in its own colours (WEAPON_LOOK), bigger on a finisher. It
// runs in the hands of whoever struck, so the weapon and G.anim are theirs.
function blowMark(x, y, a, crit) {
  const kind = weapon().kind, b = BLOWS[kind] || BLOWS.sword, own = WEAPON_LOOK[heldWeapon()], tilt = (rand() - 0.5) * 0.6;
  const len = b.len * (G.anim?.fin ? BLOWS.big : 1) * (crit ? 1.25 : 1), col = crit ? SLASH.critCol : own?.rim || TRAILS[kind]?.rim || SLASH.col;
  if (b.mark === 'pow') {
    pow(x - Math.cos(a) * 3, y - 6, col, len, b.life);
    burst(x, y, ['rgba(232,224,208,.65)', 'rgba(200,188,166,.6)'], b.dust, { speed: 34, up: 5, size: 3, life: 0.4, gravity: 0, drag: 4, shrink: true });
  } else {
    slash(x, y - 6, b.mark === 'pierce' ? a : a + Math.PI / 2 + tilt, col, len, b.life);
    if (crit) slash(x, y - 6, b.mark === 'pierce' ? a + Math.PI / 2 : a + tilt, col, len, b.life);
    star(x - Math.cos(a) * 4, y - 7, crit ? HIT_STAR.critCol : HIT_STAR.col);   // v412: where the blade met it
  }
  burst(x, y - 6, IMPACT.hit, b.sparks, { speed: 95, up: 8, size: 1, life: 0.22, gravity: 60, angle: b.mark === 'gash' ? a + tilt : a, spread: b.mark === 'pierce' ? 0.5 : 1.6 });
  if (own?.motes) burst(x, y - 6, own.motes, WEAPON_MOTES.spray, { speed: 45, up: 12, size: 1, life: 0.5, gravity: -own.drift, drag: 2 });
  if (b.shake) shake(b.shake, 0.1);
}
// 189: a swing into rock throws sparks off its face, where the weapon meets it.
on('swing', ({ map }) => {
  const f = facing();
  if (map !== mapNow() || !ROCKS[tileAt(f.tx, f.ty)]) return;
  const [dx, dy] = DIRS[me().dir], x = f.tx * T + 8 - dx * 7, y = f.ty * T + 8 - dy * 6;
  burst(x, y, IMPACT.hit, CLINK.sparks, { speed: 80, up: 25, size: 1, life: 0.2, gravity: 120, angle: Math.atan2(-dy, -dx), spread: 2.2 });
  burst(x, y, IMPACT.stone, CLINK.chips, { speed: 35, up: 30, size: 1, life: 0.35, shrink: true });
  star(x, y);
});
// v397 (roadmap 127): a swing that missed (a debuff's miss chance).
on('combat:miss', ({ x, y }) => floatText(x, y - 14, 'Miss', '#c9b68e', { life: 0.6, rise: 10 }));
// v281 (roadmap 93b): the hurt you took, as a red number over whoever took it (on your map).
// v333: over whoever took it, on their map; only your own hurt shakes the screen.
on('player:hurt', ({ who, n, x, y, map }) => {
  if (!me()) return;
  onMap(map, () => {
    floatText(x, y - 22, `-${n}`, HURT.col, { life: 0.9, rise: 14, pop: true, big: true });
    burst(x, y - 8, ['#ff6b6b', '#ffd0d0'], 6, { speed: 35, up: 15, size: 1, life: 0.3, gravity: 0 });
  });
  if (who !== 'p2') shake(2.5, 0.2);
});

// ---- placing: a crouch, a pop of dust and a ring ----
on('placed', ({ map, x, y }) => {
  if (map !== mapNow()) return;
  playAnim('place', { dur: PLACE.dur });
  const cx = x * T + 8, cy = y * T + 13;
  burst(cx, cy, ['rgba(232,224,208,.8)', 'rgba(200,190,170,.7)'], 8, { speed: 30, up: 6, size: 3, life: 0.4, gravity: 0, shrink: true, drag: 3 });
  ring(cx, cy, 'rgba(255,251,232,.8)', 12, 0.3);
});

// ---- crafting: the crafted pose plays when the menu closes ----
let crafted = null;
on('crafted', ({ key, kit }) => { crafted = { key, kit }; });

// ---- tool impacts and the rod ----
let fishing = false;
const AT = (a, who = me()) => { const [dx, dy] = HIT_AT[a.dir]; return { x: who.x + dx, y: who.y + dy }; };

// 189: a weapon with a light of its own sheds motes from its point as it swings (data WEAPON_LOOK).
function motes(a, dt, who) {
  const own = a.kind === 'sword' && a.trail && WEAPON_LOOK[String(a.key).split(':')[0]], p = Math.min(1, a.t / a.dur);
  if (!own?.motes || p < a.strike || p > 0.85 || rand() > dt * WEAPON_MOTES.rate) return;
  const tip = weaponTip(a, p);
  onMap(who.map ?? null, () => burst(who.x + tip.x, who.y + tip.y, own.motes, 1, { speed: 8, up: 0, size: 1, life: 0.55, gravity: -own.drift, z: 0, drag: 1 }));
}

// Advances an action pose by dt (held still during hit-stop) and lands its impact; null once it is over.
// who: whose hands it is in (v129: the second farmer's swings run through here too, systems/partner.js).
export function stepAnim(a, dt, who = me()) {
  if (a.hold > 0) a.hold -= dt;
  else { a.t += dt; motes(a, dt, who); }
  if (!a.hit && a.t >= a.dur * contactAt(a)) {   // v424: when the head lands
    a.hit = true;
    if (a.impact) { const p = a.at || AT(a, who); impact(a.impact, p.x, p.y); }
    land(a.land);   // v425: and what it does to the world with it (core/landing.js)
  }
  return a.t >= a.dur ? null : a;
}

addUpdater((dt) => {
  if (!ready) { ready = true; snapshot(); }
  const a = G.anim;
  if (a) {
    if (a.kind === 'crafted' && rand() < dt * 14) burst(me().x + (rand() - 0.5) * 14, me().y - 26 + (rand() - 0.5) * 8, IMPACT.craft, 1, { speed: 8, up: 10, size: 1, life: 0.5, gravity: -10 });
    G.anim = stepAnim(a, dt);
  }
  if (!G.anim && crafted) {
    playAnim('crafted', { dur: CRAFTED.dur, item: crafted });
    burst(me().x, me().y - 22, IMPACT.craft, 14, { speed: 50, up: 0, size: 1, life: 0.6, gravity: 0, drag: 2 });
    floatText(me().x, me().y - 32, `Made: ${crafted.kit ? PLACEABLES[crafted.key]?.name : ITEMS[crafted.key]?.name || crafted.key}`, '#fff1b8', { life: 1.4, rise: 8, pop: true, stack: true });
    crafted = null;
  }
  const mine = !!G.fishing;   // farmer two's cast is drawn on them (systems/partner.js)
  if (mine && !fishing) playAnim('rod');   // the cast
  fishing = mine;
  if (G.shake && (G.shake.t -= dt) <= 0) G.shake = null;
  // walking dust
  if (G.moving && !G.riding && rand() < dt * 5) burst(me().x + (rand() - 0.5) * 4, me().y, ['rgba(232,224,208,.45)'], 1, { speed: 6, up: 3, size: 2, life: 0.35, gravity: 0, shrink: true });
  if (G.moving && G.riding && rand() < dt * 9) burst(me().x, me().y + 1, ['rgba(214,200,170,.55)'], 1, { speed: 12, up: 6, size: 3, life: 0.4, gravity: 0, shrink: true });
  const fdt = dt * motion.speed;   // v125: particles, labels, pickups and the crop perk run at the motion speed
  for (const q of G.fx.parts) {
    q.life -= fdt;
    if (q.ring || q.slash || q.star || q.crack || q.pow) continue;
    q.x += q.vx * fdt; q.y += q.vy * fdt;
    if (q.drag) { q.vx *= 1 - Math.min(1, q.drag * fdt); q.vy *= 1 - Math.min(1, q.drag * fdt); }
    q.vz -= q.g * fdt; q.z += q.vz * fdt;
    if (q.z < 0 && q.g > 0) { q.z = 0; q.vz *= -0.35; q.vx *= 0.6; q.vy *= 0.6; }   // a small bounce on the ground
  }
  G.fx.parts = G.fx.parts.filter((q) => q.life > 0);
  for (const f of G.fx.floats) f.life -= fdt;
  G.fx.floats = G.fx.floats.filter((f) => f.life > 0);
  for (const u of G.fx.pickups) {
    const was = u.t, end = u.pop + u.fly; u.t += fdt;
    if (was < end && u.t >= end) onMap(u.map, () => {   // landed in the bag: over whoever caught it (v333)
      const t = target(u.who);
      floatText(t.x, t.y - 22, `+${u.n} ${u.name || ''}`, '#fffbe8', { life: PICKUP.label, rise: 14, pop: true, stack: true });
      burst(t.x, t.y - 14, IMPACT.hit, 4, { speed: 20, up: 10, size: 1, life: 0.3, gravity: 0 });
      if (u.who !== 'p2') G.bounce = 0.15;
    });
  }
  G.fx.pickups = G.fx.pickups.filter((u) => u.t < u.pop + u.fly);
  for (const [k, t] of perks) {   // v123: drips off a watered crop
    perks.set(k, t + fdt);
    if (t > PERK.dripFor) { perks.delete(k); continue; }
    const [map, at] = k.split(':'), [x, y] = at.split(',').map(Number);
    if ((map === mapNow() || map === G.P2?.map) && rand() < fdt * PERK.drips / PERK.dripFor) onMap(map, () => burst(x * T + 3 + rand() * 10, y * T + 5 + rand() * 4, IMPACT.water, 1, { speed: 2, up: 0, size: 1, life: 0.35, gravity: 90, z: 4 }));
  }
  if (G.bounce > 0) G.bounce -= fdt;
});

addLayer(61, (c) => drawFx(c, G.fx, mapNow(), target));   // v333: each half draws the effects of the map it shows (mapNow() while it draws)
