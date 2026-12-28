// v74: animation art: the tool or weapon in the player's hand, particles, floating labels, pickups and the crafted pose.
// Tools reuse the hotbar icons (render/icons.js), rotated about the hand; the canvases are made on first draw (no DOM at load).
import { r } from './pixel.js';
import { drawIcon } from './icons.js';
import { iconCanvas } from './itemIcons.js';
import { ITEM_KIND } from '../data/bag.js';
import { heldFlat, heldPicture, heldSize, HELD_C } from './heldArt.js';
import { onSheet, ready } from './sheets.js';
import { TOOLS_SHEET, WEAPONS_SHEET } from '../data/sprites.js';
import { crescent, tongue, gash, pow } from './smear.js';
import { drawArm, drawFist, foldArm, armsOf, drawHeldPose } from './holding.js';
import { PICKUP, TRAILS, CHOP, STAB, SWEEP_SQUASH, HIT_STAR, TOOL_CONTACT, WEAPON_LOOK } from '../data/animation.js';
import { WEAPON_TIERS } from '../data/guild.js';
import { HAND_ANCHORS, HOLDING_POSES, SWING_ARMS, SECOND_HAND } from '../data/holding.js';

const RAD = Math.PI / 180;
const FACE = { right: 0, down: 90, left: 0, up: -90 };   // left is drawn mirrored

// Extra weapon shapes beside the hotbar sword. Handle at the bottom left, head at the top right, like the icons.
export const EXTRA = {
  dagger: (g) => { for (let i = 0; i < 5; i++) r(g, 7 + i, 9 - i, 2, 2, '#d7dce2'); r(g, 12, 4, 1, 1, '#ffffff'); r(g, 5, 9, 4, 2, '#8a5a32'); r(g, 4, 11, 2, 2, '#6e4626'); },
  club: (g) => { for (let i = 0; i < 6; i++) r(g, 4 + i, 12 - i, 2, 2, '#8a5a32'); r(g, 9, 3, 5, 5, '#6e4626'); r(g, 10, 2, 4, 2, '#a5753f'); r(g, 12, 5, 2, 2, '#5c371e'); },
};
let sprites = {};
onSheet(() => { sprites = {}; });   // v90: remake the hand-held tools once a sheet arrives
function sprite(kind, sel) {
  const key = kind + (sel || '');
  if (sprites[key]) return sprites[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const g = cv.getContext('2d');
  if (EXTRA[kind] && !ready(TOOLS_SHEET.sheet) && !ready(WEAPONS_SHEET.sheet)) EXTRA[kind](g); else drawIcon(g, kind, sel);
  return (sprites[key] = cv);
}

const easeOut = (x) => 1 - (1 - x) ** 3;
// The swing angle (degrees, relative to facing) at progress p: a short wind-up past `from`, then a fast strike to `to`.
export function swingAngle(a, p) {
  const s = a.strike, back = a.from - Math.sign(a.to - a.from || 1) * 12;
  if (p < s) return a.from + (back - a.from) * Math.sin((p / s) * Math.PI / 2);
  return back + (a.to - back) * easeOut(Math.min(1, ((p - s) / (1 - s)) * 1.6));
}

// v424: the share of a swing at which it lands (its head meets the ground or the rock): where swingAngle's eased
// strike has gone TOOL_CONTACT of the way from the wind-up to the end.
export function contactAt(a) {
  return a.strike + (1 - Math.cbrt(1 - TOOL_CONTACT)) / 1.6 * (1 - a.strike);
}
// v424: a swing's trail: its weapon's; the sword used as a sickle keeps the sword's, tools a faint one of their own.
const tipOf = (a) => (HAFTED.has(a.kind) ? HAFT : a.kind === 'sword' ? heldSize(a.key)[0] : 0);   // 187: how far the weapon in hand reaches, so its trail starts at its point
const trailOf = (a) => TRAILS[a.weapon] || (a.kind === 'sword' ? TRAILS.sword : TRAILS.tool);

// The local frame of the hand: origin at the hand, x along the facing direction (mirrored when facing left).
function handFrame(c, px, py, dir) {
  const [hx, hy] = HAND_ANCHORS[dir];
  c.translate(Math.round(px) + hx, Math.round(py) + hy);
  if (dir === 'left') c.scale(-1, 1);
  c.rotate(FACE[dir] * RAD);
}
// World position of a point at distance d along relative angle ang from the hand.
export function handPoint(px, py, dir, ang, d) {
  const [hx, hy] = HAND_ANCHORS[dir], t = (FACE[dir] + ang) * RAD;
  return { x: px + hx + Math.cos(t) * d * (dir === 'left' ? -1 : 1), y: py + hy + Math.sin(t) * d };
}

// v412: where the blade points on screen and how long it looks (1 = full). A sweep's arc lies on the ground, so its
// angle is projected onto the squashed ellipse; a foreshortened chop runs from behind the head (negative) to full.
export function bladePose(a, p) {
  const raw = swingAngle(a, p) + holdingOffset(a);
  if (a.chop) {
    const s = a.strike, e = p < s ? 0 : easeOut(Math.min(1, ((p - s) / (1 - s)) * 1.8));
    const len = p < s ? -CHOP.back * (0.8 + 0.2 * p / s) : -CHOP.back + (1 + CHOP.back) * e;
    const side = a.dir === 'left' || a.dir === 'right';   // 218: seen side on, raised means up over the shoulder (a negative length points the other way, so a positive angle is up)
    return { ang: side && len < 0 ? CHOP.over : raw, len: Math.abs(len) < 0.2 ? Math.sign(len || 1) * 0.2 : len };
  }
  if (!a.sweep) return { ang: raw, len: 1 };
  const t = (FACE[a.dir] + raw) * RAD, x = Math.cos(t), y = Math.sin(t) * SWEEP_SQUASH;
  return { ang: Math.atan2(y, x) / RAD - FACE[a.dir], len: Math.hypot(x, y) };
}

// 187: whether the thing in hand is behind the farmer's body, so it is drawn first. Facing away it is, as before. A
// weapon also by its swing: a sweep lies on the ground, so it is behind while it points up the screen (a spin passes
// behind you), and all the way round when we see your back; a chop is raised over the back first, behind you unless we see your back.
export function heldBehind(a) {
  const away = a.dir === 'up';
  if (a.kind !== 'sword' && !HAFTED.has(a.kind)) return away;
  const pose = bladePose(a, Math.min(1, a.t / a.dur));
  if (a.chop) return pose.len < 0 ? !away : away;
  if (away) return true;   // 331: held out in front of you from start to end, a spin too: its hands are out of sight
  if (a.sweep) return Math.sin((FACE[a.dir] + pose.ang) * RAD) < -0.05;
  return pose.ang < -75;   // 189: side on, the club's slam starts back over the shoulder
}

// 189: where the hand is at progress p of a weapon's swing, in px from the feet, as drawn on screen. The hand rides the
// swing on a bent arm (data/holding.js SWING_ARMS) instead of the weapon turning about a fist held still at the belt:
// round the shoulder with a sweep (on the ground's ellipse) or an upright swing, from over the shoulder to out in front
// with a chop, and out along the thrust with a stab. pivot: what the hand circles (null when it goes in a line).
export function swingHand(a, p) {
  if (UPRIGHT.has(a.kind)) return { x: HAND_ANCHORS[a.dir][0], y: HAND_ANCHORS[a.dir][1], pivot: null };   // a can or a pan is tipped, not swung
  const m = a.dir === 'left' ? -1 : 1, arm = SWING_ARMS[a.dir === 'left' ? 'right' : a.dir], [ax, ay] = HAND_ANCHORS[a.dir];
  if (a.thrust) { const out = Math.sin(p * Math.PI) * a.thrust, [ux, uy] = REACH[a.dir]; return { x: ax + ux * m * out, y: ay + uy * out, pivot: null }; }
  if (a.from === a.to) return { x: ax + arm.guard[0] * m, y: ay + arm.guard[1], pivot: null };   // held up: the sword's block
  if (a.chop) {
    const k = Math.max(0, Math.min(1, (bladePose(a, p).len + CHOP.back) / (1 + CHOP.back))), [r0, r1] = [arm.raised, arm.struck];
    return { x: (r0[0] + (r1[0] - r0[0]) * k) * m, y: r0[1] + (r1[1] - r0[1]) * k - Math.sin(k * Math.PI) * 2, pivot: null };
  }
  const t = (FACE[a.dir] + swingAngle(a, p) + holdingOffset(a)) * RAD, [sx, sy] = arm.pivot, squash = a.sweep ? SWEEP_SQUASH : 1;
  return { x: (sx + Math.cos(t) * arm.reach) * m, y: sy + Math.sin(t) * arm.reach * squash, pivot: [sx * m, sy], reach: arm.reach, squash };
}
// 189: the point of the weapon at progress p, in px from the feet: where its motes come off (systems/animation.js).
export function weaponTip(a, p) {
  const h = swingHand(a, p), pose = bladePose(a, p), t = (FACE[a.dir] + pose.ang) * RAD, L = tipOf(a) * pose.len;
  return { x: h.x + Math.cos(t) * L * (a.dir === 'left' ? -1 : 1), y: h.y + Math.sin(t) * L };
}

// 283: how far from the hand the light of a chop, a stab or a swing reaches (a swing's from its pivot), at full length.
const chopLight = (a) => Math.max(CHOP.reach, tipOf(a) + 6);
const stabLight = (a) => Math.max(STAB.reach, tipOf(a) + 4);
const arcLight = (a, h) => (h.reach || 0) + Math.max((a.reach || 12) + 3 - (h.reach || 0), tipOf(a) + 1.5);
// 283: the weapon and its light at progress p of a swing, as one line [x0, y0, x1, y1, half] in px from the feet (half: half the width of the wider of the two), as drawn: what
// a blow is judged by (systems/monsters.js), so a hit can never part from its picture. null before it strikes.
export function bladeLine(a, p) {
  if (p < a.strike) return null;
  const h = swingHand(a, p), pose = bladePose(a, p), m = a.dir === 'left' ? -1 : 1, t = (FACE[a.dir] + pose.ang) * RAD;
  const L = (a.thrust ? stabLight(a) * Math.sin(p * Math.PI) : a.chop ? chopLight(a) : a.trail ? arcLight(a, h) - (h.reach || 0) : tipOf(a)) * pose.len;
  const half = Math.max(CHOP.hit.half, heldSize(a.key)[1] / 2, a.thrust ? STAB.width / 2 : a.chop ? (trailOf(a).chop ?? CHOP.width) / 2 : 0);
  return [h.x, h.y, h.x + Math.cos(t) * L * m, h.y + Math.sin(t) * L, half];
}

// 187: how a frame's two passes share the trail: a cut that starts behind you trails there too, not across your face. A
// spin's circles you and a swing away from you would hide behind your head, so those stay in front.
// 189: a chop or a stab away from you comes out past your head, light and all.
export const trailBehind = (a) => (a.kind === 'sword' || HAFTED.has(a.kind)) && (a.dir === 'up' ? !!(a.chop || a.thrust) : !!a.sweep && !a.spin) && heldBehind(a);

// 331: what of a held thing goes before the body (behind) and after it (front): the one place that decides, for both
// farmers. The arms are never in front of a back: facing away they reach out on the far side of you, so your body hides
// them, whatever the thing in hand does. fold: the sprite's resting hands are put away once the body is there.
export function heldLayers(a) {
  const item = heldBehind(a), light = item && trailBehind(a), arms = item || a.dir === 'up';
  return {
    behind: { drawItem: item, drawEffects: light, drawArms: arms, fold: false },
    front: { drawItem: !item, drawEffects: !light, drawArms: !arms, fold: true },
  };
}
// 331: one layer of what a farmer at (x, y) has in hand: call it with 'behind', draw the body, then with 'front'.
export function drawCarried(c, a, x, y, look, layer) {
  const o = { ...heldLayers(a)[layer], look };
  if (layer === 'behind') { if (o.drawItem || o.drawArms) drawHeld(c, a, x, y, null, o); return; }
  drawHeldPose(c, { px: x, py: y, dir: a.dir, look }, (_, grip) => drawHeld(c, a, x, y, grip, o));
}

// The held tool for animation a {kind, t, dur, from, to, strike, dir, thrust, spin, weapon, trail, sweep, chop}.
// look: whose hands it is in, for a weapon's arms (189).
export function drawHeld(c, a, px, py, drawGrip, { drawItem = true, drawEffects = true, drawArms = true, fold = true, look = null } = {}) {
  if (armed(a, look)) { drawWeapon(c, a, Math.round(px), Math.round(py), { drawItem, drawEffects, drawArms, fold, look }); return true; }   // true: its hands are drawn
  const p = Math.min(1, a.t / a.dur);
  const pose = bladePose(a, p);
  if (drawEffects && a.trail && p > a.strike) drawLight(c, a, p, Math.round(px), Math.round(py));
  c.save();
  handFrame(c, px, py, a.dir);
  if (a.thrust) c.translate(Math.sin(p * Math.PI) * a.thrust, 0);
  drawTool(c, a, pose, drawItem);
  if (drawArms) drawGrip?.();
  c.restore();
  return !drawArms;   // true: no hand to close over it, it is out of sight
}
// A tool's picture in the hand's frame, turned to pose.
function drawTool(c, a, { ang, len }, drawItem = true) {
  if (UPRIGHT.has(a.kind)) { c.rotate(ang * RAD); if (drawItem) c.drawImage(sprite(a.kind, a.key), -3, -10); return; }   // held level and tilted
  if (len !== 1) { c.rotate(ang * RAD); c.scale(len, 1); c.rotate(45 * RAD); }   // v412: foreshortened
  else c.rotate((ang + 45) * RAD);
  if (drawItem) c.drawImage(sprite(artOf(a), a.key), -4, -12);
}
// 189: and the tools, from their hotbar pictures.
// 187: a weapon from its own in-hand drawing, turned pixel by pixel (heldArt.js). 189: with the arms that swing it, a
// sleeve from each shoulder to a fist closed on the grip; a two-handed weapon (SECOND_HAND) has the other hand on it
// too. The sprite's own arms hang still, so the hand of each arm in use is folded into its sleeve, after the body (fold).
function drawWeapon(c, a, x, y, { drawItem, drawEffects, drawArms, fold, look }) {
  const p = Math.min(1, a.t / a.dur), flat = a.kind === 'sword', pose = bladePose(a, p), h = swingHand(a, p), hx = x + Math.round(h.x), hy = y + Math.round(h.y);
  const grip = flat ? SECOND_HAND[String(a.key).split(':')[0]] ?? SECOND_HAND[a.weapon] : SECOND_HAND[a.kind], arms = look ? armsOf(look, a.dir) : null;
  if (arms && fold) { foldArm(c, x, y, arms.main, look); if (grip) foldArm(c, x, y, arms.off, look); }
  if (drawEffects && a.trail && p > a.strike) drawLight(c, a, p, x, y);
  if (drawEffects && a.thrust) drawStab(c, a, p, hx, hy);
  const m = a.dir === 'left' ? -1 : 1, t = (FACE[a.dir] + pose.ang) * RAD;
  const ox = hx + Math.round(Math.cos(t) * (grip || 0) * pose.len * m), oy = hy + Math.round(Math.sin(t) * (grip || 0) * pose.len);
  const reach = arms && drawArms;
  if (reach && grip) drawArm(c, x + arms.off.shoulder[0], y + arms.off.shoulder[1], ox, oy, look);
  if (drawItem) {
    c.save(); c.translate(hx, hy); if (m < 0) c.scale(-1, 1);
    if (flat) c.drawImage(heldPicture(a.key, FACE[a.dir] + pose.ang, pose.len), -HELD_C, -HELD_C);
    else { c.rotate(FACE[a.dir] * RAD); drawTool(c, a, pose); }
    c.restore();
  }
  if (!reach) return;
  drawArm(c, x + arms.main.shoulder[0], y + arms.main.shoulder[1], hx, hy, look);
  if (grip) drawFist(c, ox, oy, look);
  drawFist(c, hx, hy, look);
}
// v426: what a held tool is drawn as: coming down facing up or down (a chop), a tool whose head lies in the swing's
// plane (the pick's crossbar, the axe's blade) is seen end on, its head in line with the handle (data/animation.js
// SWINGS endOn); the hoe's blade lies across the swing and keeps its picture. The tool sheet holds the end-on art.
export const artOf = (a) => (a.chop && a.endOn && ready(TOOLS_SHEET.sheet) ? a.endOn : a.weapon || a.kind);
const REACH = { right: [1, 0], left: [1, 0], down: [0, 1], up: [0, -1] };   // the way an arm goes out, left mirrored
const UPRIGHT = new Set(['can', 'pan']);
const HAFTED = new Set(['hoe', 'pick', 'axe']);   // 189: swung overhead in both hands
// Whether a's hands are drawn on arms: a weapon once its drawing has loaded, and the tools when we know whose hands.
const armed = (a, look) => (a.kind === 'sword' ? !!heldFlat(a.key) : !!look && (HAFTED.has(a.kind) || UPRIGHT.has(a.kind)));
const HAFT = 13;   // px from the hand to a hafted tool's head
export function heldAngle(a, p) {
  return bladePose(a, p).ang;
}
function holdingOffset(a) {
  return UPRIGHT.has(a.kind) ? 0 : HOLDING_POSES[a.pose || 'oneHanded']?.swingOffset?.[a.dir] || 0;
}

// v280 (roadmap 93a): trails by weapon kind (data/animation.js TRAILS). The tool used as a sickle (no weapon) keeps
// the sword's. v412: a filled crescent, full width at the blade, tapering to a point behind it, its tail catching up
// with the blade once the strike is done; gold on a finisher. 189: in whole pixels (render/smear.js), in the weapon's
// own colours (WEAPON_LOOK), about the shoulder the arm swings from, so its edge runs exactly where the point goes.
const trailCols = (a) => {
  const tr = trailOf(a), own = WEAPON_LOOK[String(a.key).split(':')[0]];
  const glow = a.tier ? WEAPON_TIERS[a.tier - 1]?.glow : null;   // v282: the tier's colour on the rim
  return { core: '#ffffff', mid: a.fin || a.spin ? '#fff6d8' : own?.mid || tr.mid, rim: a.fin || a.spin ? tr.fin : glow || own?.rim || tr.rim };
};
// The light of animation a at progress p, for a farmer standing at (x, y).
function drawLight(c, a, p, x, y) {
  const tr = trailOf(a), swung = HAFTED.has(a.kind) || (a.kind === 'sword' && heldFlat(a.key)), m = a.dir === 'left' ? -1 : 1, k = (p - a.strike) / (1 - a.strike);
  const h = swung ? swingHand(a, p) : { x: HAND_ANCHORS[a.dir][0], y: HAND_ANCHORS[a.dir][1] }, cols = trailCols(a);
  c.save(); c.globalAlpha = tr.faint ?? 1;
  const pose = bladePose(a, p);
  if (a.chop) {   // v412: the chop, a tongue of light along the blade as it comes over from behind the head
    if (pose.len > 0.15) {
      const t = (FACE[a.dir] + pose.ang) * RAD;
      tongue(c, { x0: x + h.x, y0: y + h.y, ang: m < 0 ? Math.PI - t : t, L: chopLight(a) * pose.len, w: tr.chop ?? CHOP.width, cols, gone: Math.max(0, (k - 0.45) / 0.55) * 1.4 });
    }
    c.restore(); return;
  }
  const off = holdingOffset(a), now = swingAngle(a, p) + off, from = a.from + off, dn = Math.sign(a.to - a.from) || 1;
  const chase = Math.max(0, (k - 0.55) / 0.45), span = Math.min(tr.tail * (a.spin ? 2.4 : 1), Math.abs(now - from)) * (1 - chase);
  if (span > 4) {
    const [cx, cy] = h.pivot || [h.x, h.y], at = (deg) => { const t = (FACE[a.dir] + deg) * RAD; return m < 0 ? Math.PI - t : t; };
    crescent(c, { cx: x + cx, cy: y + cy, squash: a.sweep ? SWEEP_SQUASH : 1, tail: at(now - dn * span), tip: at(now + dn * 3),
      R: arcLight(a, h), w: tr.width + (a.fin ? 2 : 0), cols, gone: chase * 0.5 });
  }
  c.restore();
}
// v419: the dagger's stab (the lunging finisher and the Quick stab special): a thin tongue of light straight out from
// the hand (x, y) as the blade goes out, longest when it is furthest (data/animation.js STAB), and speed lines trailing
// beside the arm.
function drawStab(c, a, p, x, y) {
  const k = Math.sin(p * Math.PI), m = a.dir === 'left' ? -1 : 1, [ux, uy] = [REACH[a.dir][0] * m, REACH[a.dir][1]], cols = trailCols(a);
  if (k <= 0.15) return;
  tongue(c, { x0: x + ux * 2, y0: y + uy * 2, ang: Math.atan2(uy, ux), L: stabLight(a) * k, w: STAB.width, cols, gone: p > 0.6 ? (p - 0.6) * 2 : 0 });
  for (const [side, len] of [[-3, 7], [3, 5]]) for (let i = 1; i <= Math.round(len * k); i++) if (i % 4) r(c, x - ux * i + uy * side, y - uy * i + ux * side, 1, 1, i < 3 ? '#ffffff' : cols.rim);
}

// v281 (roadmap 93b): draws a figure through fn(c) on a scratch canvas and lays colour col over its pixels at alpha a,
// so the farmer reads red for a moment when hurt. (x, y): the feet; the figure fits in 48 x 56 px above them.
let tintCv = null;
export function drawTinted(c, x, y, col, a, fn) {
  if (typeof document === 'undefined') return fn(c);
  tintCv ||= Object.assign(document.createElement('canvas'), { width: 48, height: 56 });
  const g = tintCv.getContext('2d'), ox = Math.round(x) - 24, oy = Math.round(y) - 48;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 48, 56);
  g.translate(-ox, -oy); fn(g); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, 48, 56);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  c.drawImage(tintCv, ox, oy);
}

// The rod held out while a line is in the water; returns the tip for the line.
export function drawRod(c, px, py, dir, bend, drawGrip, drawPole = true) {
  const ang = -35 + bend;
  c.save(); handFrame(c, px, py, dir); c.rotate((ang + 45) * RAD); if (drawPole) c.drawImage(sprite('rodPole'), -4, -12); drawGrip?.(); c.restore();
  return handPoint(px, py, dir, ang, 13);
}

// The rod over the water with the hand that holds it, drawn after the body. 331: facing away the pole was drawn before it
// and the hand is out of sight, so this only finds the tip.
export function drawRodCarried(c, px, py, dir, bend, look) {
  const away = dir === 'up';
  let tip;
  drawHeldPose(c, { px, py, dir, look }, (_, grip) => { tip = drawRod(c, px, py, dir, bend, away ? null : grip, !away); return away; });
  return tip;
}

// Both arms up, the new thing held overhead (the crafted pose). x, y: the player's feet.
export function drawCrafted(c, px, py, item, p) {
  const x = Math.round(px) - 5, y = Math.round(py) - 15, lift = Math.round(Math.min(1, p * 4) * 3);
  r(c, x, y + 3, 1, 4, '#f0c8a0'); r(c, x + 9, y + 3, 1, 4, '#f0c8a0');
  const iy = y - 10 - lift;
  if (p > 0.15) { c.globalAlpha = 0.35 + 0.25 * Math.sin(p * 20); r(c, x - 2, iy - 2, 14, 14, '#fff1b8'); c.globalAlpha = 1; }
  if (item.kit) c.drawImage(sprite('kit', item.key), x - 3, iy - 3);
  else drawItem(c, item.key, x + 5, iy + 5);
}

// 301: an item in the air is the Bag's own icon (render/itemIcons.js), so whatever is drawn anew there is new here too.
const drawItem = (c, k, x, y) => c.drawImage(iconCanvas(k, ITEM_KIND[k]), Math.round(x) - 8, Math.round(y) - 8);

// Particles, rings, flying pickups and labels (fx is G.fx from systems/animation.js). v333: only those on map, the
// map being drawn; target(who) is where a pickup flies (you, or farmer two).
export function drawFx(c, fx, map, target) {
  for (const q of fx.parts) {
    if (q.map !== map) continue;
    c.globalAlpha = Math.max(0, Math.min(1, q.life / q.max * 1.5));
    if (q.slash) {   // v280: a blade's mark, thinning as it fades
      const k = q.life / q.max, h = q.len / 2 * (0.6 + 0.4 * k);
      c.globalAlpha = 1; gash(c, { x: Math.round(q.x), y: Math.round(q.y), ang: q.ang, len: h * 2, w: 1 + 3 * k, cols: { core: k > 0.35 ? '#ffffff' : q.col, rim: q.col } }); continue;
    }
    if (q.pow) { c.globalAlpha = 1; pow(c, { x: Math.round(q.x), y: Math.round(q.y), len: q.len, k: q.life / q.max, cols: { core: '#ffffff', rim: q.col } }); continue; }   // 189: a blunt blow
    if (q.star) {   // v412: a blade's hit flashes a four-pointed star
      const k = q.life / q.max, L = HIT_STAR.len * (1.4 - 0.6 * k), w = 1 + Math.round(k);
      c.globalAlpha = Math.min(1, k * 2); c.fillStyle = q.col;
      c.fillRect(Math.round(q.x - L), Math.round(q.y) - (w >> 1), Math.round(L * 2), w);
      c.fillRect(Math.round(q.x) - (w >> 1), Math.round(q.y - L), w, Math.round(L * 2));
      c.fillRect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 3); continue;
    }
    if (q.crack) {   // v420: cracks in the ground where a slam landed, on the ground plane, a dark line lit along one side
      const k = q.life / q.max, grow = Math.min(1, (1 - k) * 8);
      c.globalAlpha = Math.min(1, k * 1.8); c.lineCap = 'round';
      for (const [col, w, oy] of [['rgba(255,241,184,.5)', 1, -1], ['rgba(40,30,22,.75)', 1.5, 0]]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath();
        for (const [a, len, kink] of q.rays) {
          const L = len * grow, m = L * 0.5, b = a + kink;
          c.moveTo(q.x + Math.cos(a) * 2, q.y + oy + Math.sin(a) * 2 * SWEEP_SQUASH);
          c.lineTo(q.x + Math.cos(a) * m, q.y + oy + Math.sin(a) * m * SWEEP_SQUASH);
          c.lineTo(q.x + Math.cos(a) * m + Math.cos(b) * (L - m), q.y + oy + (Math.sin(a) * m + Math.sin(b) * (L - m)) * SWEEP_SQUASH);
        }
        c.stroke();
      }
      c.fillStyle = 'rgba(40,30,22,.6)'; c.beginPath(); c.ellipse(q.x, q.y, 3.5, 3.5 * SWEEP_SQUASH, 0, 0, Math.PI * 2); c.fill();   // the dent
      c.lineCap = 'butt'; continue;
    }
    if (q.ring) { c.strokeStyle = q.col; c.lineWidth = 1.5; c.beginPath(); c.ellipse(q.x, q.y, q.rad * (1 - q.life / q.max) + 2, (q.rad * (1 - q.life / q.max) + 2) * 0.55, 0, 0, Math.PI * 2); c.stroke(); continue; }
    const s = q.size * (q.shrink ? Math.max(0.3, q.life / q.max) : 1);
    r(c, Math.round(q.x - s / 2), Math.round(q.y - q.z - s / 2), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), q.col);
  }
  c.globalAlpha = 1;
  for (const u of fx.pickups) {
    if (u.map !== map || u.t < 0 || u.t >= u.pop + u.fly) continue;
    const S = target(u.who);
    let x, y;
    if (u.t < u.pop) {   // v123: pops up and bounces once where it came from, skipping a little sideways
      const k = u.t / u.pop, hop = k < 0.65 ? Math.sin(k / 0.65 * Math.PI) : Math.sin((k - 0.65) / 0.35 * Math.PI) * 0.3;
      x = u.x + u.sx * k; y = u.y - hop * PICKUP.popUp;
    } else {
      const k = (u.t - u.pop) / u.fly, e = k * k, x0 = u.x + u.sx;
      x = x0 + (S.x - x0) * e; y = u.y + (S.y - 14 - u.y) * e - Math.sin(k * Math.PI) * u.hop;
    }
    if (u.kit) c.drawImage(sprite('kit', u.key), Math.round(x) - 8, Math.round(y) - 8); else drawItem(c, u.key, x, y);
  }
  const FONT = 'bold 8px Verdana, sans-serif', BIG = 'bold 10px Verdana, sans-serif';
  c.font = FONT; c.textAlign = 'center'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(28,23,18,.9)';
  for (const f of fx.floats) {
    if (f.map !== map) continue;
    const k = 1 - f.life / f.max, y = Math.round(f.y - f.rise * easeOut(k) - (f.pop ? Math.sin(Math.min(1, k * 4) * Math.PI) * 3 : 0));
    c.globalAlpha = Math.min(1, f.life / f.max * 3);
    if (f.big) c.font = BIG;
    c.strokeText(f.text, Math.round(f.x), y); c.fillStyle = f.col; c.fillText(f.text, Math.round(f.x), y);
    if (f.big) c.font = FONT;
  }
  c.globalAlpha = 1; c.textAlign = 'start';
}
