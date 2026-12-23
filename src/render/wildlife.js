// v276 (roadmap 92a): the ground birds and the village pen's sheep and cows, from their sheets (data/sprites.js
// BIRDS_SHEET, PENSTOCK; tools/sprites/birds.py, wildlife.py), with the old code art until the sheets load.
import { BIRDS_SHEET, DUCKS_SHEET, PENSTOCK } from '../data/sprites.js';
import { ready, sheet, frame } from './sheets.js';
import { r } from './pixel.js';

// Draws frame f facing left when flip (mirrored about px).
function flipped(c, px, flip, draw) {
  if (!flip) return draw();
  c.save(); c.translate(Math.round(px) * 2, 0); c.scale(-1, 1); draw(); c.restore();
}

// A bird at its feet (px, py); its shadow is the engine's (systems/atmosphere.js casters, roadmap 179). f: the frame (see BIRDS_SHEET); left: facing left; lift: px above the ground.
// kind: its species, a row of the sheet; sp: its entry in data/atmosphere.js BIRD_SPECIES (the colours are the code art's).
export function drawBird(c, px, py, f, left, kind, sp, lift = 0) {
  const B = BIRDS_SHEET, x = Math.round(px), y = Math.round(py), row = B.rows.indexOf(kind);
  if (row >= 0 && ready(B.sheet)) {
    flipped(c, x, left, () => frame(c, sheet(B.sheet).img, f, B.size, x + B.origin[0], y + B.origin[1] - lift, row));
    return;
  }
  const [body, wing] = sp.colors;
  const s = left ? -1 : 1, yy = y - lift;   // before the sheet loads: the old shapes
  if (f >= 4 && f <= 7) { const up = f === 5 || f === 4; r(c, x - 2, yy - 3, 5, 2, body); r(c, x - 4, yy - (up ? 5 : 2), 3, 1, wing); r(c, x + 2, yy - (up ? 5 : 2), 3, 1, wing); return; }
  const down = f === 2 ? 1 : 0;
  r(c, x - 3, yy - 3, 5, 3, body); r(c, x - 2, yy - 2, 3, 1, wing); r(c, x + s - (s < 0 ? 1 : 0), yy - 5 + down * 2, 2, 2, body);
  r(c, x + 3 * s, yy - 4 + down * 2, 1, 1, '#e0a030'); r(c, x - 1, yy, 1, 1, '#5a3a20'); r(c, x + 1, yy, 1, 1, '#5a3a20');
}

// A duck on the water at (px, py). f: the frame (see DUCKS_SHEET).
export function drawLakeDuck(c, px, py, left, young, female, f = 0) {
  const x = Math.round(px), y = Math.round(py), scale = young ? 0.7 : 1, D = DUCKS_SHEET;
  if (ready(D.sheet)) {   // 215
    const half = (young ? 5 : 9) - (f === 2 ? (young ? 1 : 3) : 0), s = left ? -1 : 1;
    r(c, x - half, y + 2, half * 2, 1, 'rgba(14,44,62,.5)'); r(c, x - half + 2, y + 3, half * 2 - 4, 1, 'rgba(14,44,62,.28)');   // the hull, under the water
    if (f === 2) { r(c, x - half - 3, y + 3, 4, 1, 'rgba(220,239,247,.55)'); r(c, x + half - 1, y + 3, 4, 1, 'rgba(220,239,247,.55)'); }   // rings where it went under
    else { r(c, x - s * (half + 3) - 1, y + 2, 3, 1, 'rgba(220,239,247,.5)'); r(c, x - s * (half + 6) - 1, y + 4, 4, 1, 'rgba(220,239,247,.3)'); }   // its wake
    flipped(c, x, left, () => frame(c, sheet(D.sheet).img, f, D.size, x + D.origin[0], y + D.origin[1], D.rows.indexOf(young ? 'duckling' : female ? 'hen' : 'drake')));
    return;
  }
  const pixel = (dx, dy, w, h, color) => r(c, x + (left ? -dx - w : dx) * scale, y + dy * scale, w * scale, h * scale, color);
  const waterline = () => {
    const dy = young ? 0 : 1;
    pixel(-3, dy, 3, 1, 'rgba(50,101,119,.62)');
    pixel(1, dy, 2, 1, 'rgba(112,160,169,.48)');
  };
  pixel(-4, 2, 8, 1, 'rgba(24,66,79,.20)');
  pixel(-7, 1, 2, 1, 'rgba(220,239,237,.18)');
  pixel(6, 2, 2, 1, 'rgba(220,239,237,.12)');
  if (young) {
    pixel(-4, -2, 6, 1, '#b58b55'); pixel(-5, -1, 8, 1, '#b58b55');
    pixel(-4, 0, 6, 1, '#9d7548'); pixel(-3, -1, 2, 1, '#d6b77d');
    pixel(0, -5, 3, 2, '#8a643d'); pixel(1, -6, 2, 1, '#8a643d');
    pixel(1, -4, 1, 1, '#ead8ad'); pixel(3, -5, 2, 1, '#e0a030'); pixel(1, -5, 1, 1, '#493b2d');
    waterline();
    return;
  }
  if (female) {
    pixel(-3, -2, 6, 1, '#8b6846'); pixel(-5, -1, 9, 1, '#8b6846');
    pixel(-4, 0, 7, 1, '#725138'); pixel(-3, 1, 5, 1, '#51402f');
    pixel(-3, -1, 2, 1, '#b39168'); pixel(0, 0, 2, 1, '#b39168'); pixel(-1, 1, 1, 1, '#d5b78e');
    pixel(-2, -1, 2, 1, '#39739a'); pixel(-2, -2, 2, 1, '#f4ead2');
    pixel(0, -5, 3, 2, '#725138'); pixel(1, -6, 2, 1, '#725138'); pixel(1, -3, 2, 1, '#725138');
    pixel(1, -4, 1, 1, '#d5b78e'); pixel(3, -5, 2, 1, '#e0a030'); pixel(1, -5, 1, 1, '#493b2d');
    pixel(3, -2, 1, 1, '#51402f');
    waterline();
    return;
  }
  pixel(-3, -2, 6, 1, '#969d9a'); pixel(-5, -1, 9, 1, '#969d9a');
  pixel(-4, 0, 7, 1, '#7f8784'); pixel(-3, 1, 5, 1, '#6e7774');
  pixel(-5, -1, 2, 1, '#884b32'); pixel(-4, 0, 2, 1, '#884b32');
  pixel(-3, -1, 2, 1, '#286b9b'); pixel(-3, -2, 2, 1, '#f4ead2');
  pixel(1, -2, 2, 1, '#884b32'); pixel(1, -1, 1, 2, '#884b32');
  pixel(1, -3, 2, 1, '#24764b'); pixel(0, -5, 4, 2, '#24764b'); pixel(1, -6, 2, 1, '#45975d');
  pixel(0, -3, 1, 1, '#f4ead2'); pixel(4, -5, 2, 1, '#e0a030'); pixel(1, -5, 1, 1, '#493b2d');
  pixel(-6, -1, 2, 1, '#343b38');
  waterline();
}

// A pen animal at its feet. kind: 'sheep' or 'cow'; f: the frame (see PENSTOCK).
export function drawPenAnimal(c, px, py, kind, f, left) {
  const P = PENSTOCK, x = Math.round(px), y = Math.round(py), row = P.rows.indexOf(kind);
  if (row >= 0 && ready(P.sheet)) {
    flipped(c, x, left, () => frame(c, sheet(P.sheet).img, f, P.size, x + P.origin[0], y + P.origin[1], row));
    return;
  }
  const X = x - 8, Y = y - 13, ink = '#3a3028';   // before the sheet loads: the old shapes
  if (kind === 'cow') {
    r(c, X + 3, Y + 6, 9, 5, '#f4ead2'); r(c, X + 5, Y + 7, 3, 2, ink); r(c, X + (left ? 0 : 11), Y + 5, 3, 4, '#f4ead2');
    r(c, X + 4, Y + 11, 1, 3, ink); r(c, X + 10, Y + 11, 1, 3, ink);
  } else {
    r(c, X + 4, Y + 7, 7, 4, '#fffbe8'); r(c, X + (left ? 2 : 10), Y + 7, 3, 3, ink);
    r(c, X + 5, Y + 11, 1, 2, ink); r(c, X + 9, Y + 11, 1, 2, ink);
  }
}
