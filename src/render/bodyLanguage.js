// 134f: idle poses (systems/bodyLanguage.js picks them). A stretch and a glance at a watch are frames of the person
// sheet (tools/sprites/person.py POSES: the arm itself moved, in its own sleeve), as are a head scratch, fanning the
// face and hugging yourself in the cold; a look turns the whole body (the sprite has no head of its own to turn); a
// yawn is the mouth open and the eyes shut, drawn over the face (no room for a hand at the mouth at this size). Rows are counted from the feet (px, py); a child's head is PERSON.bodies dy lower.
import { r } from './pixel.js';
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';

const headDy = (look) => PERSON.bodies?.[lookOf(look).body]?.dy || 0;

// How an idle shows on the body: the way they face for now, a sideways shift (always 0: the feet never slide), the
// sheet pose (act) if any, and three ways the standing frame itself moves (render/sprites.js drawPerson):
//   rise  up on the toes: everything but the feet a pixel higher, the legs a pixel longer
//   step  a walking frame's legs while standing (a stamp: one foot up, then the other)
//   tilt  the head and shoulders a pixel higher (a yawn tips the head back)
// A stretch is a front or back pose, so from the side they turn to you for it.
export function idlePose(kind, k, dir) {
  const still = { dir, dx: 0, act: null, rise: 0, step: 0, tilt: 0 };
  const on = k > 0.08 && k < 0.92;   // a beat to lift the arm and lower it
  const swap = (a, b, rate) => (on ? (Math.floor(k * rate) % 2 ? b : a) : null);   // two frames, back and forth
  switch (kind) {
    case 'look': {
      const first = k < 0.5;
      if (dir === 'down' || dir === 'up') return { ...still, dir: first ? 'left' : 'right' };
      return { ...still, dir: first ? 'down' : dir };
    }
    case 'stretch': return { ...still, dir: dir === 'up' ? 'up' : 'down', act: on ? 'stretch' : null };
    case 'watch': return { ...still, act: on ? 'watch' : null };
    case 'scratch': return { ...still, act: swap('scratch', 'scratch2', 14) };
    case 'fan': return { ...still, act: swap('fan', 'fan2', 12) };
    case 'shiver': return { ...still, act: swap('hug', 'hug2', 16) };
    case 'rock': return { ...still, rise: (k > 0.12 && k < 0.42) || (k > 0.58 && k < 0.88) ? 1 : 0 };
    case 'stamp': {   // facing you or away, a walking frame lifts one foot then the other; from the side that frame is a
      const beat = on ? Math.floor(k * 8) % 4 : 1;   // full stride, so there they bob up and down on their toes instead
      if (dir === 'left' || dir === 'right') return { ...still, rise: beat % 2 ? 0 : 1 };
      return { ...still, step: [1, 0, 3, 0][beat] };
    }
    case 'yawn': return { ...still, tilt: k > 0.3 && k < 0.75 ? 1 : 0 };
    default: return still;
  }
}

// How a standing body is drawn now, from its idle pose, its weight (lean: -1, 0, 1) and its breath (0 or 1): the top
// rows' shift (render/sprites.js drawPerson upper) and the idle's rise or step. Up on the toes nothing else moves.
export function standing(pose, lean, breath) {
  if (pose.rise) return { rise: 1 };
  return { upper: { x: lean, y: pose.tilt ? -1 : breath }, step: pose.step || 0 };
}

// What an idle draws over the sprite, at the head as drawn (px, py: the feet, moved with the head): a yawn's mouth
// opening wide and the eyes squeezed shut (lids, not a blank face); a bead of sweat by the temple while they fan
// themselves. Face pixels, from the feet (tools/sprites/person.py): eyes at x -2 and +1 facing you (+2 from
// the side), rows -11 (lid) and -10; the mouth between the cheeks on row -9, the chin below it on -8.
const LID = '#3b2a20', MOUTH = '#5a2f2a', THROAT = '#8a3d36', SWEAT = '#8fc8ec', SHINE = '#e8f6ff';
export function drawIdle(c, px, py, dir, look, kind, k) {
  if (dir === 'up') return;
  const X = Math.round(px), Y = Math.round(py) + headDy(look), side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const at = (dx) => (side < 0 ? X - 1 - dx : X + dx);   // a side view's column, mirrored for the left
  if (kind === 'yawn' && k > 0.1 && k < 0.9) {
    const wide = k > 0.3 && k < 0.75, shut = k > 0.2 && k < 0.85;
    if (!side) {
      if (shut) for (const ex of [-2, 1]) { r(c, X + ex, Y - 11, 1, 1, look.skin); r(c, X + ex + (ex < 0 ? -1 : 0), Y - 10, 2, 1, LID); }
      r(c, X - 1, Y - 9, 2, 1, MOUTH);
      if (wide) r(c, X - 1, Y - 8, 2, 1, THROAT);
    } else {
      if (shut) { r(c, at(2), Y - 11, 1, 1, look.skin); r(c, Math.min(at(1), at(2)), Y - 10, 2, 1, LID); }   // the lid back from the nose, clear of the mouth
      r(c, at(3), Y - 9, 1, 1, MOUTH);
      if (wide) r(c, at(3), Y - 8, 1, 1, THROAT);
    }
  }
  if (kind === 'fan' && k > 0.2 && k < 0.95) {   // a bead of sweat just off the head (not on the cheek: that reads as a tear), sliding down
    const drop = Math.min(2, Math.floor((k - 0.2) * 4)), x = side ? at(-6) : X - 6, y = Y - 12 + drop;
    r(c, x, y, 1, 1, SHINE); r(c, x, y + 1, 1, 1, SWEAT);
  }
}

// A wave's frame: the hand back and forth, four times through the emote (data/emotes.js wave).
export const waveAct = (k) => (Math.floor(k * 8) % 2 ? 'wave2' : 'wave');
