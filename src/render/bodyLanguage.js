// 134f: idle poses (systems/bodyLanguage.js picks them). A stretch and a glance at a watch are frames of the person
// sheet (tools/sprites/person_full.py POSES: the arm itself moved, in its own sleeve), as are a head scratch, fanning the
// face and hugging yourself in the cold; a look turns the whole body (the sprite has no head of its own to turn); a
// yawn is the mouth open and the eyes shut, drawn over the face (no room for a hand at the mouth at this size). Rows are counted from the feet (px, py); a child's head is PERSON.bodies dy lower.
import { r } from './pixel.js';
import { EYE_INK } from '../data/people.js';
import { A, headDy } from './anchors.js';   // 181a

// 181a: the face's rows and columns from the sheet's anchors: the eye's top row (E) and the mouth's (M), the eyes'
// and mouth's columns facing you (ED, MD) and from the right (ER, MR; render/anchors.js). 181c: every column of an
// eye (ER from the side, back to front), the cheeks' row (C) and columns (CD, CR), and the head's outer columns (HL,
// HR), so a 16 x 32 face's two-pixel eyes shut whole and sweat and notes sit off its wider head.
const E = A.eye, M = A.mouth, ED = A.eyes.down, MD = A.mouths.down, ER = A.eyes.right, MR = A.mouths.right[0];
const C = A.cheek, CD = A.cheeks.down, CR = A.cheeks.right[0], [HL, HR] = A.head;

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
    case 'tap': {   // 180h: one foot up and down, quick, the other planted; from the side a small bob
      const up = on && Math.floor(k * 12) % 2 === 0;
      if (dir === 'left' || dir === 'right') return { ...still, rise: up ? 1 : 0 };
      return { ...still, step: up ? 1 : 0 };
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

// 327: a face, a yawn and a whistle draw a mouth of their own. The look to draw the body with while one shows: without
// the mouth picked, whose corners or teeth would stand beside it.
const MOUTHED = { face: [0.04, 0.97], yawn: [0.1, 0.9], whistle: [0.08, 0.92] };   // from and to, through each
const within = (kind, k) => k > MOUTHED[kind][0] && k < MOUTHED[kind][1];
export const ownMouth = (look, face, idle) => (look.mouth && ((face && within('face', face.k)) || (idle && MOUTHED[idle.kind] && within(idle.kind, idle.k))) ? { ...look, mouth: '' } : look);

// What an idle draws over the sprite, at the head as drawn (px, py: the feet, moved with the head): a yawn's mouth
// opening wide and the eyes squeezed shut (lids, not a blank face); a bead of sweat by the temple while they fan
// themselves. Face pixels from the sheet's anchors (181a, render/anchors.js): the eyes' lid row E and the row
// under it, the mouth between the cheeks on row M and the chin below it.
const EYE_WHITE = '#faf6ec', LID = '#3b2a20', MOUTH = '#5a2f2a', THROAT = '#8a3d36', SWEAT = '#8fc8ec', SHINE = '#e8f6ff', NOTE = '#3f3a5a', BLUSH = '#e48a86';
// 188: a side view's column dx is -FLIP - dx facing left: read from the eyes, as the left view is not a plain mirror.
const FLIP = -(Math.max(...ER) + Math.min(...A.eyes.left));
// 188: an eye painted out in skin, every row of it (and from the side the lash line, a row higher), before a closed lid.
const shutEye = (c, x, Y, side, skin) => r(c, x, Y + E - (side ? 1 : 0), 1, (A.eyeRows || 2) + (side ? 1 : 0), skin);
export function drawIdle(c, px, py, dir, look, kind, k) {
  if (dir === 'up') return;
  const X = Math.round(px), Y = Math.round(py) + headDy(look), side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const at = (dx) => (side < 0 ? X - FLIP - dx : X + dx);   // a side view's column, mirrored for the left
  if (kind === 'yawn' && within('yawn', k)) {
    const wide = k > 0.3 && k < 0.75, shut = k > 0.2 && k < 0.85;
    if (!side) {
      if (shut) { for (const ex of ED) shutEye(c, X + ex, Y, side, look.skin); for (const ex of ED) r(c, X + ex + (ex < 0 ? -1 : 0), Y + E + 1, 2, 1, LID); }
      r(c, X + MD[0], Y + M, MD.length, 1, MOUTH);
      if (wide) r(c, X + MD[0], Y + M + 1, MD.length, 1, THROAT);
    } else {
      if (shut) { for (const ex of ER) shutEye(c, at(ex), Y, side, look.skin); r(c, Math.min(at(ER[0] - 1), at(ER.at(-1))), Y + E + 1, ER.length + 1, 1, LID); }   // the lid back from the nose, clear of the mouth
      r(c, at(MR), Y + M, 1, 1, MOUTH);
      if (wide) r(c, at(MR), Y + M + 1, 1, 1, THROAT);
    }
  }
  if (kind === 'whistle' && within('whistle', k)) {   // 180h: pursed lips, a note rising and fading off to the side
    r(c, side ? at(MR) : X + MD[0], Y + M, 1, 1, MOUTH);
    const n = (k * 2) % 1, x = (side < 0 ? X + HL - 2 : X + HR + 1) + Math.round(n * 2) * (side < 0 ? -1 : 1), y = Y + E - 1 - Math.round(n * 5);
    if (n < 0.85) { r(c, x, y, 1, 2, NOTE); r(c, x - 1, y + 1, 1, 1, NOTE); r(c, x + 1, y, 1, 1, NOTE); }
  }
  if (kind === 'fan' && k > 0.2 && k < 0.95) {   // a bead of sweat just off the head (not on the cheek: that reads as a tear), sliding down
    const drop = Math.min(2, Math.floor((k - 0.2) * 4)), x = side ? at(HL - 2) : X + HL - 2, y = Y + E - 1 + drop;
    r(c, x, y, 1, 1, SHINE); r(c, x, y + 1, 1, 1, SWEAT);
  }
}

// A wave's frame: the hand back and forth, four times through the emote (data/emotes.js wave).
export const waveAct = (k) => (Math.floor(k * 8) % 2 ? 'wave2' : 'wave');

// 180h: a face (data/bodyLanguage.js FACES) over the face as drawn, k from 0 to 1 through it; nothing facing away.
// The same face pixels as a yawn: eyes at x -2 and +1 facing you, +2 from the side (rows -11 and -10), the mouth on
// row -9, the chin on -8. Every eye shape keeps its own pixels outside these. A surprise hops (faceLift).
export function drawFace(c, px, py, dir, look, kind, k) {
  if (dir === 'up' || !within('face', k)) return;
  const X = Math.round(px), Y = Math.round(py) + headDy(look), side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const at = (dx) => (side < 0 ? X - FLIP - dx : X + dx);
  const eyes = side ? ER.map(at) : ED.map((d) => X + d), eye = look.eyeColour || EYE_INK;
  const mouth = side ? [at(MR)] : MD.map((d) => X + d);
  if (kind === 'happy') {   // eyes creased up into arcs (the top a pixel up, its outer foot down), a smile, pink cheeks
    const out = side ? [at(ER[0] - 1)] : [X + ED[0] - 1, X + ED[ED.length - 1] + 1];
    for (const ex of eyes) { shutEye(c, ex, Y, side, look.skin); r(c, ex, Y + E + 1, 1, 1, LID); }   // 245: a row under the fringe, or the lids are lost in it
    for (const ox of out) r(c, ox, Y + E + 2, 1, 1, LID);
    for (const mx of mouth) r(c, mx, Y + M, 1, 1, MOUTH);
    for (const cx of side ? [at(CR)] : CD.map((d) => X + d)) r(c, cx, Y + C, 1, 1, BLUSH);
  } else if (kind === 'sad') {   // lids heavy, the mouth dropped to the chin's row, a tear sliding from the eye
    for (const ex of eyes) r(c, ex, Y + E, 1, 1, LID);
    for (const mx of mouth) { r(c, mx, Y + M, 1, 1, look.skin); r(c, mx, Y + M + 1, 1, 1, MOUTH); }
    const drop = Math.min(2, Math.floor(k * 4)), tx = side ? at(ER[0]) : X + ED[0];
    if (drop) r(c, tx, Y + E + 1 + drop, 1, 1, SWEAT);
  } else if (kind === 'surprised') {   // eyes open full height, the mouth a round O; 181c: two-pixel eyes all white
    // but the iris, a pupil on each eye's inner column (one-pixel eyes are all iris, as before)
    const inner = side ? [eyes[eyes.length - 1]] : [X + Math.max(...ED.filter((d) => d < 0)), X + Math.min(...ED.filter((d) => d >= 0))];
    for (const ex of eyes) { const col = inner.includes(ex) ? eye : EYE_WHITE; r(c, ex, Y + E, 1, 1, col); r(c, ex, Y + E + 1, 1, 1, col); }
    for (const mx of mouth) { r(c, mx, Y + M, 1, 1, MOUTH); r(c, mx, Y + M + 1, 1, 1, THROAT); }
  }
}
// How far a face lifts the body (a surprise is a quick hop), in pixels.
export const faceLift = (kind, k) => (kind === 'surprised' && k < 0.35 ? Math.round(Math.sin((k / 0.35) * Math.PI) * 2) : 0);
