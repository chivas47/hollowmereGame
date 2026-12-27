// 318: the tame animals (data/beasts.js): drawBeast, a farm animal or the horse from animals.png, and drawPet, a pet or
// the village cat from pets.png tinted to its look. Below, the shapes drawn in code until the sheets load.
import { r } from './pixel.js';
import { ready, sheet, tinted, frame } from './sheets.js';
import { ANIMALS, PETS, FRAMES } from '../data/beasts.js';

// draw() as it is, or mirrored about px
export function flipped(c, px, flip, draw) {
  if (!flip) return draw();
  c.save(); c.translate(Math.round(px) * 2, 0); c.scale(-1, 1); draw(); c.restore();
}
const stepping = (f) => FRAMES.walk.indexOf(f) % 2 === 1;   // the code art's one other pose

// An animal with its feet at (px, py). left: facing left; f: its frame (systems/beastLife.js frameOf).
export function drawBeast(c, kind, px, py, left, f = FRAMES.stand) {
  const A = ANIMALS, x = Math.round(px), y = Math.round(py);
  if (ready(A.sheet)) return flipped(c, x, left, () => frame(c, sheet(A.sheet).img, f, A.size, x + A.origin[0], y + A.origin[1], A.rows.indexOf(kind)));
  (CODE_ART[kind] || barnArt)(c, x, y, left, stepping(f), kind);
}

// The horse under a rider (render/sprites.js drawRider sits them on it): at a canter while it moves.
export const drawRidden = (c, px, py, dir, moving) => drawBeast(c, 'horse', px, py, dir === 'left', moving ? FRAMES.walk[Math.floor(performance.now() / 85) % 4] : FRAMES.stand);

// look: [body, accent]. hat: a PET_HATS colour or null.
const layersOf = (kind, [body, acc]) => [[`${kind}.body`, body], [`${kind}.acc`, acc],
  ...(kind === 'dog' ? [['dog.ear', acc === '#f4ead2' ? '#6e4626' : acc]] : []), [`${kind}.ink`, null]];
export function drawPet(c, kind, look, px, py, left, f = FRAMES.stand, hat = null) {
  const P = PETS, x = Math.round(px), y = Math.round(py), X = x + P.origin[0], Y = y + P.origin[1];
  if (!ready(P.sheet)) return petArt(c, x, y, left, stepping(f), kind, look, hat);
  flipped(c, x, left, () => {
    frame(c, tinted(P.sheet, P.layers, layersOf(kind, look), P.size), f, P.size, X, Y);
    if (!hat) return;
    const [hx, hy] = P.hat[kind][f];
    r(c, X + hx - 3, Y + hy, 7, 1, hat); r(c, X + hx - 2, Y + hy - 3, 5, 3, hat); r(c, X + hx - 2, Y + hy - 1, 5, 1, 'rgba(0,0,0,.25)');
  });
}

// ---- In code, until the sheets load ----
function henArt(c, px, py, left, step) {
  const x = Math.round(px) - 4, base = Math.round(py);
  const y = base - 9 - (step ? 1 : 0);
  r(c, x + 1, y + 3, 7, 4, '#f6f1e6'); r(c, x + 3, y + 4, 3, 2, '#e5ddd0');
  r(c, x + 2, y + 7, 1, 2, '#e9b44c'); r(c, x + 5, y + 7, 1, 2, '#e9b44c');
  const hx = left ? x : x + 5;
  r(c, hx, y, 3, 4, '#f6f1e6'); r(c, hx + 1, y - 1, 1, 1, '#d8484a');
  r(c, left ? hx - 1 : hx + 3, y + 1, 1, 1, '#e9b44c'); r(c, hx + 1, y + 1, 1, 1, '#2b211a');
  r(c, left ? x + 7 : x, y + 2, 2, 2, '#e5ddd0');
}
function coopArt(c, px, py, left, step, kind) {
  const x = Math.round(px) - 4, base = Math.round(py);
  const y = base - 9 - (step ? 1 : 0);
  if (kind === 'duck') {
    r(c, x + 1, y + 4, 7, 4, '#d8cfc0'); r(c, left ? x + 1 : x + 5, y + 4, 3, 4, '#7a4a32');
    r(c, x + 2, y + 8, 1, 1, '#e9933c'); r(c, x + 5, y + 8, 1, 1, '#e9933c');
    const hx = left ? x : x + 5;
    r(c, hx, y + 1, 3, 3, '#2f6b46'); r(c, left ? hx - 2 : hx + 3, y + 2, 2, 1, '#e9933c'); r(c, hx + 1, y + 2, 1, 1, '#2b211a');
  } else if (kind === 'rabbit') {
    r(c, x + 1, y + 4, 7, 5, '#e9e2d6'); r(c, left ? x + 7 : x, y + 5, 2, 2, '#ffffff');
    const hx = left ? x : x + 5;
    r(c, hx, y + 2, 3, 3, '#e9e2d6'); r(c, hx, y - 1, 1, 3, '#e9e2d6'); r(c, hx + 2, y - 1, 1, 3, '#e9e2d6'); r(c, hx + 2, y, 1, 2, '#e8b0b4');
    r(c, hx + 1, y + 3, 1, 1, '#2b211a');
  } else {
    r(c, x, y + 5, 9, 3, '#5f8a4a'); r(c, x + 2, y + 4, 5, 1, '#7fae5c'); r(c, x + 3, y + 3, 1, 1, '#a6cf72'); r(c, x + 5, y + 3, 1, 1, '#a6cf72');
    r(c, x + 1, y + 8, 1, 1, '#3f5f30'); r(c, x + 7, y + 8, 1, 1, '#3f5f30');
    const hx = left ? x - 2 : x + 8;
    r(c, hx, y + 5, 3, 2, '#5f8a4a'); r(c, left ? hx : hx + 2, y + 5, 1, 1, '#e9c46a');
    r(c, left ? x + 8 : x - 2, y + 6, 2, 1, '#5f8a4a');
  }
}
function bigArt(c, x, y, left, up, kind) {
  const step = (i) => (up && i % 2 ? -1 : 0);
  if (kind === 'sheep') {
    r(c, x + 2, y + 2, 10, 7, '#f1ede4'); r(c, x + 3, y + 1, 8, 1, '#f9f7f1'); r(c, x + 2, y + 8, 10, 1, '#d9d3c6');
    [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + step(i), '#3b3430'));
    const hx = left ? x - 1 : x + 11;
    r(c, hx, y + 2, 4, 4, '#3b3430'); r(c, left ? hx + 1 : hx + 2, y + 3, 1, 1, '#f1ede4');
  } else if (kind === 'pig') {
    r(c, x + 2, y + 4, 10, 5, '#eab0a8'); r(c, x + 3, y + 4, 8, 1, '#f3c6be');
    [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + step(i), '#c98d86'));
    const hx = left ? x - 1 : x + 11;
    r(c, hx, y + 3, 4, 4, '#eab0a8'); r(c, left ? hx - 1 : hx + 3, y + 5, 2, 2, '#d88d86'); r(c, left ? hx + 1 : hx + 2, y + 4, 1, 1, '#2b211a');
    r(c, hx + 1, y + 2, 2, 1, '#d88d86'); r(c, left ? x + 12 : x + 1, y + 4, 1, 1, '#d88d86');
  } else {
    r(c, x + 3, y + 1, 8, 5, '#4a4038'); r(c, x + 4, y + 2, 6, 3, '#6b5d50'); r(c, left ? x + 9 : x + 2, y + 1, 3, 2, '#f1ede4');
    r(c, x + 5, y + 6, 1, 5 + step(0), '#d9a46a'); r(c, x + 8, y + 6, 1, 5 + step(1), '#d9a46a');
    const nx = left ? x + 2 : x + 11;
    r(c, nx, y - 4, 1, 6, '#e3d6c4'); r(c, left ? nx - 1 : nx, y - 6, 2, 2, '#e3d6c4'); r(c, left ? nx - 2 : nx + 2, y - 5, 1, 1, '#e9933c');
  }
}
function barnArt(c, px, py, left, step, kind) {
  if (kind === 'sheep' || kind === 'pig' || kind === 'strider') {
    const x = Math.round(px) - 7, base = Math.round(py);
    return bigArt(c, x, base - 11 - (step ? 1 : 0), left, step, kind);
  }
  const x = Math.round(px) - 7, base = Math.round(py);
  const y = base - 11 - (step ? 1 : 0);
  const body = kind === 'cow' ? '#f4ead2' : '#c9b68e', spot = kind === 'cow' ? '#4a3b2e' : '#a08a64', leg = kind === 'cow' ? '#d9cfb8' : '#8f7a55';
  r(c, x + 2, y + 3, 10, 6, body);
  if (kind === 'cow') { r(c, x + 4, y + 4, 3, 2, spot); r(c, x + 8, y + 6, 3, 2, spot); }
  else r(c, x + 3, y + 3, 8, 1, spot);
  [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + (step && i % 2 ? -1 : 0), leg));
  const hx = left ? x - 1 : x + 11;
  r(c, hx, y + 1, 4, 5, body); r(c, left ? hx : hx + 2, y + 4, 2, 2, kind === 'cow' ? '#e2a0a0' : body);
  r(c, left ? hx + 1 : hx + 2, y + 2, 1, 1, '#2b211a');
  if (kind === 'cow') { r(c, hx, y, 1, 1, '#e8e0d0'); r(c, hx + 3, y, 1, 1, '#e8e0d0'); }
  else { r(c, hx + (left ? 2 : 1), y - 1, 1, 2, '#8f7a55'); r(c, hx + (left ? 0 : 3), y + 6, 1, 2, '#e8e0d0'); }
  r(c, left ? x + 12 : x + 1, y + 4, 1, 3, spot);
}
function petArt(c, px, py, left, step, kind, look, hat) {
  const x = Math.round(px) - 6, base = Math.round(py), [body, acc] = look;
  const y = base - 9 - (step ? 1 : 0);
  let hx, hy;
  if (kind === 'turtle') {
    r(c, x + 2, y + 4, 9, 4, body); r(c, x + 3, y + 3, 7, 1, body); r(c, x + 4, y + 5, 2, 1, acc); r(c, x + 7, y + 4, 2, 1, acc);
    [2, 9].forEach((lx) => r(c, x + lx, y + 8, 2, 1, '#8fae6a'));
    hx = left ? x - 1 : x + 11; hy = y + 5; r(c, hx, hy, 3, 3, '#8fae6a'); r(c, left ? hx : hx + 2, hy + 1, 1, 1, '#2b211a');
    hy -= 2;
  } else {
    const dog = kind === 'dog';
    r(c, x + 2, y + 4, 9, 4, body); r(c, x + 3, y + 7, 6, 1, acc);
    [3, 5, 8, 10].forEach((lx, i) => r(c, x + lx, y + 8, 1, 2 + (step && i % 2 ? -1 : 0), body));
    r(c, left ? x + 11 : x, y + (dog ? 3 : 1), 1, dog ? 2 : 4, body);   // tail
    hx = left ? x - 1 : x + 8; hy = y;
    r(c, hx, hy + 1, 5, 4, body); r(c, left ? hx : hx + 3, hy + 3, 2, 2, acc);
    if (dog) { r(c, left ? hx + 3 : hx, hy + 1, 2, 3, acc === '#f4ead2' ? '#6e4626' : acc); }
    else { r(c, hx, hy, 1, 1, body); r(c, hx + 4, hy, 1, 1, body); }
    r(c, left ? hx + 1 : hx + 3, hy + 2, 1, 1, '#2b211a');
  }
  if (hat) { r(c, hx, hy - 1, 5, 1, hat); r(c, hx + 1, hy - 3, 3, 2, hat); }
}
function horseArt(c, px, py, left, step) {
  const x = Math.round(px) - 9, base = Math.round(py);
  const y = base - 14, body = '#8a5a32', dark = '#5c371e';
  r(c, x + 3, y + 5, 12, 6, body); r(c, x + 4, y + 4, 10, 1, body);
  [4, 6, 12, 14].forEach((lx, i) => r(c, x + lx, y + 11, 1, 3 - (step && i % 2 ? 1 : 0), dark));
  const hx = left ? x - 1 : x + 14;
  r(c, hx, y, 4, 7, body); r(c, left ? hx : hx + 2, y + 5, 2, 2, dark); r(c, left ? hx + 1 : hx + 2, y + 2, 1, 1, '#2b211a');
  r(c, left ? hx + 3 : hx, y - 1, 1, 6, dark);   // mane
  r(c, left ? x + 15 : x + 2, y + 5, 1, 6, dark);   // tail
}
const CODE_ART = { chicken: henArt, duck: coopArt, rabbit: coopArt, mossback: coopArt, horse: horseArt };
