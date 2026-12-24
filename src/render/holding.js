import { r } from './pixel.js';
import { HOLDING_POSES } from '../data/holding.js';
import { PERSON } from '../data/person.js';
import { lookOf, TOPS, jacketSleeve, DRESSES } from '../data/people.js';

// 134a: where a person's hands are in this frame, from the feet ([dx, dy], left to right): two facing you or away,
// the near one from the side. Taken from the sheet itself (tools/sprites/person_full.py writes PERSON.hands), on the same
// walking step as render/sprites.js, so a held thing sits in the hand the sprite draws.
export function handsOf(look, dir, moving = false, walkT = 0) {
  const step = moving ? PERSON.walk[Math.floor(walkT * 12) % PERSON.walk.length] : 0;
  return PERSON.hands[lookOf(look || {}).body][dir][step];
}

// The person sprite already supplies the arm and sleeve. Draw the object first, then
// close the existing hand over its grip point instead of adding a second limb.
// Animated object renderers may call drawGrip inside their own transform.
export function drawHeldPose(c, { px, py, dir, look, pose = 'oneHanded' }, drawObject) {
  const profile = HOLDING_POSES[pose];
  if (!profile) throw new RangeError(`Unknown holding pose: ${pose}`);
  if (typeof drawObject !== 'function') throw new TypeError('A held-object draw function is required');
  const hands = profile.hands.map((hand) => {
    const anchor = hand.anchor[dir];
    if (!anchor) throw new RangeError(`Unsupported holding direction: ${dir}`);
    return { x: Math.round(px) + anchor[0], y: Math.round(py) + anchor[1], pixels: hand.pixels };
  });

  let gripDrawn = false;
  const drawGrip = () => {
    if (gripDrawn) return;
    for (const hand of profile.hands) {
      const [x, y] = hand.objectOffset || [0, 0];
      drawPixels(c, x, y, hand.pixels, look);
    }
    gripDrawn = true;
  };

  c.save();
  try {
    const done = drawObject(c, drawGrip);   // 189: true when it drew its own hands (a weapon's arms)
    if (!gripDrawn && done !== true) {
      for (const hand of hands) drawPixels(c, hand.x, hand.y, hand.pixels, look);
    }
  } finally {
    c.restore();
  }
}

function drawPixels(c, x, y, pixels, look) {
  for (const [dx, dy, tone] of pixels) {
    r(c, x + dx, y + dy, 1, 1, tone === 'skin' ? look?.skin || '#e8b88f' : 'rgba(28,23,18,.3)');
  }
}

// ---- 189: the arms that swing a weapon ----
const LINE = '#1c1712', SHADE = 'rgba(28,23,18,.32)', SKIN = '#e8b88f';
// A person's sleeve: the shirt's colour, or a cardigan's or coat's worn over it; a dress leaves the arm bare (252).
export const sleeveOf = (look) => (look && jacketSleeve(look, look.jacket || look.outfit)) || (DRESSES.includes(look?.outfit) && look.skin) || TOPS[look?.top]?.sleeve || look?.shirt || '#7a6a58';
// Both arms standing still facing dir, from the sheet's hands: { main, off }, each { shoulder: [x, y], hand: [x, y, w, h],
// the box its resting hand fills (null out of sight) } in px from the feet. main is the one that holds things (HAND_ANCHORS' side).
export function armsOf(look, dir) {
  const [l, rt] = handsOf(look, dir), side = dir === 'left' || dir === 'right', ahead = dir === 'left' ? -1 : 1;
  const arm = ([x, y], inward, box) => ({ shoulder: [x + inward, y - 2], hand: box && [x + box[0], y + box[1], box[2], box[3]] });
  if (side) return { main: arm(l, 0, [dir === 'left' ? -2 : -1, -1, 3, 2]), off: arm(l, 2 * ahead, null) };   // the far arm is hidden
  return dir === 'up' ? { main: arm(l, 2, [0, 0, 1, 1]), off: arm(rt, -2, [0, 0, 1, 1]) } : { main: arm(rt, -1, [0, 0, 2, 1]), off: arm(l, 1, [-1, 0, 2, 1]) };
}
// Hides the hand hanging at rest in its sleeve: that arm is up, holding something.
export function foldArm(c, x, y, { hand }, look) {
  if (hand) r(c, x + hand[0], y + hand[1], hand[2], hand[3], sleeveOf(look));
}
// An arm from the shoulder (x0, y0) to a fist at (x1, y1): two px thick, outlined, bare at the wrist.
export function drawArm(c, x0, y0, x1, y1, look) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), pts = [];
  if (n < 2) return;
  const bare = lookOf(look || {}).arms === 'short' ? n * 0.4 : n - 2;   // short sleeves (data/people.js ARMS)
  for (let i = 0; i < n; i++) pts.push([Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), i >= bare ? look?.skin || SKIN : sleeveOf(look)]);
  for (const [x, y] of pts) { r(c, x - 1, y, 4, 2, LINE); r(c, x, y - 1, 2, 4, LINE); }
  for (const [x, y, col] of pts) r(c, x, y, 2, 2, col);
}
// A closed fist on the grip at (x, y).
export function drawFist(c, x, y, look) {
  const skin = lookOf(look || {}).arms === 'mittens' ? look.acc || look.skin : look?.skin || SKIN;
  r(c, x - 2, y - 1, 5, 3, LINE); r(c, x - 1, y - 2, 3, 5, LINE);
  r(c, x - 1, y - 1, 3, 3, skin); r(c, x - 1, y + 1, 3, 1, SHADE);
}
