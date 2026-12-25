// The weapon in the farmer's hand (roadmap 187): weapons-held.png's flat drawings turned to the angle of a swing.
// Turning a small picture on the canvas tears its lines apart, so each angle is worked out from the drawing instead:
// every pixel takes the colour most of it lies over, and the outline goes on after the turn, always one clean pixel.
// Pictures are made as a swing first needs them and kept (angles and lengths are rounded to steps).
import { HELD_SHEET, WEAPONS_SHEET } from '../data/sprites.js';
import { WEAPON_SIZES } from '../data/weaponSheet.js';
import { ready, sheet, onSheet } from './sheets.js';

const TURNS = 64, LENGTHS = 10, SS = 4, KEPT = 600;   // angles in a full turn, lengths up to full, samples a side, pictures kept
const { w: W, h: H, hand: [HX, HY] } = HELD_SHEET;
export const HELD_C = 30, HELD_SIZE = HELD_C * 2 + 1;   // the hand's pixel in a turned picture, and its size

let flats = {}, turned = new Map();
onSheet((name) => { if (name === HELD_SHEET.sheet) { flats = {}; turned = new Map(); } });

// A weapon's flat drawing at a tier ('saber:1', data/sprites.js weaponArt): { px: RGBA, tip: px from the hand to its point }.
export function heldFlat(key) {
  if (flats[key]) return flats[key];
  const [k, t] = String(key).split(':'), row = WEAPONS_SHEET.order.indexOf(k);
  if (row < 0 || !ready(HELD_SHEET.sheet)) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(sheet(HELD_SHEET.sheet).img, Math.min(WEAPONS_SHEET.tiers - 1, +t || 0) * W, row * H, W, H, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data;
  return (flats[key] = { px, tip: heldSize(key)[0] });
}
// [long, wide] of a weapon in the hand, in px (data/weaponSheet.js), known before its sheet has loaded.
export function heldSize(key) { const [k, t] = String(key).split(':'), at = WEAPON_SIZES[k]; return at ? at[Math.min(at.length - 1, +t || 0)] : [0, 0]; }
export function tipOf(px) {
  for (let x = W - 1; x > HX; x--) for (let y = 0; y < H; y++) if (px[(y * W + x) * 4 + 3]) return x - HX;
  return 0;
}

// The outline beside a colour: a darker, warmer version of it (as tools/sprites/weapons.py darker()).
const dark = (v, w) => Math.floor(v * 0.42 + w * 0.12);

// A flat drawing turned rad clockwise about the hand and drawn len as long (negative: pointing the other way), as RGBA
// HELD_SIZE square with the hand's pixel at HELD_C, HELD_C.
export function turnFlat(px, rad, len = 1) {
  const S = HELD_SIZE, out = new Uint8ClampedArray(S * S * 4), cos = Math.cos(rad), sin = Math.sin(rad), body = new Uint8Array(S * S);
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const seen = new Map(); let full = 0, best = -1, most = 0;
    for (let i = 0; i < SS * SS; i++) {
      const dx = x - HELD_C + ((i % SS) + 0.5) / SS - 0.5, dy = y - HELD_C + (Math.floor(i / SS) + 0.5) / SS - 0.5;
      const u = Math.floor((dx * cos + dy * sin) / len + HX + 0.5), v = Math.floor(dy * cos - dx * sin + HY + 0.5);
      const at = (v * W + u) * 4;
      if (u < 0 || v < 0 || u >= W || v >= H || !px[at + 3]) continue;
      const c = (px[at] << 16) | (px[at + 1] << 8) | px[at + 2], n = (seen.get(c) || 0) + 1;
      seen.set(c, n); full++;
      if (n > most) { most = n; best = c; }
    }
    if (full < SS * SS * 0.4) continue;   // under half, so thin parts survive the turn
    const o = y * S + x; body[o] = 1; out.set([best >> 16, (best >> 8) & 255, best & 255, 255], o * 4);
  }
  for (let o = S; o < S * S - S; o++) {
    if (body[o]) continue;
    const by = [o - 1, o + 1, o + S, o - S].find((q) => body[q]);
    if (by !== undefined) out.set([dark(out[by * 4], 60), dark(out[by * 4 + 1], 36), dark(out[by * 4 + 2], 24), 255], o * 4);
  }
  return out;
}

// The picture of a weapon pointing deg degrees clockwise from right, drawn len as long (-1 to 1), or null until the
// sheet has loaded. Draw it with its HELD_C pixel on the hand.
export function heldPicture(key, deg, len = 1) {
  const flat = heldFlat(key);
  if (!flat) return null;
  const step = ((Math.round(deg / 360 * TURNS) % TURNS) + TURNS) % TURNS, l = Math.sign(len || 1) * Math.max(2, Math.round(Math.abs(len) * LENGTHS));
  const id = `${key}|${step}|${l}`;
  if (turned.has(id)) return turned.get(id);
  if (turned.size >= KEPT) turned.clear();
  const cv = document.createElement('canvas'); cv.width = cv.height = HELD_SIZE;
  cv.getContext('2d').putImageData(new ImageData(turnFlat(flat.px, step / TURNS * Math.PI * 2, l / LENGTHS), HELD_SIZE, HELD_SIZE), 0, 0);
  turned.set(id, cv);
  return cv;
}
