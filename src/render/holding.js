import { r } from './pixel.js';
import { HOLDING_POSES } from '../data/holding.js';
import { PERSON } from '../data/person.js';
import { lookOf } from '../data/people.js';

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
  // 187: arm, how many px the hand is out from where it rests, along way (a stab): the sleeve and wrist behind it.
  const drawGrip = (arm = 0, way = [1, 0]) => {
    if (gripDrawn) return;
    for (let i = arm; i > 0; i--) {
      const x = -way[0] * i, y = -way[1] * i, w = way[1] ? 2 : 1, h = way[1] ? 1 : 2;
      r(c, x - (way[1] ? 1 : 0), y, w, h, i > 2 ? look?.shirt || '#4a78b8' : look?.skin || '#e8b88f');
      r(c, way[1] ? x + 1 : x, way[1] ? y : y + 2, 1, 1, 'rgba(28,23,18,.55)');
    }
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
