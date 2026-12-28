// 181a: where the game draws on a person, from the sheet (tools/sprites/person_full.py ANCHORS, written to PERSON.anchors),
// so no drawing code holds a row of its own and a person sheet of another size needs only its art and anchors.
// Rows are from the feet (negative, up); a body type's head is PERSON.bodies[body].dy lower (a child's, a petite
// build's) or higher (tall). Columns are from the centre: eyes(dir) and mouths(dir) list them for that view.
import { PERSON } from '../data/person.js';
import { lookOf } from '../data/people.js';
import { FLUTTER } from '../data/animation.js';

export const A = PERSON.anchors;
export const TOP = PERSON.origin[1];   // the frame's top row, from the feet: emotes and the umbrella sit above it
export const headDy = (look) => PERSON.bodies?.[lookOf(look || {}).body]?.dy || 0;
export const eyeCols = (dir) => A.eyes[dir] || [];
export const mouthCols = (dir) => A.mouths[dir] || [];
// A side view's column beside the eye, outward (toward the back of the head), mirrored for the left.
export const sideOut = (dir) => (dir === 'left' ? 1 : -1);
// The talk box's portrait and the pictures' faces, from the feet: the hat's top down to the shoulders. 183f: the
// sheet's own crop (PERSON.anchors.portrait) when it has one.
const [px, py, pw, ph] = A.portrait || [-7, -19, 14, 14];
export const PORTRAIT = { x: px, y: py, w: pw, h: ph };
// 330: how loose hair sways: its painted rows from `from` (of the frame) down are drawn `by` pixels downwind, the tips
// alone and then all of it below the eyes, by turns. Null when the wind is too light. t: seconds; x: where they stand.
export function hairSway(wind, t, x = 0) {
  if (!(Math.abs(wind) >= FLUTTER.from)) return null;
  const step = Math.floor(t * FLUTTER.rate - x / FLUTTER.length), all = ((step % 2) + 2) % 2 === 1;
  return { by: wind > 0 ? 1 : -1, from: all ? PERSON.h + A.mouth : A.shoulders };
}
