// 181a: where the game draws on a person, from the sheet (tools/sprites/person.py ANCHORS, written to PERSON.anchors),
// so no drawing code holds a row of its own and a person sheet of another size needs only its art and anchors.
// Rows are from the feet (negative, up); a body type's head is PERSON.bodies[body].dy lower (a child's, a petite
// build's) or higher (tall). Columns are from the centre: eyes(dir) and mouths(dir) list them for that view.
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';

export const A = PERSON.anchors;
export const TOP = PERSON.origin[1];   // the frame's top row, from the feet: emotes and the umbrella sit above it
export const headDy = (look) => PERSON.bodies?.[lookOf(look || {}).body]?.dy || 0;
export const eyeCols = (dir) => A.eyes[dir] || [];
export const mouthCols = (dir) => A.mouths[dir] || [];
// A side view's column beside the eye, outward (toward the back of the head), mirrored for the left.
export const sideOut = (dir) => (dir === 'left' ? 1 : -1);
