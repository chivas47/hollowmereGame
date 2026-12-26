// 134d: weather on a person, drawn over the sprite (systems/wardrobe.js decides who wears what): an umbrella held
// overhead with rain bouncing off it, breath on a cold day. (134f: the arms for these, and the hand on a hat in the
// wind, are poses of the person sheet: PERSON.poses umbrella and hathold.) Rows are counted from
// the feet (px, py); a child's head is PERSON.bodies dy lower.
import { stamped } from './stamp.js';
import { r } from './pixel.js';
import { walkSink } from './sprites.js';
import { PERSON } from '../data/person.js';
import { lookOf } from '../data/people.js';
import { WEATHERWEAR } from '../data/wardrobe.js';
import { shade } from '../systems/wardrobe.js';
import { A, TOP, headDy } from './anchors.js';   // 181a

// 183f: the canopy's rim sits CLEAR rows over the top of the head, its hair or its hat (PERSON.anchors.crowns, from the
// art); a sheet without crowns puts it at the frame's top.
const CLEAR = 3;
export const crownOf = (look) => {
  const C = A.crowns, L = lookOf(look || {});
  if (!C) return TOP;
  return Math.min(C.head ?? 0, C[`hair:${L.hair}`] ?? 0, L.hat ? C[`hat:${L.hat}`] ?? TOP + CLEAR : 0) - CLEAR;
};
const SHAFT = '#3a2f28', DROP = 'rgba(214,228,240,.85)';
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// The canopy is centred between the hand and the head. 183f: the shaft is drawn first, behind the person (part
// 'shaft'), so where it rises past a bigger head it goes behind it, never across the face; the rest after. The arm
// is the sheet's umbrella pose (hand at shoulder height, PERSON.poseHands), drawn by the person; the shaft runs up from
// the hand, with the crook of the handle just below it.
// 134g: toward: [dx, dy] to a friend sharing it; the canopy leans their way to cover them both.
// moving, walkT: walking, the umbrella goes up and down with the body's step (render/sprites.js walkSink).
export function drawUmbrella(c, px, py, dir, look, { wind = 0, t = 0, seed = 0, raining = true, toward = null, moving = false, walkT = 0, part = 'all' } = {}) {
  const X = Math.round(px), Y = Math.round(py) + walkSink(moving, walkT, look), [dx, dy] = (PERSON.bodies?.[lookOf(look).body]?.poseHands || PERSON.poseHands)?.umbrella?.[dir] || [4, -8], hx = X + dx, hy = Y + dy;   // 180d: a body type's own hand
  const sx = toward ? Math.max(-6, Math.min(6, Math.round(toward[0] / 2))) : 0, sy = toward ? Math.max(-7, Math.min(0, Math.round(toward[1] / 2))) : 0;
  const cx = Math.round((hx + X) / 2) + sx, rim = Y + crownOf(look) + headDy(look) + sy, col = look.umbrella, dark = shade(col), lit = shade(col, 1.25);
  const lean = Math.max(-1, Math.min(1, Math.round(wind)));
  const back = dir === 'left' ? 1 : dir === 'right' ? -1 : dx > 0 ? -1 : 1;   // the crook curls back towards the body
  if (part !== 'top') r(c, hx, rim + 1, 1, hy - rim - 1, SHAFT);   // the shaft, down into the fist
  if (part === 'shaft') return;
  // 308: the canopy and hand, the same as long as nothing they are placed by changes.
  const L = Math.min(hx, cx - 13) - 2, U = Math.min(hy, rim - 5), g = toward ? 4 : 0;   // 134g: wider over two
  stamped(c, `umbrella|${col}|${look.skin}|${lean}|${back}|${g}|${cx - hx}|${rim - hy}`, L, U, Math.max(hx, cx + 13) + 3 - L, Math.max(hy + 2, rim + 1) + 1 - U,
    (to, x, y) => canopy(to, { hx: x + hx - L, hy: y + hy - U, cx: x + cx - L, rim: y + rim - U, col, dark, lit, lean, back, g, skin: look.skin }));
  if (!raining) return;
  for (let i = 0; i < WEATHERWEAR.drops; i++) {   // drops land on the canopy and bounce off, outward
    const f = t * 1.8 + i * 0.37 + seed, n = Math.floor(f), k = f - n, off = Math.round((hash(n + i * 17 + seed) - 0.5) * 12);
    const side = off < 0 ? -1 : 1, surf = rim - 4 + Math.min(3, Math.floor(Math.abs(off) / 2));
    r(c, cx + off + Math.round(k * 2) * side, surf - Math.round(Math.sin(k * Math.PI) * 3), 1, 1, DROP);
  }
  const drip = (t * 1.3 + seed) % 1;   // and drip off the rim
  r(c, cx - 7 - g, rim + 1 + Math.round(drip * 5), 1, 1, DROP);
  r(c, cx + 7 + g, rim + 1 + Math.round(((drip + 0.5) % 1) * 5), 1, 1, DROP);
}
function canopy(c, { hx, hy, cx, rim, col, dark, lit, lean, back, g, skin }) {
  r(c, hx, hy, 1, 1, skin);               // the fist closed round it (over the shaft)
  r(c, hx, hy + 1, 1, 1, SHAFT); r(c, hx + back, hy + 2, 1, 1, SHAFT);   // the hooked handle under the fist
  const rows = [[7 + g, 0], [7 + g, -1], [6 + g, -2], [5 + g, -3], [3 + g, -4]];
  for (const [w, j] of rows) {
    const s = j <= -3 ? lean : 0;
    r(c, cx - w + s, rim + j, w * 2 + 1, 1, col);
    r(c, cx + w - 1 + s, rim + j, 2, 1, dark);   // shade on the right
    if (j < 0 && j > -4) r(c, cx - w + 1 + s, rim + j, 2, 1, lit);   // light from the top left
  }
  r(c, cx - 7 - g, rim, 15 + g * 2, 1, dark);   // the rim
  for (let k = -6 - g; k <= 6 + g; k += 4) r(c, cx + k, rim + 1, 1, 1, dark);   // rib tips
  r(c, cx + lean, rim - 5, 1, 1, SHAFT);   // the ferrule on top
}

// A puff of breath in front of the mouth, every few seconds, rising and fading (not seen from behind).
export function drawBreath(c, px, py, dir, look, t, seed = 0) {
  if (dir === 'up') return;
  const k = ((t + seed * 0.71) % WEATHERWEAR.breathEvery) / WEATHERWEAR.breathFor;
  if (k >= 1) return;
  const s = dir === 'left' ? -1 : 1, X = Math.round(px), Y = Math.round(py) + headDy(look);
  const go = Math.round(k * 2), x = (dir === 'down' ? X + 5 : X + s * 6) + go * s, y = Y + A.mouth - go, a = `rgba(236,240,246,${(0.75 * (1 - k)).toFixed(2)})`;
  if (k < 0.3) { r(c, x, y, 1, 1, a); return; }   // a wisp, then a little cloud that spreads as it fades
  r(c, x - 1, y, 3, 1, a); r(c, x, y - 1, 2, 1, a);
  if (k > 0.6) r(c, x - 1, y - 2, 2, 1, a);
}

// 134e: a splash at the feet, k from 0 to 1: a ring of water out to the sides and drops thrown up, falling back.
export function drawSplash(c, px, py, k) {
  const X = Math.round(px), Y = Math.round(py), out = Math.round(k * 3), up = Math.round(Math.sin(k * Math.PI) * 3);
  r(c, X - 2 - out, Y, 2, 1, DROP); r(c, X + 1 + out, Y, 2, 1, DROP);
  r(c, X - 3 - out, Y - up, 1, 1, DROP); r(c, X + 3 + out, Y - up - 1, 1, 1, DROP);
}
