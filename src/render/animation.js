// v74: animation art: the tool or weapon in the player's hand, particles, floating labels, pickups and the crafted pose.
// Tools reuse the hotbar icons (render/icons.js), rotated about the hand; the canvases are made on first draw (no DOM at load).
import { r } from './pixel.js';
import { drawIcon } from './icons.js';
import { heldFlat, heldPicture, HELD_C } from './heldArt.js';
import { drawForageArt } from './sprites.js';
import { CROPS } from '../data/crops.js';
import { FISH } from '../data/fish.js';
import { FORAGE } from '../data/forage.js';
import { FRUIT } from '../data/trees.js';
import { MINERALS } from '../data/minerals.js';
import { ITEMS } from '../data/items.js';
import { onSheet, ready } from './sheets.js';
import { TOOLS_SHEET, WEAPONS_SHEET } from '../data/sprites.js';
import { PICKUP, TRAILS, CHOP, STAB, SWEEP_SQUASH, HIT_STAR, TOOL_CONTACT } from '../data/animation.js';
import { WEAPON_TIERS } from '../data/guild.js';
import { HAND_ANCHORS, HOLDING_POSES } from '../data/holding.js';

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
const tipOf = (a) => (a.kind === 'sword' && heldFlat(a.key)?.tip) || 0;   // 187: how far the weapon in hand reaches, so its trail starts at its point
const trailOf = (a) => TRAILS[a.weapon] || (a.kind === 'sword' ? TRAILS.sword : TRAILS.tool);

// The local frame of the hand: origin at the hand, x along the facing direction (mirrored when facing left).
// v412: squash < 1 flattens screen height, for an arc that lies on the ground (a sweep).
function handFrame(c, px, py, dir, squash = 1) {
  const [hx, hy] = HAND_ANCHORS[dir];
  c.translate(Math.round(px) + hx, Math.round(py) + hy);
  if (squash !== 1) c.scale(1, squash);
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
    return { ang: raw, len: Math.abs(len) < 0.2 ? Math.sign(len || 1) * 0.2 : len };
  }
  if (!a.sweep) return { ang: raw, len: 1 };
  const t = (FACE[a.dir] + raw) * RAD, x = Math.cos(t), y = Math.sin(t) * SWEEP_SQUASH;
  return { ang: Math.atan2(y, x) / RAD - FACE[a.dir], len: Math.hypot(x, y) };
}

// 187: whether the thing in hand is behind the farmer's body, so it is drawn first. Facing away it is, as before. A
// weapon also by its swing: a sweep lies on the ground, so it is behind while it points up the screen (a spin passes
// behind you); a chop is raised over the back first, behind you unless we see your back.
export function heldBehind(a) {
  const away = a.dir === 'up';
  if (a.kind !== 'sword') return away;
  const pose = bladePose(a, Math.min(1, a.t / a.dur));
  if (a.chop) return pose.len < 0 ? !away : away;
  return a.sweep ? Math.sin((FACE[a.dir] + pose.ang) * RAD) < -0.05 : away;
}

// 187: how a frame's two passes share the trail: a cut that starts behind you trails there too, not across your face. A
// spin's circles you and a swing away from you would hide behind your head, so those stay in front.
export const trailBehind = (a) => a.kind === 'sword' && !!a.sweep && !a.spin && a.dir !== 'up' && heldBehind(a);

// The held tool for animation a {kind, t, dur, from, to, strike, dir, thrust, spin, weapon, trail, sweep, chop}.
export function drawHeld(c, a, px, py, drawGrip, { drawItem = true, drawEffects = true } = {}) {
  const p = Math.min(1, a.t / a.dur);
  const offset = holdingOffset(a), pose = bladePose(a, p), ang = pose.ang;
  if (drawEffects && a.trail && p > a.strike && !a.chop && a.sweep) {   // v412: a sweep's smear lies on the ground
    c.save(); handFrame(c, px, py, a.dir, SWEEP_SQUASH); drawTrail(c, a, p, swingAngle(a, p) + offset, offset); c.restore();
  }
  c.save();
  handFrame(c, px, py, a.dir);
  if (a.thrust) c.translate(Math.sin(p * Math.PI) * a.thrust, 0);
  if (drawEffects && a.trail && p > a.strike && a.chop) drawChop(c, a, p, ang, pose.len);
  else if (drawEffects && a.trail && p > a.strike && !a.sweep) drawTrail(c, a, p, ang, offset);   // the slash arc behind a weapon
  if (drawEffects && a.thrust) drawStab(c, a, p);
  if (a.kind === 'sword' && heldFlat(a.key)) {   // 187: a weapon from its own in-hand drawing, turned pixel by pixel (heldArt.js)
    c.rotate(-FACE[a.dir] * RAD);
    if (drawItem) c.drawImage(heldPicture(a.key, FACE[a.dir] + ang, pose.len), -HELD_C, -HELD_C);
    const out = a.thrust ? Math.round(Math.sin(p * Math.PI) * a.thrust) : 0, [ux, uy] = REACH[a.dir];
    if (!out || a.dir !== 'up') drawGrip?.(out, [ux, uy]);   // a stab's arm goes out with it; from behind, your body hides it
    c.restore(); return;
  }
  if (UPRIGHT.has(a.kind)) {
    c.rotate(ang * RAD); if (drawItem) c.drawImage(sprite(a.kind, a.key), -3, -10); drawGrip?.();
    c.restore(); return;
  }   // held level and tilted
  if (pose.len !== 1) { c.rotate(ang * RAD); c.scale(pose.len, 1); c.rotate(45 * RAD); }   // v412: foreshortened
  else c.rotate((ang + 45) * RAD);
  if (drawItem) c.drawImage(sprite(artOf(a), a.key), -4, -12);
  drawGrip?.();
  c.restore();
}
// v426: what a held tool is drawn as: coming down facing up or down (a chop), a tool whose head lies in the swing's
// plane (the pick's crossbar, the axe's blade) is seen end on, its head in line with the handle (data/animation.js
// SWINGS endOn); the hoe's blade lies across the swing and keeps its picture. The tool sheet holds the end-on art.
export const artOf = (a) => (a.chop && a.endOn && ready(TOOLS_SHEET.sheet) ? a.endOn : a.weapon || a.kind);
const REACH = { right: [1, 0], left: [1, 0], down: [0, 1], up: [0, -1] };   // the way an arm goes out, left mirrored
const UPRIGHT = new Set(['can', 'pan']);
export function heldAngle(a, p) {
  return bladePose(a, p).ang;
}
function holdingOffset(a) {
  return UPRIGHT.has(a.kind) ? 0 : HOLDING_POSES[a.pose || 'oneHanded']?.swingOffset?.[a.dir] || 0;
}

// v280 (roadmap 93a): trails by weapon kind (data/animation.js TRAILS). The tool used as a sickle (no weapon) keeps
// the sword's. v412: a filled crescent, full width at the blade, tapering to a point behind it, a soft rim round a
// bright core, its tail catching up with the blade once the strike is done; gold on a finisher.
function drawTrail(c, a, p, ang, offset = 0) {
  const tr = trailOf(a), from = a.from + offset, to = a.to + offset;
  drawSmear(c, a, p, ang, from, Math.sign(to - from) || 1, tr);
}
// A crescent from angle t0 (the tail, a point) to t1 (the blade, w px thick) at outer radius R, in degrees.
function crescent(c, t0, t1, R, w) {
  const n = 14;
  c.beginPath();
  for (let i = 0; i <= n; i++) { const t = (t0 + (t1 - t0) * i / n) * RAD; c.lineTo(Math.cos(t) * R, Math.sin(t) * R); }
  for (let i = n; i >= 0; i--) {
    const k = i / n, t = (t0 + (t1 - t0) * k) * RAD, rr = R - w * Math.sin(k * Math.PI / 2) ** 1.5;
    c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
  }
  c.closePath(); c.fill();
}
function drawSmear(c, a, p, ang, from, dn, tr) {
  const s = a.strike, k = (p - s) / (1 - s), chase = Math.max(0, (k - 0.55) / 0.45);   // the tail catches up late
  const span = Math.min(tr.tail * (a.spin ? 2.4 : 1), Math.abs(ang - from)) * (1 - chase);
  if (span <= 4) return;
  const tail = ang - dn * span, R = Math.max((a.reach || 12) + 3, tipOf(a) + 1), fin = a.fin || a.spin;
  const glow = a.tier && !fin ? WEAPON_TIERS[a.tier - 1]?.glow : null;   // v282: the tier's colour on the rim
  const fade = Math.min(1, 1.6 * (1 - p)) * (tr.faint ?? 1);
  c.save();
  c.globalAlpha = 0.75 * fade; c.fillStyle = fin ? tr.fin : glow || tr.rim; crescent(c, tail, ang + dn * 3, R + 1.5, tr.width + 2.5);
  c.globalAlpha = 0.95 * fade; c.fillStyle = '#ffffff'; crescent(c, tail + dn * span * 0.25, ang, R, tr.width);
  if (fin) { c.globalAlpha = 0.6 * fade; c.fillStyle = tr.fin; crescent(c, tail + dn * span * 0.5, ang, R - tr.width * 0.55, tr.width * 0.35); }
  if (tr.spark && p < 0.85) {   // a glint at the leading tip
    const t = ang * RAD; c.globalAlpha = fade; c.fillStyle = '#ffffff';
    c.fillRect(Math.round(Math.cos(t) * R) - 1, Math.round(Math.sin(t) * R) - 1, 3, 3);
  }
  c.restore();
}
// v412: a tongue of light along the blade, from the hand to L px out and `width` px across, with two speed lines
// across it; in the frame of the blade (x along it). The chop's and the stab's.
function drawTongue(c, a, L, width, fade) {
  const tr = trailOf(a), glow = a.tier ? WEAPON_TIERS[a.tier - 1]?.glow : null;
  fade *= tr.faint ?? 1;
  const tongue = (w, x1) => {
    c.beginPath(); c.moveTo(2, 0);
    c.quadraticCurveTo(x1 * 0.55, -w, x1 * 0.85, -w * 0.7); c.lineTo(x1 + 2, 0); c.lineTo(x1 * 0.85, w * 0.7);
    c.quadraticCurveTo(x1 * 0.55, w, 2, 0); c.fill();
  };
  c.globalAlpha = 0.5 * fade; c.fillStyle = a.fin ? tr.fin : glow || tr.rim; tongue(width / 2 + 1.5, L + 1.5);
  c.globalAlpha = 0.95 * fade; c.fillStyle = '#ffffff'; tongue(width / 2, L);
  c.globalAlpha = 0.5 * fade; c.fillRect(Math.round(L * 0.3), -width / 2 - 3, 1, width + 6);   // speed lines across
  c.fillRect(Math.round(L * 0.55), -width / 2 - 2, 1, width + 4);
}
// v412: the chop, the blade coming over from behind the head; len is its drawn length (data/animation.js CHOP).
function drawChop(c, a, p, ang, len) {
  if (len <= 0.15) return;
  c.save(); c.rotate(ang * RAD); drawTongue(c, a, Math.max(CHOP.reach, tipOf(a) - 2) * len, CHOP.width, Math.min(1, 1.8 * (1 - p))); c.restore();
}
// v419: the dagger's stab (the lunging finisher and the Quick stab special): a thin tongue of light straight out from
// the hand as the blade goes out, longest when it is furthest (data/animation.js STAB), and speed lines trailing
// behind the hand. Drawn in the hand's frame, so it points the way the farmer faces on every side.
function drawStab(c, a, p) {
  const k = Math.sin(p * Math.PI);
  if (k <= 0.15) return;
  c.save();
  drawTongue(c, a, STAB.reach * k, STAB.width, k);
  c.globalAlpha = 0.6 * k; c.fillStyle = a.fin ? TRAILS.dagger.fin : '#f4f6ff';
  for (const [off, len] of [[-3, 7], [3, 5]]) c.fillRect(-Math.round(len * k), off, Math.round(len * k), 1);
  c.restore();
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

// Both arms up, the new thing held overhead (the crafted pose). x, y: the player's feet.
export function drawCrafted(c, px, py, item, p) {
  const x = Math.round(px) - 5, y = Math.round(py) - 15, lift = Math.round(Math.min(1, p * 4) * 3);
  r(c, x, y + 3, 1, 4, '#f0c8a0'); r(c, x + 9, y + 3, 1, 4, '#f0c8a0');
  const iy = y - 10 - lift;
  if (p > 0.15) { c.globalAlpha = 0.35 + 0.25 * Math.sin(p * 20); r(c, x - 2, iy - 2, 14, 14, '#fff1b8'); c.globalAlpha = 1; }
  if (item.kit) c.drawImage(sprite('kit', item.key), x - 3, iy - 3);
  else drawItem(c, item.key, x + 5, iy + 5);
}

// A small picture of a bag item centred on cx, cy.
export function drawItem(c, k, cx, cy) {
  const x = Math.round(cx), y = Math.round(cy);
  if (FORAGE[k]) return drawForageArt(c, x - 8, y - 9, k);
  const crop = CROPS[k] || FRUIT[k];
  if (crop) { r(c, x - 3, y - 2, 6, 5, crop.color); r(c, x - 2, y - 3, 4, 1, crop.color); r(c, x - 2, y - 1, 1, 1, 'rgba(255,255,255,.5)'); r(c, x - 1, y - 5, 2, 2, crop.top || crop.leaf || '#6fb552'); return; }
  if (FISH[k]) { const f = FISH[k].color || '#9fb0a3'; r(c, x - 4, y - 1, 7, 3, f); r(c, x - 3, y - 2, 5, 1, f); r(c, x + 3, y - 2, 2, 5, f); r(c, x - 3, y - 1, 1, 1, '#1c1712'); return; }
  if (MINERALS[k]) { r(c, x - 3, y - 2, 6, 5, '#8f877e'); r(c, x - 2, y - 3, 4, 1, '#b5ada3'); r(c, x - 2, y - 1, 2, 1, '#d8d0c6'); return; }
  const it = ITEMS[k];
  if (it?.dish) { r(c, x - 4, y + 1, 8, 2, '#f4ead2'); r(c, x - 3, y - 2, 6, 3, '#d9893a'); r(c, x - 1, y - 3, 2, 1, '#f0b860'); return; }
  let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const col = `hsl(${h % 360},55%,62%)`;
  r(c, x - 2, y - 3, 4, 1, col); r(c, x - 3, y - 2, 6, 4, col); r(c, x - 2, y + 2, 4, 1, col); r(c, x - 2, y - 2, 1, 1, 'rgba(255,255,255,.7)');
}

// Particles, rings, flying pickups and labels (fx is G.fx from systems/animation.js). v333: only those on map, the
// map being drawn; target(who) is where a pickup flies (you, or farmer two).
export function drawFx(c, fx, map, target) {
  for (const q of fx.parts) {
    if (q.map !== map) continue;
    c.globalAlpha = Math.max(0, Math.min(1, q.life / q.max * 1.5));
    if (q.slash) {   // v280: a blade's mark, thinning as it fades
      const k = q.life / q.max, h = q.len / 2 * (0.6 + 0.4 * k), dx = Math.cos(q.ang) * h, dy = Math.sin(q.ang) * h;
      c.globalAlpha = Math.min(1, k * 1.6); c.strokeStyle = q.col; c.lineCap = 'round';
      c.lineWidth = 1 + 2 * k; c.beginPath(); c.moveTo(q.x - dx, q.y - dy); c.lineTo(q.x + dx, q.y + dy); c.stroke();
      c.lineCap = 'butt'; continue;
    }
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
