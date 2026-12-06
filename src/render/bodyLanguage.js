// 134f: idle poses (systems/bodyLanguage.js picks them). A stretch and a glance at a watch are frames of the person
// sheet (tools/sprites/person.py POSES: the arm itself moved, in its own sleeve); a look turns the whole body (the
// sprite has no head of its own to turn); a yawn is the mouth open and the eyes shut, drawn over the face (no room for a hand at the mouth at
// this size). Rows are counted from the feet (px, py); a child's head is PERSON.bodies dy lower.
import { r } from './pixel.js';
import { PERSON } from '../data/personSheet.js';
import { lookOf } from '../data/people.js';
import { drawBlink } from './sprites.js';

const MOUTH = '#5a2f2a';
const headDy = (look) => PERSON.bodies?.[lookOf(look).body]?.dy || 0;

// How an idle shows on the body: the way they face for now, a sideways shift (always 0: the feet never slide), a
// lift of the whole body (dy: up on the toes, a stamp), a shake of the top rows (ux: a shiver) and the sheet pose
// (act) if any. A stretch and a fan are front or back poses, so from the side they turn to you for them.
export function idlePose(kind, k, dir) {
  const still = { dir, dx: 0, dy: 0, ux: 0, act: null };
  if (kind === 'look') {
    const first = k < 0.5;
    if (dir === 'down' || dir === 'up') return { ...still, dir: first ? 'left' : 'right' };
    return { ...still, dir: first ? 'down' : dir };
  }
  const on = k > 0.08 && k < 0.92;   // a beat to lift the arm and lower it
  const front = dir === 'up' ? 'up' : 'down';
  if (kind === 'stretch') return { ...still, dir: front, act: on ? 'stretch' : null };
  if (kind === 'watch') return { ...still, act: on ? 'watch' : null };
  if (kind === 'scratch') return { ...still, act: on ? 'hathold' : null };
  if (kind === 'fan') return { ...still, dir: front, act: on ? (Math.floor(k * 14) % 2 ? 'wave2' : 'wave') : null };
  if (kind === 'rock') return { ...still, dy: (k > 0.15 && k < 0.42) || (k > 0.58 && k < 0.85) ? -1 : 0 };
  if (kind === 'stamp') return { ...still, dy: on && Math.floor(k * 8) % 2 ? -1 : 0 };
  if (kind === 'shiver') return { ...still, ux: on && Math.floor(k * 22) % 2 ? 1 : 0 };
  return still;
}

// What an idle draws over the sprite: a yawn's open mouth and shut eyes (not seen from behind).
export function drawIdle(c, px, py, dir, look, kind, k) {
  if (kind !== 'yawn' || dir === 'up' || k < 0.1 || k > 0.9) return;
  const X = Math.round(px), Y = Math.round(py) - 8 + headDy(look), wide = k > 0.3 && k < 0.7;
  drawBlink(c, px, py, dir, look);
  if (dir === 'down') r(c, X, Y, 1, wide ? 2 : 1, MOUTH);
  else r(c, dir === 'right' ? X + 2 : X - 3, Y, 1, wide ? 2 : 1, MOUTH);
}

// A wave's frame: the hand back and forth, four times through the emote (data/emotes.js wave).
export const waveAct = (k) => (Math.floor(k * 8) % 2 ? 'wave2' : 'wave');
