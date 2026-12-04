// 134d: weather on a person, drawn over the sprite (systems/wardrobe.js decides who wears what): an umbrella held
// overhead with rain bouncing off it, breath on a cold day, a hand holding a hat on in the wind. Rows are counted from
// the feet (px, py); a child's head is PERSON.bodies dy lower.
import { r } from './pixel.js';
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';
import { WEATHERWEAR } from '../data/wardrobe.js';
import { shade } from '../systems/wardrobe.js';
import { handsOf } from './holding.js';

const SHAFT = '#3a2f28', DROP = 'rgba(214,228,240,.85)';
const headDy = (look) => PERSON.bodies?.[lookOf(look).body]?.dy || 0;
const handCol = (look) => (look.mittens ? look.scarf || look.skin : look.skin);
// The hand that holds: from the sheet's hands (render/holding.js), the right of the two facing you, the left facing away.
function hand(look, dir, moving, walkT) {
  const hs = handsOf(look, dir, moving, walkT);
  return dir === 'up' ? hs[0] : hs[hs.length - 1];
}
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// The canopy is centred between the hand and the head, so the shaft runs beside the face, never across it.
export function drawUmbrella(c, px, py, dir, look, { moving = false, walkT = 0, wind = 0, t = 0, seed = 0, raining = true } = {}) {
  const X = Math.round(px), Y = Math.round(py), [dx, dy] = hand(look, dir, moving, walkT), hx = X + dx, hy = Y + dy;
  const cx = Math.round((hx + X) / 2), rim = Y - 20 + headDy(look), col = look.umbrella, dark = shade(col), lit = shade(col, 1.25);
  const lean = Math.max(-1, Math.min(1, Math.round(wind)));
  r(c, hx, rim + 1, 1, hy - rim - 1, SHAFT);   // the shaft, down to the hand
  r(c, hx, hy, 1, 1, handCol(look));           // the hand closed round it
  const rows = [[7, 0], [7, -1], [6, -2], [5, -3], [3, -4]];
  for (const [w, j] of rows) {
    const s = j <= -3 ? lean : 0;
    r(c, cx - w + s, rim + j, w * 2 + 1, 1, col);
    r(c, cx + w - 1 + s, rim + j, 2, 1, dark);   // shade on the right
    if (j < 0 && j > -4) r(c, cx - w + 1 + s, rim + j, 2, 1, lit);   // light from the top left
  }
  r(c, cx - 7, rim, 15, 1, dark);   // the rim
  for (let k = -6; k <= 6; k += 4) r(c, cx + k, rim + 1, 1, 1, dark);   // rib tips
  r(c, cx + lean, rim - 5, 1, 1, SHAFT);   // the ferrule on top
  if (!raining) return;
  for (let i = 0; i < WEATHERWEAR.drops; i++) {   // drops land on the canopy and bounce off, outward
    const f = t * 1.8 + i * 0.37 + seed, n = Math.floor(f), k = f - n, off = Math.round((hash(n + i * 17 + seed) - 0.5) * 12);
    const side = off < 0 ? -1 : 1, surf = rim - 4 + Math.min(3, Math.floor(Math.abs(off) / 2));
    r(c, cx + off + Math.round(k * 2) * side, surf - Math.round(Math.sin(k * Math.PI) * 3), 1, 1, DROP);
  }
  const drip = (t * 1.3 + seed) % 1;   // and drip off the rim
  r(c, cx - 7, rim + 1 + Math.round(drip * 5), 1, 1, DROP);
  r(c, cx + 7, rim + 1 + Math.round(((drip + 0.5) % 1) * 5), 1, 1, DROP);
}

// A puff of breath in front of the mouth, every few seconds, rising and fading (not seen from behind).
export function drawBreath(c, px, py, dir, look, t, seed = 0) {
  if (dir === 'up') return;
  const k = ((t + seed * 0.71) % WEATHERWEAR.breathEvery) / WEATHERWEAR.breathFor;
  if (k >= 1) return;
  const s = dir === 'left' ? -1 : 1, X = Math.round(px), Y = Math.round(py) + headDy(look);
  const go = Math.round(k * 2), x = (dir === 'down' ? X + 5 : X + s * 6) + go * s, y = Y - 9 - go, a = `rgba(236,240,246,${(0.75 * (1 - k)).toFixed(2)})`;
  if (k < 0.3) { r(c, x, y, 1, 1, a); return; }   // a wisp, then a little cloud that spreads as it fades
  r(c, x - 1, y, 3, 1, a); r(c, x, y - 1, 2, 1, a);
  if (k > 0.6) r(c, x - 1, y - 2, 2, 1, a);
}

// A hand up on the hat's brim against the wind: the arm raised beside the head, the hand at its side down in the sleeve.
export function drawHatHold(c, px, py, dir, look, { moving = false, walkT = 0 } = {}) {
  const X = Math.round(px), Y = Math.round(py), [dx, dy] = hand(look, dir, moving, walkT), hx = X + dx, brim = Y - 13 + headDy(look);
  r(c, hx, Y + dy, 1, 1, look.shirt);                   // the hand that was hanging is now up
  r(c, hx, brim + 2, 1, Y + dy - brim - 2, look.shirt);   // the raised sleeve
  r(c, hx, brim, 1, 2, handCol(look));                  // the hand on the brim
}
