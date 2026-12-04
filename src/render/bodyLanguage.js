// 134f: idle poses drawn over a standing person (systems/bodyLanguage.js picks them). Arms are moved the same way as
// 134d's hand on the hat: the hand that hung at the side is covered in the sleeve, and the sleeve runs up to where the
// hand is now. Rows are counted from the feet (px, py); a child's head is PERSON.bodies dy lower.
import { r } from './pixel.js';
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';
import { handsOf } from './holding.js';

const GOLD = '#e0b84a', MOUTH = '#5a2f2a';
const headDy = (look) => PERSON.bodies?.[lookOf(look).body]?.dy || 0;
const handCol = (look) => (look.mittens ? look.scarf || look.skin : look.skin);

// How an idle moves the whole body: the way they face for now (look: one way, then the other) and a sideways shift.
export function idlePose(kind, k, dir) {
  if (kind === 'look') {
    const first = k < 0.5;
    if (dir === 'down' || dir === 'up') return { dir: first ? 'left' : 'right', dx: 0 };
    return { dir: first ? 'down' : dir, dx: 0 };
  }
  if (kind === 'shift') return { dir, dx: k > 0.15 && k < 0.85 ? (k < 0.5 ? 1 : -1) : 0 };
  return { dir, dx: 0 };
}

// Raise a hand ([dx, dy] from the feet, as PERSON.hands) to (tx, ty): the sleeve goes up its column, then across
// (facing you or away, where the hands are beside the head), or seen from the side, out in front first, then up,
// so it never crosses the face.
function raise(c, X, Y, [hx, hy], tx, ty, look, side = false) {
  const x = X + hx, y = Y + hy, cx = side ? tx : x, cy = side ? y : ty;
  r(c, x, y, 1, 1, look.shirt);
  if (cx !== x) r(c, Math.min(x, cx), y, Math.abs(cx - x) + 1, 1, look.shirt);
  if (y > ty) r(c, cx, ty, 1, y - ty, look.shirt);
  if (!side && tx !== x) r(c, Math.min(x, tx), ty, Math.abs(tx - x), 1, look.shirt);
  r(c, tx, ty, 1, 1, handCol(look));
}

// The arms of an idle (stretch, yawn, watch); look and shift need none.
export function drawIdle(c, px, py, dir, look, kind, k) {
  const X = Math.round(px), Y = Math.round(py), hy = headDy(look), hs = handsOf(look, dir);
  const near = dir === 'up' ? hs[0] : hs[hs.length - 1], s = dir === 'left' ? -1 : 1, side = dir === 'left' || dir === 'right';
  if (kind === 'stretch') {   // both arms up over the head, held at the top
    const up = Math.round(Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * 9) * (k < 0.85 ? 1 : (1 - k) / 0.15);
    for (const h of hs) raise(c, X, Y, h, side ? X + s * 5 : X + h[0], Y + h[1] - 3 - Math.round(up), look, side);
    return;
  }
  if (kind === 'yawn') {      // a hand to the open mouth (not seen from behind)
    if (dir === 'up' || k < 0.1 || k > 0.9) return;
    const my = Y - 8 + hy, mx = dir === 'down' ? X - 1 : X + s * 3;
    r(c, mx, my, 1, 1, MOUTH);
    raise(c, X, Y, near, dir === 'down' ? X + 1 : mx + s, my, look, side);
    return;
  }
  if (kind === 'watch') {     // a hand up at the chest, a watch in it
    if (k < 0.1 || k > 0.9) return;
    const wy = Y - 7 + hy;
    if (dir === 'up') { raise(c, X, Y, near, X - 2, wy, look); return; }   // from behind: the elbow out, no watch
    const wx = dir === 'down' ? X + 1 : X + s * 4;
    raise(c, X, Y, near, wx, wy, look, side);
    r(c, dir === 'down' ? wx - 1 : wx + s, wy, 1, 1, GOLD);
  }
}
