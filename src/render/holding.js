import { r } from './pixel.js';
import { HOLDING_POSES } from '../data/holding.js';
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';

// 134a: where a person's hands are in this frame, from the feet ([dx, dy], left to right): two facing you or away,
// the near one from the side. Taken from the sheet itself (tools/sprites/person.py writes PERSON.hands), on the same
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
    drawObject(c, drawGrip);
    if (!gripDrawn) {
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
