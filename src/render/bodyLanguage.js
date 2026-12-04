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

// How an idle shows on the body: the way they face for now, a sideways shift, and the sheet pose (act) if any.
// A stretch is a front or back pose, so from the side they turn to you for it.
export function idlePose(kind, k, dir) {
  if (kind === 'look') {
    const first = k < 0.5;
    if (dir === 'down' || dir === 'up') return { dir: first ? 'left' : 'right', dx: 0, act: null };
    return { dir: first ? 'down' : dir, dx: 0, act: null };
  }
  const on = k > 0.08 && k < 0.92;   // a beat to lift the arm and lower it
  if (kind === 'stretch') return { dir: dir === 'up' ? 'up' : 'down', dx: 0, act: on ? 'stretch' : null };
  if (kind === 'watch') return { dir, dx: 0, act: on ? 'watch' : null };
  return { dir, dx: 0, act: null };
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
