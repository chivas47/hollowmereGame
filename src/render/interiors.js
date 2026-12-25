// v97: the neighbours' cottages inside: room-by-room walls and floors, and every piece in a floor plan
// (data/interiors.js), drawn in code at its full size. X, Y: the top-left pixel of the piece's block of tiles;
// W, H: its size in pixels. Tall pieces stand against the wall above them and reach up into it.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { r, blink } from './pixel.js';
import { drawBed, tone } from './tiles.js';
import { drawFurniture } from './sprites.js';
import { ITEM_KIND } from '../data/bag.js';
import { iconCanvas } from './itemIcons.js';
import { PIECES, topRows } from '../data/interiors.js';
import { drawView, drawGarland, drawSill, POTS } from './decor/seasons.js';   // 231: what a room shows of the year
import { drawPicture, THINGS, HANGS, QUILTS, BOOKS, SURFACE, drawTops } from './decor/index.js';   // 229: what makes one piece differ from another
import { TILE } from '../data/tiles.js';

const INK = '#2b211a', CREAM = '#f4ead2', GLINT = 'rgba(255,255,255,.22)', SHADE = 'rgba(0,0,0,.18)';
// v299: a shade of a piece's colour (tone() for #rrggbb colours; anything else as it is)
const sh = (c, k) => (/^#[0-9a-f]{6}$/i.test(c) ? tone(c, k) : c);
const shadow = (c, X, Y, W, H) => r(c, X + 1, Y + H - 2, W - 2, 2, SHADE);

// A wooden box with a lit top edge, the base of many pieces.
const box = (c, x, y, w, h, a, b) => { r(c, x, y, w, h, a); r(c, x, y, w, 1, GLINT); r(c, x, y + h - 1, w, 1, b); };

// ---- The pieces. Each: (c, X, Y, W, H, a, b, p) ----
const ART = {
  bed: (c, X, Y, W, H, a, b) => drawBed(c, X, Y, W, H, a, b),   // v299: render/tiles.js, shared with the farmhouse bed
  // v299: a bedside cabinet: an overhanging top, two drawers with brass knobs, a shaded side and short feet
  nightstand: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.25), ad = sh(a, 0.78), ak = sh(a, 0.55);
    shadow(c, X, Y, W, H);
    r(c, X + 3, Y + 6, 10, 8, ak); r(c, X + 4, Y + 6, 8, 7, a); r(c, X + 11, Y + 6, 1, 7, ad);
    r(c, X + 2, Y + 4, 12, 3, ak); r(c, X + 3, Y + 4, 10, 1, al); r(c, X + 3, Y + 5, 10, 1, a);
    for (const dy of [7, 10]) { r(c, X + 4, Y + dy + 2, 7, 1, ak); r(c, X + 7, Y + dy, 2, 1, '#e9c46a'); r(c, X + 7, Y + dy + 1, 2, 1, '#a57a2a'); }
    r(c, X + 4, Y + 14, 1, 1, ak); r(c, X + 11, Y + 14, 1, 1, ak);
  },
  // v299: a tall wardrobe: a moulded crown, two panelled doors meeting in the middle, brass handles, a plinth with feet
  wardrobe: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.22), ad = sh(a, 0.78), ak = sh(a, 0.55);
    shadow(c, X, Y, W, H);
    const top = Y - 12, bot = Y + H - 2;
    r(c, X + 1, top, W - 2, bot - top, ak); r(c, X + 2, top + 1, W - 4, bot - top - 2, a); r(c, X + W - 3, top + 1, 1, bot - top - 2, ad);
    r(c, X, top - 2, W, 3, ak); r(c, X + 1, top - 2, W - 2, 1, al);   // the crown
    const dw = (W - 6) / 2;
    for (const dx of [X + 2, X + 4 + dw]) {
      r(c, dx + 1, top + 3, dw - 2, 7, ad); r(c, dx + 1, top + 3, dw - 2, 1, ak); r(c, dx + 1, top + 9, dw - 2, 1, al);
      r(c, dx + 1, top + 12, dw - 2, bot - top - 16, ad); r(c, dx + 1, top + 12, dw - 2, 1, ak); r(c, dx + 1, bot - 4, dw - 2, 1, al);
    }
    r(c, X + W / 2 - 1, top + 1, 2, bot - top - 4, ak);   // where the doors meet
    r(c, X + W / 2 - 3, Y - 2, 1, 4, '#e9c46a'); r(c, X + W / 2 + 2, Y - 2, 1, 4, '#e9c46a'); r(c, X + W / 2 - 3, Y + 1, 1, 1, '#a57a2a'); r(c, X + W / 2 + 2, Y + 1, 1, 1, '#a57a2a');
    r(c, X + 1, bot - 2, W - 2, 2, ak); r(c, X + 2, bot - 2, W - 4, 1, ad);   // the plinth
    r(c, X + 2, bot, 2, 1, ak); r(c, X + W - 4, bot, 2, 1, ak);
  },
  // v299: a washstand: a cabinet with a door, a china bowl of water on top, a jug standing beside it
  washstand: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.2), ad = sh(a, 0.78), ak = sh(a, 0.55);
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 6, 12, 9, ak); r(c, X + 3, Y + 6, 10, 8, a); r(c, X + 3, Y + 6, 10, 1, al);
    r(c, X + 4, Y + 8, 8, 5, ad); r(c, X + 4, Y + 8, 8, 1, ak); r(c, X + 10, Y + 10, 1, 1, '#e9c46a');   // the door
    r(c, X + 3, Y + 3, 8, 3, sh(b, 0.75)); r(c, X + 3, Y + 3, 8, 1, b); r(c, X + 4, Y + 3, 6, 1, '#9fc0d8'); r(c, X + 5, Y + 3, 2, 1, '#dcecf6');   // the bowl
    r(c, X + 11, Y - 1, 3, 5, b); r(c, X + 11, Y - 1, 1, 4, sh(b, 1.2)); r(c, X + 10, Y, 1, 1, b); r(c, X + 14, Y, 1, 2, sh(b, 0.75));   // the jug
  },
  // v299: a claw-footed bathtub: a rolled lip, water with a highlight, the taps at its head, feet at the corners
  tub: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.15), ad = sh(a, 0.8), ak = sh(a, 0.62);
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 3, W - 2, H - 5, ak); r(c, X + 2, Y + 3, W - 4, H - 6, a); r(c, X + 2, Y + 3, W - 4, 1, al); r(c, X + 2, Y + H - 4, W - 4, 1, ad);
    r(c, X + 4, Y + 5, W - 8, H - 10, '#7fa6c4'); r(c, X + 4, Y + 5, W - 8, 2, '#9fc0d8'); r(c, X + 5, Y + 7, 3, 1, '#dcecf6'); r(c, X + W - 8, Y + H - 7, 2, 1, '#bcd4e6');   // water
    r(c, X + 4, Y + 1, 4, 3, b); r(c, X + 4, Y + 1, 4, 1, sh(b, 1.3)); r(c, X + 5, Y + 4, 1, 1, sh(b, 0.6));   // taps
    for (const fx of [X + 2, X + W - 4]) { r(c, fx, Y + H - 3, 2, 2, b); r(c, fx, Y + H - 3, 1, 1, sh(b, 1.3)); }   // feet
  },
  // v299: a folding screen: three hinged panels, each framed, with a painted sprig and a lit edge
  screen: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 14, 15, 1, SHADE);
    [0, 5, 10].forEach((o, i) => { const y = Y - 8 + (i % 2); r(c, X + 1 + o, y, 5, 22, sh(b, 0.6)); r(c, X + 2 + o, y + 1, 3, 20, a); r(c, X + 2 + o, y + 1, 3, 1, sh(a, 1.2)); r(c, X + 3 + o, y + 6, 1, 6, sh(a, 0.7)); r(c, X + 2 + o, y + 8, 1, 1, '#5d8a4a'); r(c, X + 4 + o, y + 10, 1, 1, '#e2707a'); r(c, X + 1 + o, y, 1, 22, b); });
  },
  // v299: a kitchen run: a worktop with a lit edge and grain, a cupboard door with a sunk panel and knob per tile, a toe kick
  counter: (c, X, Y, W, H, a, b, p) => {
    const ad = sh(a, 0.78), ak = sh(a, 0.55), al = sh(a, 1.2), bl = sh(b, 1.15), bd = sh(b, 0.8);
    r(c, X, Y + 4, W, 11, ak); r(c, X, Y + 5, W, 9, a);
    r(c, X, Y + 1, W, 4, bd); r(c, X, Y + 1, W, 1, bl); r(c, X, Y + 2, W, 2, b); r(c, X, Y + 4, W, 1, ak);   // worktop
    for (let i = 0; i < W; i += 5) r(c, X + i + ((i * 7) % 3), Y + 2 + (i % 2), 2, 1, bd);
    for (let i = 0; i < W; i += T) {
      r(c, X + i + 2, Y + 6, 12, 7, ak); r(c, X + i + 3, Y + 7, 10, 5, ad); r(c, X + i + 3, Y + 7, 10, 1, ak); r(c, X + i + 3, Y + 11, 10, 1, al);
      r(c, X + i + 11, Y + 9, 1, 2, '#e9c46a'); r(c, X + i + 11, Y + 10, 1, 1, '#a57a2a'); r(c, X + i + 15, Y + 5, 1, 9, ak);
    }
    r(c, X, Y + 14, W, 2, '#3f2a1a');   // toe kick
  },
  sink: (c, X, Y, W, H, a, b) => {
    ART.counter(c, X, Y, W, H, a, b, {});
    r(c, X + 2, Y + 2, W - 4, 4, '#8d939a'); r(c, X + 3, Y + 3, W - 6, 2, '#9fc0d8');
    r(c, X + W / 2 - 1, Y - 4, 2, 6, '#5c6268'); r(c, X + W / 2 - 1, Y - 4, 5, 2, '#5c6268');   // pump spout
  },
  // v299: a cast-iron wood stove: its pipe up the wall, a lit top with a pot steaming, a firebox door with a glowing grate, feet
  stove: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.4), ad = sh(a, 0.8);
    r(c, X + 10, Y - 14, 3, 17, '#2b2f33'); r(c, X + 10, Y - 14, 1, 17, '#4a5058'); r(c, X + 9, Y - 6, 5, 1, '#1f2428');   // pipe and collar
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 2, 14, 12, '#1f2428'); r(c, X + 2, Y + 3, 12, 10, a); r(c, X + 2, Y + 3, 12, 1, al); r(c, X + 12, Y + 3, 2, 10, ad);
    r(c, X + 1, Y + 1, 14, 2, '#2b2f33'); r(c, X + 1, Y + 1, 14, 1, '#4a5058');   // the top plate
    const f = blink(220, 2);
    r(c, X + 3, Y + 6, 9, 6, '#1f2428'); r(c, X + 4, Y + 7, 7, 4, '#2a1a10');
    for (let x = X + 4; x < X + 11; x += 2) r(c, x, Y + 9, 1, 2, f ? '#e8862a' : '#d9644a');   // the grate glowing between bars
    r(c, X + 5, Y + 8, 5, 1, f ? '#ffd46a' : '#e8862a'); r(c, X + 11, Y + 8, 1, 2, '#c9a35a');   // flame, latch
    r(c, X + 2, Y + 14, 2, 1, '#1f2428'); r(c, X + 12, Y + 14, 2, 1, '#1f2428');   // feet
    if (!p.top) { r(c, X + 3, Y - 2, 7, 4, b); r(c, X + 3, Y - 2, 7, 1, sh(b, 1.25)); r(c, X + 2, Y - 2, 9, 1, '#3f3226'); r(c, X + 2, Y, 1, 1, '#3f3226'); r(c, X + 10, Y, 1, 1, '#3f3226'); }   // a pot with handles
    if (blink(400, 2)) r(c, X + 5, Y - 5, 1, 2, 'rgba(255,255,255,.5)'); else r(c, X + 7, Y - 6, 1, 2, 'rgba(255,255,255,.5)');
  },
  // v299: a cast-iron range: hob plates with rings, oven doors with brass handles, the firebox glowing, its flue
  range: (c, X, Y, W, H, a, b) => {
    r(c, X + W - 6, Y - 14, 3, 18, '#2b2f33'); r(c, X + W - 6, Y - 14, 1, 18, '#4a5058');
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 2, W - 2, 13, '#1f2428'); r(c, X + 2, Y + 5, W - 4, 9, a); r(c, X + 2, Y + 5, W - 4, 1, sh(a, 1.4));
    r(c, X + 1, Y + 2, W - 2, 3, '#2b2f33'); r(c, X + 1, Y + 2, W - 2, 1, '#4a5058');   // hob
    for (let i = 4; i < W - 8; i += 7) { r(c, X + i, Y + 3, 4, 1, '#5c6268'); }   // rings
    for (let i = 3; i < W - 12; i += 10) { r(c, X + i, Y + 7, 7, 6, '#1f2428'); r(c, X + i + 1, Y + 8, 5, 4, sh(a, 0.8)); r(c, X + i + 1, Y + 8, 5, 1, b); r(c, X + i + 2, Y + 10, 3, 1, '#c9a35a'); }   // oven doors
    const f = blink(220, 2);
    r(c, X + W - 12, Y + 7, 9, 6, '#1f2428'); for (let x = X + W - 11; x < X + W - 4; x += 2) r(c, x, Y + 9, 1, 3, f ? '#e8862a' : '#d9644a'); r(c, X + W - 10, Y + 8, 5, 1, f ? '#ffd46a' : '#e8862a');   // firebox
  },
  shelf: (c, X, Y, W, H, a, b, p, P) => {
    shadow(c, X, Y, W, H);
    box(c, X + 1, Y - 12, W - 2, H + 11, a, b);
    const rows = 3, hh = (H + 9) / rows, all = topRows(p);
    for (let i = 0; i < rows; i++) {
      const y0 = Y - 11 + i * hh, list = all[i] || all[0] || [];
      r(c, X + 2, y0, W - 4, hh - 2, '#3f2a1a');
      if (p.books) BOOKS[p.books](c, X + 2, Math.round(y0 + hh - 2), W - 4, i);   // 230: whose they are
      else if (P.books || !list.length) for (let x = X + 3; x < X + W - 4; x += 2) r(c, x, y0 + 1 + ((x * 7 + i) % 3), 2, hh - 4 - ((x * 7 + i) % 3), ['#b5452f', '#5f8fb5', '#e9c46a', '#5d8a4a', '#8a5aa8', '#c9b68e'][(x + i * 3) % 6]);
      else list.forEach((k, j) => THINGS[k](c, X + 2 + Math.round(((j + 0.5) * (W - 4)) / list.length), y0 + hh - 2));
      r(c, X + 2, y0 + hh - 2, W - 4, 1, b);
    }
  },
  // v299: a table; 272: a top of long planks with breadboard ends, grain and a knot or two, turned legs, an apron; a desk
  // is a leather-topped pair of pedestals with drawers; a cloth is a woven runner with a border, hanging over the edge.
  table: (c, X, Y, W, H, a, b, p, P) => {
    const al = sh(a, 1.2), am = sh(a, 1.08), ad = sh(a, 0.84), aj = sh(a, 0.68), bl = sh(b, 1.25), bk = sh(b, 0.55);
    shadow(c, X, Y, W, H);
    const top = Y + (H > T ? 3 : 4), th = H - (H > T ? 8 : 9), lb = Y + H - 1, foot = lb - top - th;
    if (P.desk) for (const dx of [X + 2, X + W - 12]) {   // a pedestal of drawers each side of the knees
      r(c, dx, top + th, 10, foot, bk); r(c, dx + 1, top + th + 2, 8, foot - 3, b); r(c, dx + 1, top + th + 2, 8, 1, bl); r(c, dx + 4, top + th + 3, 2, 1, '#e9c46a');
    } else for (const lx of [X + 2, X + W - 5]) { r(c, lx, top + th, 3, foot, bk); r(c, lx, top + th, 2, foot - 1, b); r(c, lx, top + th, 1, foot - 1, bl); }
    r(c, X, top, W, th + 2, bk); r(c, X + 1, top, W - 2, th, a);
    if (P.desk) { r(c, X + 3, top + 1, W - 6, th - 2, '#3f5a48'); r(c, X + 3, top + 1, W - 6, 1, '#2f4536'); r(c, X + 4, top + 2, W - 8, 1, '#c9a35a'); r(c, X + 4, top + th - 2, W - 8, 1, '#4c6b56'); }   // the leather, tooled in gold
    else for (let y = top, k = 0; y < top + th; y += 5, k++) {
      const h = Math.min(5, top + th - y);
      r(c, X + 4, y, W - 8, h, k % 2 ? am : a); if (y > top) r(c, X + 4, y, W - 8, 1, aj);
      for (let x = X + 7 + (k * 11) % 9, q = 0; x < X + W - 10; x += 13, q++) if (h > 3) { r(c, x, y + 2, 5 - (q % 2), 1, ad); r(c, x + 3, y + 3, 3, 1, ad); }
      if (k % 2 && h > 3 && W > 32) { r(c, X + W - 13 - k * 2, y + 2, 2, 1, aj); r(c, X + W - 14 - k * 2, y + 3, 1, 1, ad); }   // a knot
    }
    if (!P.desk) for (const ex of [X + 1, X + W - 4]) { r(c, ex, top, 3, th, am); r(c, ex === X + 1 ? ex + 3 : ex - 1, top, 1, th, aj); }   // the breadboard ends
    r(c, X + 1, top, W - 2, 1, al); r(c, X + 1, top + th, W - 2, 1, b); r(c, X + 1, top + th, W - 2, 1, sh(a, 0.92)); r(c, X + 1, top + th + 1, W - 2, 1, bk);
    if (p.cloth) {
      const k = p.cloth, kd = sh(k, 0.72), kl = sh(k, 1.18), L = X + W / 2 - 6, hh = th + 3;
      r(c, L, top, 12, hh, k); r(c, L, top, 1, hh, kd); r(c, L + 11, top, 1, hh, kd); r(c, L + 2, top, 1, hh, kl); r(c, L + 9, top, 1, hh, kl);
      for (let y = top + 3; y < top + th - 2; y += 6) { r(c, L + 5, y, 2, 3, kd); r(c, L + 4, y + 1, 4, 1, kd); r(c, L + 5, y + 1, 2, 1, kl); }
      r(c, L, top + th, 12, 1, kd); r(c, L, top + th + 2, 12, 1, kd); for (let i = 0; i < 12; i += 2) r(c, L + i, top + hh, 1, 1, k);   // over the edge, its fringe
    }
  },
  // v299: a chair with a spindled back, a cushioned seat and legs, facing down, up, left or right
  chair: (c, X, Y, W, H, a, b, p) => {
    const d = p.dir || 'down', bl = sh(b, 1.25), bk = sh(b, 0.6), al = sh(a, 1.2), ad = sh(a, 0.8);
    shadow(c, X + 2, Y, 12, H);
    const legs = () => { r(c, X + 4, Y + 11, 1, 4, b); r(c, X + 11, Y + 11, 1, 4, b); r(c, X + 4, Y + 14, 1, 1, bk); r(c, X + 11, Y + 14, 1, 1, bk); };
    const seat = (y) => { r(c, X + 3, y, 10, 4, bk); r(c, X + 4, y, 8, 3, a); r(c, X + 4, y, 8, 1, al); r(c, X + 4, y + 2, 8, 1, ad); };
    const back = (y, h) => { r(c, X + 4, y, 8, h, bk); r(c, X + 4, y, 8, 2, b); r(c, X + 4, y, 8, 1, bl); for (const sx of [6, 9]) r(c, X + sx, y + 2, 1, h - 2, b); r(c, X + 4, y + 2, 1, h - 2, b); r(c, X + 11, y + 2, 1, h - 2, b); };
    if (d === 'down') { back(Y + 1, 8); legs(); seat(Y + 8); }
    else if (d === 'up') { legs(); seat(Y + 6); back(Y + 7, 7); }
    else {
      const L = d === 'left', bx = L ? X + 11 : X + 3;
      legs(); seat(Y + 8);
      r(c, bx, Y + 1, 2, 14, bk); r(c, bx + (L ? 0 : 1), Y + 1, 1, 13, b); r(c, bx, Y + 1, 2, 1, bl);
      r(c, bx + (L ? -2 : 2), Y + 3, 2, 5, b); r(c, bx + (L ? -2 : 2), Y + 3, 2, 1, bl);
    }
  },
  // v299: a slatted bench: a back rail on posts, a seat of two lit planks, splayed legs with a stretcher
  // v357: facing up (dir 'up'), seen from behind: the seat further off, the back rail nearest you.
  bench: (c, X, Y, W, H, a, b, p = {}) => {
    const al = sh(a, 1.22), ad = sh(a, 0.78), bk = sh(b, 0.6), bl = sh(b, 1.2);
    shadow(c, X, Y, W, H);
    if (p.dir === 'up') {
      for (const lx of [X + 2, X + W - 4]) { r(c, lx, Y + 11, 2, 4, bk); r(c, lx, Y + 11, 1, 4, b); }
      r(c, X + 1, Y + 5, W - 2, 3, ad); r(c, X + 1, Y + 5, W - 2, 1, al);   // the seat, beyond the back
      for (let x = X + 3; x < X + W - 3; x += 6) r(c, x, Y + 7, 1, 2, b);
      r(c, X + 3, Y + 7, 1, 2, b); r(c, X + W - 4, Y + 7, 1, 2, b);
      r(c, X + 1, Y + 9, W - 2, 3, bk); r(c, X + 2, Y + 9, W - 4, 1, bl); r(c, X + 2, Y + 10, W - 4, 1, b);   // the back rail
      return;
    }
    r(c, X + 1, Y + 1, W - 2, 3, bk); r(c, X + 2, Y + 1, W - 4, 1, bl); r(c, X + 2, Y + 2, W - 4, 1, b);   // back rail
    for (let x = X + 3; x < X + W - 3; x += 6) r(c, x, Y + 4, 1, 2, b);
    r(c, X + 3, Y + 4, 1, 2, b); r(c, X + W - 4, Y + 4, 1, 2, b);
    r(c, X + 1, Y + 6, W - 2, 5, ad); r(c, X + 1, Y + 6, W - 2, 2, a); r(c, X + 1, Y + 6, W - 2, 1, al); r(c, X + 1, Y + 8, W - 2, 1, ad); r(c, X + 1, Y + 9, W - 2, 1, a); r(c, X + 1, Y + 10, W - 2, 1, sh(a, 0.6));
    for (const lx of [X + 2, X + W - 4]) { r(c, lx, Y + 11, 2, 4, bk); r(c, lx, Y + 11, 1, 4, b); }
    r(c, X + 4, Y + 13, W - 8, 1, bk);
  },
  // v299: logs by the fire; 272: a willow basket of split logs, their cut ends pale with rings, bark along the top
  woodpile: (c, X, Y, W, H, a, b) => {
    const bark = sh(b, 0.75), cut = '#dcb884', ring = '#a97c4a';
    shadow(c, X, Y, W, H);
    r(c, X + 3, Y + 1, 9, 3, bark); r(c, X + 3, Y + 1, 9, 1, a); r(c, X + 12, Y + 1, 2, 3, cut); r(c, X + 13, Y + 2, 1, 1, ring);   // one laid across
    for (const [u, v] of [[2, 4], [6, 3], [10, 4]]) { r(c, X + u, Y + v, 4, 5, bark); r(c, X + u, Y + v + 1, 4, 3, cut); r(c, X + u + 1, Y + v, 2, 5, cut); r(c, X + u + 1, Y + v + 1, 2, 2, ring); r(c, X + u + 1, Y + v + 1, 1, 1, '#f0d6a8'); }
    r(c, X + 1, Y + 8, 14, 7, '#5c4020');
    for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x += 2) r(c, X + 2 + x, Y + 9 + y, 2, 1, ((x / 2 + y) % 2) ? '#c9a35a' : '#94703a');
    r(c, X, Y + 7, 16, 2, '#94703a'); r(c, X, Y + 7, 16, 1, '#e0bd78'); r(c, X, Y + 9, 1, 3, '#94703a'); r(c, X + 15, Y + 9, 1, 3, '#5c4020');   // the rim, its handles
  },
  // v299: a sofa; 272: a rolled, buttoned back, plump cushions with a seam between, round arms, a throw pillow at one
  // end. From behind (dir up): the tops of the cushions over a panelled back with a welted seam and wooden feet.
  sofa: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.22), ad = sh(a, 0.8), ak = sh(a, 0.6), bl = sh(b, 1.25), bd = sh(b, 0.78), bk = sh(b, 0.5), n = Math.max(2, Math.round((W - 8) / 14)), cw = (W - 8) / n;
    shadow(c, X, Y, W, H);
    const arms = (y, h) => { for (const ax of [X, X + W - 5]) { r(c, ax, y + 1, 5, h - 1, bk); r(c, ax + 1, y, 3, 1, bk); r(c, ax + 1, y + 1, 3, 3, b); r(c, ax + 1, y + 1, 3, 1, bl); r(c, ax + 1, y + 5, 3, h - 6, bd); r(c, ax + 1, y + 5, 1, h - 6, b); } };
    r(c, X + 2, Y + 15, 2, 1, '#2e1c10'); r(c, X + W - 4, Y + 15, 2, 1, '#2e1c10');
    if ((p.dir || 'down') === 'down') {
      r(c, X + 2, Y - 3, W - 4, 13, bk); r(c, X + 3, Y - 4, W - 6, 1, bk); r(c, X + 3, Y - 3, W - 6, 11, b); r(c, X + 3, Y - 3, W - 6, 1, bl); r(c, X + 3, Y - 2, W - 6, 1, sh(b, 1.12)); r(c, X + 3, Y + 5, W - 6, 3, bd);
      for (let i = 7; i < W - 6; i += 6) { r(c, X + i, Y + 1, 1, 1, bk); r(c, X + i, Y, 1, 1, bd); r(c, X + i - 1, Y + 2, 1, 1, bd); r(c, X + i + 1, Y + 2, 1, 1, bd); }   // buttons, the cloth pulled in to them
      r(c, X + 3, Y + 7, W - 6, 8, ak);
      for (let i = 0; i < n; i++) { const u = X + 4 + Math.round(i * cw), w = Math.round((i + 1) * cw) - Math.round(i * cw) - 1; r(c, u, Y + 7, w, 5, a); r(c, u, Y + 7, w, 1, al); r(c, u + 1, Y + 8, w - 2, 1, sh(a, 1.1)); r(c, u, Y + 11, w, 1, ad); r(c, u, Y + 12, w, 2, ad); }
      arms(Y + 3, 12);
      const q = X + W - 13; r(c, q, Y + 2, 7, 6, sh('#e9c46a', 0.62)); r(c, q + 1, Y + 2, 5, 5, '#e9c46a'); r(c, q + 1, Y + 2, 5, 1, '#f4dc9a'); r(c, q + 3, Y + 4, 1, 1, '#b5452f');
    } else {
      r(c, X + 4, Y + 2, W - 8, 5, ak);
      for (let i = 0; i < n; i++) { const u = X + 4 + Math.round(i * cw), w = Math.round((i + 1) * cw) - Math.round(i * cw) - 1; r(c, u, Y + 3, w, 4, a); r(c, u, Y + 2, w, 1, al); }
      arms(Y + 1, 14);
      r(c, X + 2, Y + 6, W - 4, 9, bk); r(c, X + 3, Y + 5, W - 6, 1, bk); r(c, X + 3, Y + 6, W - 6, 2, b); r(c, X + 3, Y + 6, W - 6, 1, bl); r(c, X + 3, Y + 9, W - 6, 5, bd);   // the roll, the back under it
      for (let i = 0; i < n; i++) { const u = X + 4 + Math.round(i * cw), w = Math.round((i + 1) * cw) - Math.round(i * cw) - 1; r(c, u, Y + 9, w, 4, b); r(c, u, Y + 9, w, 1, sh(b, 1.12)); }
      for (let i = 4; i < W - 4; i += 3) r(c, X + i, Y + 14, 1, 1, bl);   // tacks along the foot
    }
  },
  // v299: an upholstered armchair: a buttoned back, rolled arms lit on top, a plump seat cushion, turned feet
  armchair: (c, X, Y, W, H, a, b, p) => {
    const d = p.dir || 'down', al = sh(a, 1.2), ad = sh(a, 0.78), ak = sh(a, 0.58), bk = sh(b, 0.6);
    shadow(c, X, Y, W, H);
    const feet = () => { r(c, X + 2, Y + 14, 2, 1, bk); r(c, X + 12, Y + 14, 2, 1, bk); };
    const arms = (y) => { for (const ax of [X + 1, X + 12]) { r(c, ax, y, 3, 14 - (y - Y), ak); r(c, ax, y, 3, 2, al); r(c, ax + 1, y + 2, 1, 12 - (y - Y), a); } };
    if (d === 'down') {
      feet(); r(c, X + 2, Y + 1, 12, 9, ak); r(c, X + 3, Y + 2, 10, 7, a); r(c, X + 3, Y + 2, 10, 1, al);
      r(c, X + 5, Y + 4, 1, 1, ad); r(c, X + 10, Y + 4, 1, 1, ad); r(c, X + 8, Y + 6, 1, 1, ad);   // buttons
      arms(Y + 6); r(c, X + 4, Y + 9, 8, 5, ak); r(c, X + 4, Y + 9, 8, 4, a); r(c, X + 4, Y + 9, 8, 1, al); r(c, X + 4, Y + 12, 8, 1, ad);
    } else if (d === 'up') {
      feet(); r(c, X + 4, Y + 4, 8, 4, a); r(c, X + 4, Y + 4, 8, 1, al); arms(Y + 4);
      r(c, X + 2, Y + 7, 12, 7, ak); r(c, X + 3, Y + 8, 10, 5, ad); r(c, X + 3, Y + 8, 10, 1, a);
    } else {
      const L = d === 'left';
      feet(); r(c, X + 2, Y + 4, 12, 10, ak); r(c, X + 3, Y + 5, 10, 8, a); r(c, X + 3, Y + 5, 10, 1, al);
      r(c, L ? X + 11 : X + 1, Y + 1, 4, 13, ak); r(c, L ? X + 12 : X + 2, Y + 2, 2, 11, a); r(c, L ? X + 12 : X + 2, Y + 2, 2, 1, al);   // the back
      r(c, X + 3, Y + 4, 10, 2, ak); r(c, X + 3, Y + 4, 10, 1, al); r(c, X + 3, Y + 12, 10, 2, ak);   // the arms
      r(c, L ? X + 4 : X + 6, Y + 7, 6, 4, a); r(c, L ? X + 4 : X + 6, Y + 7, 6, 1, al);
    }
  },
  // v299: a low table: a grained top with a lit edge, an apron, short turned legs
  lowtable: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ad = sh(a, 0.8), bk = sh(b, 0.6);
    shadow(c, X, Y, W, H);
    for (const lx of [X + 3, X + W - 5]) { r(c, lx, Y + 12, 2, 3, bk); r(c, lx, Y + 12, 1, 3, b); }
    r(c, X + 2, Y + 7, W - 4, 6, bk); r(c, X + 3, Y + 7, W - 6, 4, a); r(c, X + 3, Y + 7, W - 6, 1, al);
    for (let x = X + 5; x < X + W - 6; x += 7) r(c, x, Y + 9, 4, 1, ad);
    r(c, X + 3, Y + 11, W - 6, 1, b);
  },
  // v299: a stone fireplace up the wall: coursed stones with lit tops, a wooden mantel, a sooty firebox, logs and a fire
  hearth: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.18), ad = sh(a, 0.78);
    r(c, X, Y - 14, W, H + 14, ad); r(c, X + 1, Y - 14, W - 2, H + 13, a); r(c, X, Y - 14, W, 1, al);
    for (let j = -12, k = 0; j < H; j += 5, k++) { r(c, X + 1, Y + j + 3, W - 2, 1, ad); for (let i = (k % 2) ? 1 : 5; i < W - 1; i += 8) { r(c, X + i, Y + j - 1, 1, 4, ad); r(c, X + i + 1, Y + j - 1, 5, 1, al); } }
    r(c, X - 1, Y - 3, W + 2, 3, sh(b, 0.6)); r(c, X - 1, Y - 3, W + 2, 1, sh(b, 1.25)); r(c, X - 1, Y - 2, W + 2, 1, b);   // mantel
    r(c, X + 3, Y + 2, W - 6, H - 3, ad); r(c, X + 4, Y + 3, W - 8, H - 4, '#1f1812'); r(c, X + 4, Y + 3, W - 8, 2, '#2e241c');   // the opening, soot
    r(c, X + 6, Y + H - 4, W - 12, 2, '#5c371e'); r(c, X + 7, Y + H - 5, W - 14, 1, '#8a5a32');   // logs
    const f = blink(180, 3);
    r(c, X + 8, Y + H - 8, W - 16, 4, '#e8862a'); r(c, X + 10 + (f ? 1 : 0), Y + H - 11, W - 20, 4, '#ffd46a'); r(c, X + W / 2 - 1, Y + H - 13 + (f ? 1 : 0), 2, 3, '#fff3c4');
    r(c, X - 1, Y + H - 2, W + 2, 2, '#6a6e72'); r(c, X - 1, Y + H - 2, W + 2, 1, '#8d9196');   // the hearthstone
    if (G.outlook?.festival) drawGarland(c, X - 1, Y - 1, W + 2, G.outlook.festival);   // 231
  },
  // v299: a slatted crate: planks with dark gaps, nail heads, corner posts and a lit rim
  crate: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ad = sh(a, 0.78), ak = sh(a, 0.55);
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 5, W - 4, 10, ak); r(c, X + 3, Y + 6, W - 6, 8, a);
    for (const py of [Y + 8, Y + 11]) r(c, X + 3, py, W - 6, 1, ad);
    r(c, X + 3, Y + 6, W - 6, 1, al);
    for (const px of [X + 3, X + W - 5]) { r(c, px, Y + 6, 2, 8, ad); r(c, px, Y + 6, 1, 8, al); r(c, px + 1, Y + 7, 1, 1, '#2b211a'); r(c, px + 1, Y + 12, 1, 1, '#2b211a'); }
  },
  // v299: a woven basket: over-and-under rows, a lit rim, a bent handle, a cloth tucked in
  basket: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ad = sh(a, 0.75), ak = sh(a, 0.55), H1 = '#8a6a3a';
    shadow(c, X, Y, W, H);
    r(c, X + 4, Y + 3, 1, 5, H1); r(c, X + 11, Y + 3, 1, 5, H1); r(c, X + 5, Y + 2, 6, 1, H1); r(c, X + 5, Y + 2, 6, 1, sh(H1, 1.2));   // the handle
    if (!p.top) r(c, X + 5, Y + 6, 6, 3, b === H1 ? '#e2707a' : b); if (!p.top) r(c, X + 6, Y + 6, 2, 1, 'rgba(255,255,255,.3)');   // the cloth
    r(c, X + 3, Y + 8, 10, 7, ak); r(c, X + 4, Y + 9, 8, 5, a); r(c, X + 4, Y + 14, 8, 1, ak);
    for (let y = Y + 9; y < Y + 14; y++) for (let x = X + 4 + ((y - Y) % 2); x < X + 12; x += 2) r(c, x, y, 1, 1, ad);   // the weave
    r(c, X + 3, Y + 8, 10, 1, al); r(c, X + 3, Y + 9, 10, 1, a);   // the rim
  },
  // ---- on the walls ----
  // 231: the season outside (decor/seasons.js); in a room that is not yours, something on the sill and a festival's garland
  window: (c, X, Y, W, H, a, b, p) => {
    const t = G.S?.time ?? 720, night = t < 360 || t >= 1170, dusk = t >= 1080 && t < 1170;
    const wet = G.indoorRain, sky = night ? '#1e2a44' : wet ? (dusk ? '#8a7a7e' : '#7f93a3') : dusk ? '#e89a6a' : '#a3cfe6';
    r(c, X + 2, Y + 2, W - 4, H - 5, b); r(c, X + 3, Y + 3, W - 6, H - 7, sky);
    const out = G.outlook || {};
    if (!night && !wet) r(c, X + 4, Y + 4, 3, 2, 'rgba(255,255,255,.55)');
    drawView(c, X + 3, Y + 3, W - 6, H - 7, out, night ? 'night' : dusk ? 'dusk' : wet ? 'wet' : 'day');
    if (night && !wet && blink(900, 4)) r(c, X + W - 7, Y + 5, 1, 1, '#fffbe8');
    if (wet) rainOnGlass(c, X + 3, Y + 3, W - 6, H - 7, night);   // v100
    r(c, X + W / 2 - 1, Y + 3, 2, H - 7, b); r(c, X + 3, Y + Math.floor(H / 2) - 2, W - 6, 2, b);
    r(c, X + 1, Y + H - 4, W - 2, 3, b); r(c, X + 1, Y + H - 4, W - 2, 1, GLINT);   // sill
    r(c, X, Y + 1, 3, H - 6, a); r(c, X + W - 3, Y + 1, 3, H - 6, a); r(c, X, Y, W, 2, '#6e4626');   // curtains on a rail
    if (!out.own) { if (H > T) drawSill(c, p, X + 8, Y + H - 4, out); if (out.festival) drawGarland(c, X, Y + 1, W, out.festival); }
  },
  painting: (c, X, Y, W, H, a, b) => {
    const y = Y + (H > T ? 3 : 2), h = H - (H > T ? 7 : 5);
    r(c, X + 2, y, W - 4, h, b); r(c, X + 3, y + 1, W - 6, h - 2, '#bcd4e6');
    r(c, X + 3, y + h - 6, W - 6, 5, a); r(c, X + 5, y + h - 9, 4, 4, a); r(c, X + W - 7, y + 3, 3, 3, '#f6cf74');
    r(c, X + 2, y + h, W - 4, 1, SHADE);
  },
  // 232: a box shelf with a cloth on it, for the latest gift its owner loved (systems/keepsakes.js). 272: panelled at the
  // back, a dried sprig in a jar on it until there is one.
  keepsake: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.25), bd = sh(b, 0.7), back = sh(a, 0.62);
    r(c, X - 1, Y - 2, 18, 18, bd); r(c, X, Y - 1, 16, 15, back); r(c, X, Y - 1, 16, 2, sh(a, 0.42)); r(c, X, Y + 1, 1, 13, sh(a, 0.48));
    for (const i of [5, 10]) r(c, X + i, Y + 1, 1, 13, sh(a, 0.52));   // the boards at the back
    r(c, X - 1, Y - 2, 18, 1, al); r(c, X - 1, Y - 1, 1, 15, a); r(c, X + 16, Y - 1, 1, 15, b);
    const gift = G.S?.npcs?.[p.by]?.shown;
    if (!gift) {
      r(c, X + 6, Y + 8, 4, 5, '#8fb0b8'); r(c, X + 6, Y + 8, 1, 4, '#cfe3e6'); r(c, X + 6, Y + 7, 4, 1, '#5f7f88');
      r(c, X + 7, Y + 3, 1, 5, '#7a8a4a'); r(c, X + 9, Y + 4, 1, 4, '#7a8a4a'); r(c, X + 5, Y + 4, 1, 3, '#7a8a4a');
      r(c, X + 6, Y + 2, 2, 2, '#e3cf9a'); r(c, X + 9, Y + 3, 2, 2, '#d9a05a'); r(c, X + 4, Y + 3, 2, 2, '#d9a05a');
    }
    r(c, X + 2, Y + 13, 12, 1, '#f4ead2'); r(c, X - 2, Y + 14, 20, 2, a); r(c, X - 2, Y + 14, 20, 1, al); for (let i = 2; i < 14; i += 2) r(c, X + i, Y + 14, 1, 1, '#f4ead2');
    r(c, X - 1, Y + 16, 18, 1, SHADE);
    if (gift) c.drawImage(iconCanvas(gift, ITEM_KIND[gift]), X, Y - 1);
  },
  // v299: a wall shelf: a lit board on two carved brackets, its shadow on the wall
  wallshelf: (c, X, Y, W, H, a, b, p) => {
    r(c, X + 2, Y + 13, W - 4, 1, SHADE);
    r(c, X + 1, Y + 10, W - 2, 3, sh(a, 0.6)); r(c, X + 1, Y + 10, W - 2, 1, sh(a, 1.25)); r(c, X + 1, Y + 11, W - 2, 1, a);
    for (const bx of [X + 3, X + W - 5]) { r(c, bx, Y + 13, 2, 1, b); r(c, bx, Y + 14, 1, 1, b); }
  },
  // v299: a wall cupboard: a cornice, a pair of panelled doors per tile with brass knobs, a shadow under it
  cupboard: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.2), ad = sh(a, 0.8), ak = sh(a, 0.58);
    r(c, X + 1, Y + 1, W - 2, H - 4, ak); r(c, X + 2, Y + 2, W - 4, H - 6, a); r(c, X + 1, Y + H - 3, W - 2, 1, SHADE);
    r(c, X, Y, W, 2, b); r(c, X, Y, W, 1, sh(b, 1.25));   // cornice
    for (let i = 0; i < W; i += T) for (const dx of [3, 9]) {
      r(c, X + i + dx, Y + 4, 4, H - 10, ad); r(c, X + i + dx, Y + 4, 4, 1, ak); r(c, X + i + dx, Y + H - 7, 4, 1, al);
    }
    for (let i = 0; i < W; i += T) { r(c, X + i + 7, Y + H / 2 - 1, 1, 2, '#e9c46a'); r(c, X + i + 9, Y + H / 2 - 1, 1, 2, '#e9c46a'); r(c, X + i + 8, Y + 3, 1, H - 8, ak); }
  },
  // v299: a peg rail: a moulded board with turned pegs, a coat hanging with its collar and buttons, a hat on the next peg
  pegs: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 3, W - 2, 2, sh(b, 0.6)); r(c, X + 1, Y + 3, W - 2, 1, sh(b, 1.25));
    for (let i = 0; i < W; i += 8) { r(c, X + i + 3, Y + 5, 1, 2, '#3f3226'); r(c, X + i + 3, Y + 5, 1, 1, '#8a6a3a'); }
    r(c, X + 2, Y + 7, 5, 8, sh(a, 0.7)); r(c, X + 2, Y + 7, 4, 7, a); r(c, X + 3, Y + 6, 2, 2, sh(a, 0.7)); r(c, X + 2, Y + 7, 1, 1, sh(a, 1.2)); r(c, X + 5, Y + 7, 1, 1, sh(a, 1.2));   // the coat, its collar
    r(c, X + 4, Y + 10, 1, 1, '#e9c46a'); r(c, X + 4, Y + 12, 1, 1, '#e9c46a');   // buttons
    if (W >= T) { const hc = a === CREAM ? '#e9c46a' : '#6e4626'; r(c, X + 9, Y + 5, 5, 3, hc); r(c, X + 9, Y + 5, 5, 1, sh(hc, 1.25)); r(c, X + 8, Y + 8, 7, 1, sh(hc, 0.7)); r(c, X + 9, Y + 7, 5, 1, '#b5452f'); }   // a hat with a band
  },
  // v299: herbs drying from a rail: bunches tied with twine, leaves in two greens, a lavender bunch among them
  herbs: (c, X, Y, W, H, a, b, p) => {
    r(c, X + 1, Y + 2, W - 2, 1, b); r(c, X + 1, Y + 1, 1, 2, b); r(c, X + W - 2, Y + 1, 1, 2, b);
    if (p.hang) { HANGS[p.hang](c, X, Y + 3, W, H - 4); return; }   // 229: something else on the rail
    for (let i = 2; i < W - 2; i += 4) {
      const col = i % 8 ? a : '#9a7ab5', h = 6 + (i % 3);
      r(c, X + i + 1, Y + 3, 1, 3, '#a5935e'); r(c, X + i, Y + 5, 3, 1, '#c9a35a');   // stems, twine
      r(c, X + i, Y + 6, 3, h, sh(col, 0.75)); r(c, X + i, Y + 6, 2, h - 1, col); r(c, X + i + 1, Y + 6 + h, 1, 1, sh(col, 0.75)); r(c, X + i, Y + 7, 1, 1, sh(col, 1.25));
    }
  },
  // v299: fishing nets hung to dry: a pole, knotted mesh sagging in folds, cork floats along it
  nets: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 1, W - 2, 2, sh(b, 0.6)); r(c, X + 1, Y + 1, W - 2, 1, sh(b, 1.25));
    for (let i = 2; i < W - 1; i += 3) r(c, X + i, Y + 3, 1, H - 6 - (i % 5), sh(a, 0.8));
    for (let j = 5; j < H - 4; j += 3) for (let i = 2; i < W - 2; i++) r(c, X + i, Y + j + ((i >> 2) % 2), 1, 1, a);   // the sagging rows
    for (let j = 5; j < H - 4; j += 3) for (let i = 2; i < W - 1; i += 3) r(c, X + i, Y + j, 1, 1, sh(a, 1.25));   // knots
    for (const [fx, fy] of [[4, H - 6], [W - 7, H - 8], [W / 2, H - 5]]) { r(c, X + fx, Y + fy, 2, 2, '#e8862a'); r(c, X + fx, Y + fy, 1, 1, '#ffb06a'); }
  },
  // v299: a tool board on the wall: a pegboard with holes, a hammer, saw, square and chisel hung in their outlines
  tools: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 2, W - 2, H - 4, '#a5853e'); r(c, X + 2, Y + 2, W - 4, H - 5, '#c9a35a'); r(c, X + 2, Y + 2, W - 4, 1, '#e3c47a');
    for (let y = Y + 4; y < Y + H - 3; y += 3) for (let x = X + 3 + ((y / 3) % 2); x < X + W - 3; x += 3) r(c, x, y, 1, 1, '#a5853e');   // holes
    const k = [(x) => { r(c, x, Y + 5, 2, 7, '#6e4626'); r(c, x, Y + 5, 1, 7, '#a5753f'); r(c, x - 2, Y + 4, 6, 2, b); r(c, x - 2, Y + 4, 6, 1, sh(b, 1.3)); },   // hammer
      (x) => { r(c, x, Y + 4, 4, 2, '#6e4626'); r(c, x + 1, Y + 6, 3, 7, b); r(c, x + 1, Y + 6, 1, 7, sh(b, 1.3)); for (let j = 7; j < 13; j += 2) r(c, x + 3, Y + j, 1, 1, sh(b, 0.6)); },   // saw
      (x) => { r(c, x, Y + 4, 1, 8, b); r(c, x, Y + 11, 5, 1, b); r(c, x, Y + 4, 1, 8, sh(b, 1.2)); },   // square
      (x) => { r(c, x, Y + 5, 2, 5, '#6e4626'); r(c, x, Y + 5, 1, 5, '#a5753f'); r(c, x, Y + 10, 2, 3, b); r(c, x, Y + 12, 2, 1, sh(b, 1.3)); }];   // chisel
    for (let i = 0, x = X + 4; x < X + W - 4; i++, x += 6) k[i % 4](x);
  },
  // v299: a sea or land chart pinned to the wall: curling paper, coast and contour lines, a compass rose, red pins
  chart: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 2, W - 2, H - 4, sh(a, 0.85)); r(c, X + 2, Y + 2, W - 4, H - 5, a); r(c, X + 1, Y + H - 2, W - 2, 1, SHADE);
    r(c, X + 1, Y + 2, 1, 1, sh(a, 1.1)); r(c, X + W - 2, Y + H - 3, 1, 1, sh(a, 0.7));   // curled corners
    for (let i = 3; i < W - 3; i += 5) r(c, X + i, Y + 4 + (i % 4), 4, 1, '#a5935e');   // contours
    r(c, X + 4, Y + H - 7, W - 8, 1, '#5f8fb5'); r(c, X + 4, Y + H - 6, W - 10, 1, '#9fc0d8'); r(c, X + 3, Y + 5, 1, H - 9, '#86a86a');   // coast, water, river
    r(c, X + W - 7, Y + 4, 3, 1, '#3f3226'); r(c, X + W - 6, Y + 3, 1, 3, '#3f3226'); r(c, X + W - 6, Y + 3, 1, 1, '#b5452f');   // compass rose
    for (let i = 5; i < W - 3; i += 9) r(c, X + i, Y + 3 + (i % 6), 1, 1, b);   // pins
  },
  // v299: a chalkboard: a wooden frame lit on top, smudged slate, lines of chalk writing, a chalk ledge with a stick
  board: (c, X, Y, W, H, a, b) => {
    r(c, X + 1, Y + 2, W - 2, H - 4, sh(b, 0.6)); r(c, X + 1, Y + 2, W - 2, 1, sh(b, 1.25)); r(c, X + 2, Y + 3, W - 4, H - 6, a);
    r(c, X + 5, Y + 5, 6, 3, sh(a, 1.12)); r(c, X + W - 12, Y + H - 9, 7, 2, sh(a, 1.1));   // smudges
    for (let j = 5; j < H - 5; j += 3) r(c, X + 4, Y + j, (W - 10) * (((j * 3) % 5) + 3) / 7, 1, '#d9dccf');
    r(c, X + 1, Y + H - 3, W - 2, 2, b); r(c, X + 1, Y + H - 3, W - 2, 1, sh(b, 1.25)); r(c, X + 4, Y + H - 4, 4, 1, CREAM);   // ledge, chalk
  },
  // v299: a mirror: a carved frame lit on top, a cool glass reflecting the room, two streaks of light
  mirror: (c, X, Y, W, H, a, b) => {
    const bl = sh(b, 1.25), bk = sh(b, 0.58);
    r(c, X + 4, Y + 2, 8, H - 4, bk); r(c, X + 5, Y + 2, 6, H - 5, b); r(c, X + 5, Y + 2, 6, 1, bl); r(c, X + 7, Y + 1, 2, 1, bk);
    r(c, X + 6, Y + 3, 4, H - 7, a); r(c, X + 6, Y + H - 7, 4, 3, sh(a, 0.8));   // the glass, the room's floor in it
    r(c, X + 6, Y + 4, 1, 4, 'rgba(255,255,255,.6)'); r(c, X + 8, Y + 4, 1, 2, 'rgba(255,255,255,.4)');
  },
  // v299: a wall clock: a carved case with a pointed top, a cream face with ticks and hands, a brass pendulum swinging
  wallclock: (c, X, Y, W, H, a, b) => {
    const bl = sh(b, 1.25), bk = sh(b, 0.58);
    r(c, X + 4, Y + 3, 8, 11, bk); r(c, X + 5, Y + 3, 6, 10, b); r(c, X + 5, Y + 3, 6, 1, bl); r(c, X + 6, Y + 2, 4, 1, bk); r(c, X + 7, Y + 1, 2, 1, bk);   // case
    r(c, X + 5, Y + 4, 6, 6, a); r(c, X + 6, Y + 4, 4, 1, sh(a, 1.1));
    for (const [tx, ty] of [[8, 4], [10, 7], [8, 9], [5, 7]]) r(c, X + tx, Y + ty, 1, 1, sh(a, 0.6));   // ticks
    r(c, X + 8, Y + 5, 1, 3, INK); r(c, X + 8, Y + 7, 2, 1, INK);   // hands
    r(c, X + 6, Y + 10, 4, 3, '#1f1812'); const sw = blink(500, 2) ? 0 : 1;
    r(c, X + 7 + sw, Y + 10, 1, 2, '#c9a35a'); r(c, X + 7 + sw, Y + 12, 1, 1, '#e9c46a');   // the pendulum behind its window
  },
  // v299: a brass plaque on a wooden board: bevelled edge, engraved lines, screw heads at the corners
  plaque: (c, X, Y, W, H, a, b) => {
    r(c, X + 2, Y + 4, W - 4, 8, sh(b, 0.6)); r(c, X + 3, Y + 4, W - 6, 7, b); r(c, X + 3, Y + 4, W - 6, 1, sh(b, 1.25));
    r(c, X + 4, Y + 6, W - 8, 4, sh(a, 0.75)); r(c, X + 4, Y + 6, W - 9, 3, a); r(c, X + 4, Y + 6, W - 9, 1, sh(a, 1.3));
    r(c, X + 5, Y + 7, W - 12, 1, sh(a, 0.6)); r(c, X + 6, Y + 8, W - 14, 1, sh(a, 0.6));   // engraving
    for (const [sx, sy] of [[3, 5], [W - 4, 5], [3, 10], [W - 4, 10]]) r(c, X + sx, Y + sy, 1, 1, '#e9c46a');
  },
  // v299: a hanging lantern: a ring and cap, glass panes with a frame between them, a flame flickering inside
  lantern: (c, X, Y, W, H, a, b) => {
    const ak = sh(a, 0.6), f = blink(240, 2);
    r(c, X + 7, Y + 1, 2, 1, ak); r(c, X + 6, Y + 2, 4, 2, ak); r(c, X + 6, Y + 2, 4, 1, sh(a, 1.25));   // ring, cap
    r(c, X + 5, Y + 4, 6, 9, ak); r(c, X + 6, Y + 5, 4, 7, b); r(c, X + 6, Y + 5, 1, 6, 'rgba(255,255,255,.35)');   // the glass
    r(c, X + 7 + (f ? 1 : 0), Y + 7, 1, 2, '#ffd46a'); r(c, X + 7, Y + 9, 2, 2, '#e8862a'); r(c, X + 8 - (f ? 1 : 0), Y + 6, 1, 1, '#fff3c4');   // flame
    r(c, X + 5, Y + 13, 6, 1, ak); r(c, X + 6, Y + 13, 4, 1, a);
  },
  // ---- work and hobbies ----
  // v299: a carpenter's workbench: a thick grained top, a shelf of offcuts under it, sturdy legs, an iron vise at the end
  workbench: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ad = sh(a, 0.8), ak = sh(a, 0.58), bl = sh(b, 1.2), bk = sh(b, 0.6);
    shadow(c, X, Y, W, H);
    for (const lx of [X + 2, X + W - 4]) { r(c, lx, Y + 8, 2, 7, bk); r(c, lx, Y + 8, 1, 7, b); }
    r(c, X + 2, Y + 12, W - 4, 2, bk); r(c, X + 3, Y + 12, W - 6, 1, b);   // the shelf
    for (let x = X + 5; x < X + W - 9; x += 5) { r(c, x, Y + 11, 4, 1, '#d9b98a'); r(c, x, Y + 11, 1, 1, '#a5753f'); }   // offcuts
    r(c, X + 1, Y + 3, W - 2, 6, ak); r(c, X + 2, Y + 3, W - 4, 4, a); r(c, X + 2, Y + 3, W - 4, 1, al); r(c, X + 2, Y + 7, W - 4, 1, ad);
    for (let x = X + 4; x < X + W - 8; x += 7) r(c, x, Y + 5, 4, 1, ad);   // grain
    r(c, X + W - 8, Y + 1, 6, 3, '#3f4850'); r(c, X + W - 8, Y + 1, 6, 1, '#8d939a'); r(c, X + W - 7, Y + 4, 4, 3, '#5c6268'); r(c, X + W - 3, Y + 2, 2, 1, '#c9a35a');   // vise and handle
  },
  // v299: a pair of sawhorses, legs splayed and lit on one side, with a chair upside down on them or a half-carved oar
  sawhorse: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ak = sh(a, 0.6);
    shadow(c, X, Y, W, H);
    [X + 3, X + W - 7].forEach((x) => { r(c, x, Y + 7, 4, 2, ak); r(c, x, Y + 7, 4, 1, al); r(c, x, Y + 9, 1, 6, a); r(c, x + 3, Y + 9, 1, 6, ak); r(c, x + 1, Y + 12, 2, 1, ak); });
    if (p.oar) { r(c, X + 1, Y + 4, W - 2, 3, sh(b, 0.7)); r(c, X + 1, Y + 4, W - 2, 1, sh(b, 1.2)); r(c, X + W - 9, Y + 2, 8, 6, b); r(c, X + W - 8, Y + 3, 6, 4, '#d9b98a'); r(c, X + W - 7, Y + 4, 3, 1, '#c9a35a'); for (let i = 5; i < W - 8; i += 5) { r(c, X + i, Y + 13 + (i % 3), 2, 1, '#f0d8a4'); r(c, X + i + 1, Y + 12 + (i % 3), 1, 1, '#f0d8a4'); } return; }   // an oar, half carved
    Y += 2;   // a rocking chair, upside down: its rockers in the air, the seat across the horses
    r(c, X + 4, Y - 1, W - 8, 4, ak); r(c, X + 4, Y - 1, W - 8, 1, al); r(c, X + 4, Y + 3, W - 8, 2, sh(b, 0.6));
    for (const x of [X + 7, X + W - 9]) { r(c, x, Y - 7, 2, 6, b); r(c, x, Y - 7, 1, 6, sh(b, 1.25)); }
    r(c, X + 5, Y - 8, W - 10, 2, sh(b, 0.75)); r(c, X + 5, Y - 8, W - 10, 1, sh(b, 1.25)); r(c, X + 2, Y - 7, 3, 2, sh(b, 0.75)); r(c, X + W - 5, Y - 7, 3, 2, sh(b, 0.75));
  },
  // v299: a stack of planks, ends showing their rings, each board lit along the top and shaded underneath
  lumber: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    for (let j = 0, n = Math.floor((H - 4) / 3) - (H > 16 ? 3 : 0); j < n; j++) {   // up from the floor
      const col = j % 2 ? b : a, x = X + 1 + (j % 2) * 2, y = Y + H - 3 * (n - j);
      r(c, x, y, W - 4, 3, sh(col, 0.65)); r(c, x, y, W - 5, 2, col); r(c, x, y, W - 5, 1, sh(col, 1.2));
      r(c, x + W - 6, y, 2, 3, '#d9b98a'); r(c, x + W - 5, y + 1, 1, 1, '#a5753f');   // the end grain
    }
  },
  // v299: a honey extractor: a banded steel drum, its crank on top, a spout with honey dripping into a pot
  extractor: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 2, 12, 13, sh(a, 0.65)); r(c, X + 3, Y + 2, 10, 12, a); r(c, X + 3, Y + 3, 2, 10, sh(a, 1.3));
    r(c, X + 2, Y + 2, 12, 2, b); r(c, X + 2, Y + 2, 12, 1, sh(b, 1.3)); r(c, X + 2, Y + 7, 12, 1, b); r(c, X + 2, Y + 11, 12, 1, b);   // bands
    r(c, X + 7, Y - 2, 2, 4, b); r(c, X + 7, Y - 2, 6, 1, '#6e4626'); r(c, X + 12, Y - 3, 1, 2, '#6e4626');   // crank
    r(c, X + 11, Y + 12, 3, 1, b); r(c, X + 12, Y + 13, 1, 1, blink(600, 2) ? '#e9a43a' : '#c9852a');   // spout and a drip
    r(c, X + 5, Y + 13, 4, 2, '#c98a4a'); r(c, X + 5, Y + 13, 4, 1, '#e9a43a');   // the pot
  },
  // v299: beehives: stacked boxes with lit edges and a hand hold each, a sloped roof, an entrance with bees about it
  hives: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    for (let i = 0; i < W; i += T) {
      [0, 5, 10].forEach((o, j) => { const col = j % 2 ? b : a; r(c, X + i + 2, Y + o + 1, 12, 5, sh(col, 0.7)); r(c, X + i + 2, Y + o + 1, 12, 4, col); r(c, X + i + 2, Y + o + 1, 12, 1, sh(col, 1.2)); r(c, X + i + 6, Y + o + 3, 4, 1, sh(col, 0.6)); });
      r(c, X + i + 1, Y - 1, 14, 3, '#5c371e'); r(c, X + i + 1, Y - 1, 14, 1, '#a5753f');   // roof
      r(c, X + i + 5, Y + 14, 6, 1, '#1f1812');   // entrance
      const t = blink(300, 2); r(c, X + i + (t ? 3 : 12), Y + 12, 1, 1, '#e9c46a'); r(c, X + i + (t ? 13 : 4), Y + 8, 1, 1, '#e9c46a');   // bees
    }
  },
  // v299: canvases leaning on each other: stretched on frames, half-painted scenes, a smear of paint on the edge
  canvases: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    [[1, '#5d8a4a', '#86b86a'], [5, '#e9a43a', '#f4d27a'], [9, '#5f8fb5', '#9fc0d8']].forEach(([o, k, kl], i) => {
      r(c, X + o, Y + 1 + i * 2, 7, 14 - i * 2, '#6e4626'); r(c, X + o, Y + 1 + i * 2, 7, 1, '#a5753f');
      r(c, X + o + 1, Y + 2 + i * 2, 5, 12 - i * 2, a); r(c, X + o + 1, Y + 8, 5, 4, k); r(c, X + o + 1, Y + 8, 5, 1, kl); r(c, X + o + 2, Y + 4 + i * 2, 2, 2, kl);
    });
  },
  // v299: a drafting table: a tilted board with a plan pinned to it, a ruler and a red pencil, splayed legs
  drafting: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    for (const lx of [X + 4, X + W - 6]) { r(c, lx, Y + 9, 2, 6, '#6e4626'); r(c, lx, Y + 9, 1, 6, '#a5753f'); }
    r(c, X + 1, Y + 2, W - 2, 8, sh(a, 0.6)); r(c, X + 1, Y + 2, W - 2, 1, sh(a, 1.2)); r(c, X + 2, Y + 3, W - 4, 6, b);
    r(c, X + 4, Y + 5, W - 9, 1, '#5f8fb5'); r(c, X + 6, Y + 4, 1, 4, '#86a86a'); r(c, X + 8, Y + 6, 4, 2, sh(b, 0.85));   // the plan
    r(c, X + 3, Y + 3, 1, 1, '#b5452f'); r(c, X + W - 4, Y + 3, 1, 1, '#b5452f');   // pins
    r(c, X + 2, Y + 9, W - 4, 1, '#c9a35a'); r(c, X + W - 6, Y + 6, 3, 1, '#b5452f');   // ruler, pencil
  },
  // v299: a brass telescope on a tripod: a lit barrel with bands, an eyepiece, a dark lens, the legs splayed
  telescope: (c, X, Y, W, H, a, b) => {
    r(c, X + 3, Y + 14, 11, 1, SHADE);
    for (const [lx, d] of [[4, -1], [8, 0], [12, 1]]) { r(c, X + lx, Y + 8, 1, 7, b); r(c, X + lx + d, Y + 14, 1, 1, sh(b, 0.6)); }
    r(c, X + 7, Y + 7, 3, 2, sh(b, 0.6));
    r(c, X + 3, Y + 1, 10, 3, sh(a, 0.7)); r(c, X + 3, Y + 1, 10, 1, sh(a, 1.3)); r(c, X + 6, Y + 1, 1, 3, sh(a, 0.55)); r(c, X + 10, Y + 1, 1, 3, sh(a, 0.55));   // barrel, bands
    r(c, X + 2, Y, 3, 5, a); r(c, X + 2, Y, 3, 1, sh(a, 1.3));   // the wide end
    r(c, X + 12, Y + 2, 2, 1, '#2b211a'); r(c, X + 1, Y + 1, 1, 3, '#2b3a4a');   // eyepiece, lens
  },
  // v299: seed trays on a trestle: soil in each cell, seedlings with two leaves, a lit tray edge
  seedtrays: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    for (const lx of [X + 2, X + W - 4]) { r(c, lx, Y + 9, 2, 6, '#6e4626'); r(c, lx, Y + 9, 1, 6, '#a5753f'); }
    r(c, X + 1, Y + 6, W - 2, 3, '#6e4626'); r(c, X + 1, Y + 6, W - 2, 1, '#c9955a');
    for (let i = 2; i < W - 6; i += 7) {
      r(c, X + i, Y + 3, 6, 4, sh(a, 0.7)); r(c, X + i, Y + 3, 6, 1, sh(a, 1.2)); r(c, X + i + 1, Y + 4, 4, 2, '#4a3426');
      for (let k = 0; k < 5; k += 2) { r(c, X + i + k, Y + 1 + (k % 3), 1, 3, b); r(c, X + i + k + 1, Y + 1 + (k % 3), 1, 1, sh(b, 1.25)); }
    }
  },
  // v299: a handcart of greens: planked sides, a heap of leaves with produce, spoked wheels
  cart: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 3, 12, 4, '#3f6b3a'); r(c, X + 2, Y + 3, 12, 2, '#5d8a4a'); r(c, X + 4, Y + 2, 3, 1, '#86b86a');
    [[3, 2], [7, 1], [11, 3]].forEach(([u, v]) => { r(c, X + u, Y + v, 2, 2, b); r(c, X + u, Y + v, 1, 1, sh(b, 1.3)); });
    r(c, X + 1, Y + 6, 14, 7, sh(a, 0.6)); r(c, X + 2, Y + 6, 12, 6, a); r(c, X + 1, Y + 6, 14, 1, sh(a, 1.25)); r(c, X + 2, Y + 9, 12, 1, sh(a, 0.75));   // the box
    for (const wx of [3, 10]) { r(c, X + wx, Y + 12, 3, 3, INK); r(c, X + wx + 1, Y + 13, 1, 1, '#8a6a3a'); r(c, X + wx, Y + 12, 1, 1, '#5c4a3a'); }   // wheels
  },
  // v299: cubbyholes: a tall case of square pigeonholes, some holding rolled papers or parcels, a lit cornice
  cubbies: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y - 10, W - 2, H + 9, sh(a, 0.58)); r(c, X + 2, Y - 10, W - 4, H + 8, a); r(c, X, Y - 11, W, 2, sh(a, 0.58)); r(c, X + 1, Y - 11, W - 2, 1, sh(a, 1.25));
    for (let j = 0; j < 4; j++) for (let i = 0; i < W - 4; i += 5) {
      const x = X + 2 + i, y = Y - 9 + j * 6; r(c, x, y, 4, 5, '#3f2a1a'); r(c, x, y + 4, 4, 1, sh(a, 1.1));
      if ((i + j) % 3) { r(c, x, y + 2, 4, 2, b); r(c, x, y + 2, 4, 1, sh(b, 1.2)); if ((i + j) % 2) r(c, x + 1, y + 1, 1, 1, '#b5452f'); }
    }
  },
  // v299: a music stand: a turned pole on three feet, a tilted desk with sheet music and its staves
  musicstand: (c, X, Y, W, H, a, b) => {
    r(c, X + 7, Y + 6, 2, 9, sh(a, 0.65)); r(c, X + 7, Y + 6, 1, 9, a); r(c, X + 4, Y + 14, 8, 1, sh(a, 0.65)); r(c, X + 3, Y + 15, 2, 1, sh(a, 0.65)); r(c, X + 11, Y + 15, 2, 1, sh(a, 0.65));
    r(c, X + 3, Y + 1, 10, 6, sh(a, 0.65)); r(c, X + 3, Y + 1, 10, 1, sh(a, 1.2)); r(c, X + 4, Y + 1, 8, 5, b);
    [2, 4].forEach((o) => r(c, X + 5, Y + o, 6, 1, '#8a8a8a')); r(c, X + 6, Y + 2, 1, 1, INK); r(c, X + 9, Y + 4, 1, 1, INK); r(c, X + 3, Y + 6, 10, 1, sh(a, 0.65));
  },
  // v299: a fiddle in its open case: a lined case, the varnished body with f-holes, strings, bridge and the bow beside it
  fiddle: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 5, 14, 9, sh(b, 0.6)); r(c, X + 1, Y + 5, 14, 1, sh(b, 1.25)); r(c, X + 2, Y + 6, 12, 7, '#3a2a4a'); r(c, X + 2, Y + 6, 12, 1, '#4e3a62');
    r(c, X + 3, Y + 7, 6, 5, sh(a, 0.7)); r(c, X + 4, Y + 7, 4, 5, a); r(c, X + 3, Y + 8, 1, 3, a); r(c, X + 4, Y + 7, 1, 2, sh(a, 1.3));   // body
    r(c, X + 5, Y + 8, 1, 2, '#2b211a'); r(c, X + 7, Y + 8, 1, 2, '#2b211a'); r(c, X + 5, Y + 10, 3, 1, '#c9b68e');   // f-holes, bridge
    r(c, X + 9, Y + 9, 4, 1, '#3f2a1a'); r(c, X + 13, Y + 8, 1, 3, '#3f2a1a'); r(c, X + 6, Y + 7, 1, 5, '#e8eef2');   // neck, scroll, strings
    r(c, X + 3, Y + 12, 11, 1, '#c9b68e'); r(c, X + 3, Y + 12, 2, 1, '#6e4626');   // the bow
  },
  // v299: an inventor's contraption: a riveted cabinet, turning gears, blinking lamps, a dial and an aerial with a red tip
  contraption: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 4, W - 4, 11, '#3f4850'); r(c, X + 3, Y + 4, W - 6, 10, b); r(c, X + 3, Y + 4, W - 6, 1, sh(b, 1.3));
    for (const [rx, ry] of [[3, 5], [W - 4, 5], [3, 13], [W - 4, 13]]) r(c, X + rx, Y + ry, 1, 1, sh(b, 1.4));   // rivets
    const g = blink(250, 2);
    r(c, X + 4, Y + 1, 6, 6, sh(a, 0.7)); r(c, X + 5, Y + 1, 4, 6, a); r(c, X + 4, Y + 2, 6, 4, a); r(c, X + 6, Y + 3, 2, 2, '#6a4a2a'); r(c, X + (g ? 5 : 8), Y + 1, 1, 1, sh(a, 1.3));   // big gear
    r(c, X + W - 8, Y + 6, 4, 4, a); r(c, X + W - 7, Y + 7, 2, 2, '#6a4a2a'); r(c, X + W - (g ? 8 : 5), Y + 6, 1, 1, sh(a, 1.3));   // small gear
    r(c, X + 5, Y + 10, 2, 2, blink(300, 2) ? '#86d06a' : '#3f5a32'); r(c, X + 8, Y + 10, 2, 2, blink(450, 3) ? '#e8862a' : '#5a3a1a');
    r(c, X + W - 6, Y + 11, 3, 3, '#e8dcc0'); r(c, X + W - 5, Y + 12, 1, 1, '#b5452f');   // dial
    r(c, X + W - 4, Y - 3, 1, 7, '#5c6268'); r(c, X + W - 5, Y - 4, 3, 1, '#c8352f'); r(c, X + W - 4, Y - 5, 1, 1, blink(700, 2) ? '#ff6a5a' : '#c8352f');
  },
  // v299: a heap of scrap: sheet metal, a bent pipe, a cog, a copper coil, each catching the light on its edge
  scrap: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    [[2, 9, 6, 6, a], [6, 7, 7, 8, b], [9, 10, 5, 5, '#5c6268'], [4, 11, 3, 3, '#c9ccd6']].forEach(([u, v, w, h, k]) => { r(c, X + u, Y + v, w, h, sh(k, 0.7)); r(c, X + u, Y + v, w - 1, h - 1, k); r(c, X + u, Y + v, w - 1, 1, sh(k, 1.3)); });
    r(c, X + 3, Y + 5, 1, 5, a); r(c, X + 3, Y + 5, 3, 1, a);   // a bent pipe
    r(c, X + 11, Y + 6, 3, 3, b); r(c, X + 12, Y + 7, 1, 1, '#2b211a'); r(c, X + 10, Y + 7, 1, 1, b); r(c, X + 14, Y + 7, 1, 1, b);   // a cog
    r(c, X + 7, Y + 12, 3, 1, '#c87a3a'); r(c, X + 8, Y + 13, 3, 1, '#e89a5a');   // copper coil
  },
  // v299: fishing rods leaning on the wall: tapering rods, cork grips, reels with their line, a shadow at their feet
  rods: (c, X, Y, W, H, a, b) => {
    r(c, X + 2, Y + H - 3, 12, 2, SHADE);
    [3, 7, 11].forEach((o, i) => {
      r(c, X + o, Y - 12 + i * 2, 1, H + 10 - i * 2, a); r(c, X + o, Y - 12 + i * 2, 1, 6, sh(a, 1.3));
      r(c, X + o - 1, Y + H - 8, 3, 3, b); r(c, X + o - 1, Y + H - 8, 3, 1, sh(b, 1.25));   // grip
      r(c, X + o + 1, Y + H - 11, 2, 2, '#8d939a'); r(c, X + o + 1, Y + H - 11, 1, 1, '#c9ccd6');   // reel
      r(c, X + o + 1, Y - 10 + i * 2, 1, 6, '#e8eef2');
    });
  },
  // v299: a pair of oars on the wall: lit shafts, leather collars, painted blade tips
  oars: (c, X, Y, W, H, a, b) => {
    [3, 9].forEach((o) => {
      r(c, X + o, Y - 12, 2, H + 10, sh(a, 0.7)); r(c, X + o, Y - 12, 1, H + 10, a); r(c, X + o, Y - 12, 2, 2, sh(a, 0.55));   // shaft, handle
      r(c, X + o, Y - 2, 2, 2, '#5c371e');   // leather collar
      r(c, X + o - 1, Y + H - 9, 4, 7, sh(b, 0.7)); r(c, X + o - 1, Y + H - 9, 3, 6, b); r(c, X + o - 1, Y + H - 4, 4, 2, '#f4ead2');   // blade, tip
    });
  },
  // v299: a school desk: a slanted lid with a lit edge and an inkwell, a slate on it, iron legs with a footbar
  schooldesk: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ak = sh(a, 0.6);
    shadow(c, X, Y, W, H);
    for (const lx of [X + 3, X + 11]) { r(c, lx, Y + 8, 2, 7, b); r(c, lx, Y + 8, 1, 7, sh(b, 1.3)); }
    r(c, X + 3, Y + 12, 10, 1, b);   // the footbar
    r(c, X + 2, Y + 4, 12, 5, ak); r(c, X + 2, Y + 4, 12, 3, a); r(c, X + 2, Y + 4, 12, 1, al); r(c, X + 2, Y + 7, 12, 1, sh(a, 0.8));   // the lid
    if (!p.top) r(c, X + 4, Y + 2, 6, 3, '#3f4850'); if (!p.top) r(c, X + 4, Y + 2, 6, 1, '#a5753f'); if (!p.top) r(c, X + 5, Y + 3, 3, 1, '#c9ccd6');   // a slate with chalk
    r(c, X + 11, Y + 4, 2, 2, '#1f1812'); r(c, X + 11, Y + 4, 1, 1, '#5f8fb5');   // the inkwell
    r(c, X + 5, Y + 10, 6, 3, ak); r(c, X + 5, Y + 10, 6, 2, sh(b, 1.25)); r(c, X + 5, Y + 10, 6, 1, sh(b, 1.5)); r(c, X + 5, Y + 13, 1, 3, sh(b, 0.7)); r(c, X + 10, Y + 13, 1, 3, sh(b, 0.7));   // 272: the stool pushed in under it
  },
  // ---- v98: shops, halls and farm buildings ----
  // v299: a hanging shop sign: a lit board with a carved border, painted letters, chains up to its bracket
  sign: (c, X, Y, W, H, a, b) => {
    r(c, X + 3, Y + 1, 1, 2, '#5c6268'); r(c, X + W - 4, Y + 1, 1, 2, '#5c6268');   // chains
    r(c, X + 1, Y + 3, W - 2, H - 6, sh(a, 0.6)); r(c, X + 2, Y + 4, W - 4, H - 8, a); r(c, X + 1, Y + 3, W - 2, 1, sh(a, 1.25)); r(c, X + 1, Y + H - 3, W - 2, 1, SHADE);
    r(c, X + 3, Y + 5, W - 6, 1, sh(a, 0.8)); r(c, X + 3, Y + H - 6, W - 6, 1, sh(a, 0.8));   // carved border
    for (let i = X + 5; i < X + W - 6; i += 4) { r(c, i, Y + 6, 3, H - 12, b); r(c, i, Y + 6, 1, 1, sh(b, 1.3)); }
  },
  // v299: the picture screen; 272: swagged velvet under a gilt pelmet, curtains in folds held back with cords, and a
  // picture on it that changes: a ship by moonlight, a house on a hill, a train crossing a bridge. Grey, with a flicker.
  cinema: (c, X, Y, W, H, a, b) => {
    const bl = sh(b, 1.25), bd = sh(b, 0.72), bk = sh(b, 0.45), L = X + 13, R = X + W - 13, top = Y + 6, bot = Y + H - 3, w = R - L, h = bot - top, t = performance.now();
    r(c, X, Y, W, H, bk);
    const G4 = ['#26282e', '#54585f', '#93979a', '#e2ded0'], px = (x, y, pw, ph, i) => { const u = Math.max(0, x), v = Math.max(0, y); r(c, L + u, top + v, Math.min(w, x + pw) - u, Math.min(h, y + ph) - v, G4[i]); };
    const scene = Math.floor(t / 6000) % 3, s = (t % 6000) / 6000;
    px(0, 0, w, h, scene === 1 ? 3 : 1);
    if (scene === 0) {   // the ship
      for (const [u, v] of [[12, 3], [30, 7], [86, 4], [104, 9], [64, 2]]) px(u, v, 1, 1, 3);
      px(w - 26, 3, 6, 6, 3); px(w - 27, 4, 8, 4, 3); px(0, h - 7, w, 7, 0); for (let i = 0; i < 9; i++) px((i * 14 + Math.floor(s * 28)) % w, h - 6 + (i % 3) * 2, 6, 1, 1); for (let i = 0; i < 3; i++) px(w - 26 + i, h - 6 + i * 2, 6 - i * 2, 1, 2);
      const q = 14 + Math.floor(s * 44); px(q, h - 9, 22, 3, 0); px(q + 2, h - 6, 18, 1, 0); px(q + 10, 3, 1, h - 12, 0); px(q + 11, 4, 7, 6, 3); px(q + 3, 6, 6, 5, 2);
    } else if (scene === 1) {   // the house on the hill
      for (let i = 0; i < w; i += 2) px(i, h - 5 - Math.round(4 * Math.sin((i / w) * Math.PI)), 2, 12, 2);
      px(w / 2 - 8, h - 17, 16, 9, 1); px(w / 2 - 10, h - 19, 20, 2, 0); px(w / 2 - 7, h - 21, 14, 2, 0); px(w / 2 + 4, h - 23, 2, 3, 0); px(w / 2 - 5, h - 14, 3, 3, 3); px(w / 2 + 2, h - 14, 3, 6, 0);
      const q = Math.floor(s * 50); px(10 + q, 4, 16, 2, 2); px(13 + q, 3, 8, 1, 2); px(66 + q / 2, 7, 12, 2, 2); px(w / 2 - 24, h - 16, 2, 9, 0); px(w / 2 - 27, h - 19, 8, 6, 1);
    } else {   // the train
      px(0, h - 7, w, 2, 0); for (let i = 4; i < w; i += 16) { px(i, h - 5, 3, 5, 0); px(i + 3, h - 5, 13, 1, 0); }
      for (let i = 0; i < w; i += 3) px(i, 9 - Math.round(3 * Math.abs(Math.sin(i / 17))), 3, 5, 2);
      const q = Math.floor(s * (w + 60)) - 46; px(q, h - 13, 12, 6, 0); px(q + 14, h - 13, 12, 6, 0); px(q + 28, h - 12, 14, 5, 0); px(q + 28, h - 16, 5, 5, 0); px(q + 38, h - 15, 2, 3, 0); for (const u of [2, 7, 16, 21]) px(q + u, h - 11, 2, 2, 3);
      for (let i = 0; i < 4; i++) px(q + 36 - i * 7, h - 18 - (i % 2), 5 - i, 2, 3);
    }
    if (blink(140, 9)) { px((Math.floor(t / 140) * 37) % w, 0, 1, h, 2); }   // a scratch on the film
    r(c, L, top, w, 1, G4[0]); r(c, L, bot - 1, w, 1, G4[0]);
    for (const [u, dir] of [[X, 1], [X + W - 1, -1]]) for (let i = 0; i < 14; i++) {   // the curtains, drawn in where the cord ties them
      const x = u + dir * i, col = [b, bl, b, bd, bk][i % 5];
      r(c, x, Y + 3, 1, i < 9 ? H - 3 : 14 - (i - 9) * 2, col); if (i > 8 && i < 12) r(c, x, Y + H - 5, 1, 5, col);
    }
    for (const x of [X, X + W - 9]) { r(c, x, Y + 18, 9, 2, '#a57a2a'); r(c, x, Y + 18, 9, 1, '#f4d27a'); }
    for (let i = 0; i < W; i += 12) { r(c, X + i, Y + 2, 12, 4, b); r(c, X + i + 2, Y + 6, 8, 2, b); r(c, X + i + 4, Y + 8, 4, 1, bd); r(c, X + i + 2, Y + 3, 8, 1, bl); r(c, X + i, Y + 2, 1, 4, bk); r(c, X + i + 3, Y + 5, 6, 1, bd); }   // the swags
    r(c, X, Y, W, 3, '#a57a2a'); r(c, X, Y, W, 1, '#f4d27a'); for (let i = 5; i < W; i += 12) r(c, X + i, Y + 1, 2, 1, '#fff0b8');
  },
  // v299: a wooden ladder: lit rails, rungs with a shadow under each, the opening dark above it
  ladder: (c, X, Y, W, H, a, b) => {
    r(c, X, Y, W, 2, '#3f2a1a');
    for (const lx of [X + 3, X + 11]) { r(c, lx, Y, 2, H, sh(a, 0.7)); r(c, lx, Y, 1, H, a); }
    for (let j = 3; j < H; j += 5) { r(c, X + 3, Y + j, 10, 2, b); r(c, X + 3, Y + j, 10, 1, sh(b, 1.2)); r(c, X + 5, Y + j + 2, 6, 1, 'rgba(0,0,0,.18)'); }
  },
  // v299: a weapon rack: two lit rails, blades with a shine along the edge, gold guards and wrapped grips
  weapons: (c, X, Y, W, H, a, b) => {
    for (const ry of [3, 12]) { r(c, X + 1, Y + ry, W - 2, 2, sh(a, 0.6)); r(c, X + 1, Y + ry, W - 2, 1, sh(a, 1.25)); }
    for (let x = X + 4; x < X + W - 3; x += 6) {
      r(c, x, Y + 1, 2, 11, sh(b, 0.75)); r(c, x, Y + 1, 1, 11, sh(b, 1.3)); r(c, x, Y, 1, 1, sh(b, 1.3));   // blade
      r(c, x - 1, Y + 11, 4, 1, '#c9a35a'); r(c, x - 1, Y + 11, 1, 1, '#f4d27a');   // guard
      r(c, x, Y + 12, 2, 3, '#6e4626'); r(c, x, Y + 13, 2, 1, '#3f2a1a');   // grip
    }
  },
  // v299: the forge: a riveted iron hood and chimney, a stone hearth course by course, coals glowing in a fire pit
  forge: (c, X, Y, W, H, a, b) => {
    const bl = sh(b, 1.25), bd = sh(b, 0.75), bk = sh(b, 0.55), al = sh(a, 1.2), ad = sh(a, 0.78), ak = sh(a, 0.58);
    r(c, X + W / 2 - 4, Y - 16, 8, 6, bk); r(c, X + W / 2 - 3, Y - 16, 6, 6, b); r(c, X + W / 2 - 3, Y - 16, 2, 6, bl);   // chimney
    r(c, X + 3, Y - 10, W - 6, 12, bk); r(c, X + 4, Y - 9, W - 8, 10, b); r(c, X + 4, Y - 9, W - 8, 1, bl); r(c, X + W - 6, Y - 9, 2, 10, bd);   // hood
    for (let x = X + 6; x < X + W - 6; x += 5) { r(c, x, Y - 7, 1, 1, bl); r(c, x, Y - 1, 1, 1, bl); }   // rivets
    r(c, X, Y + 1, W, 14, ak); r(c, X + 1, Y + 2, W - 2, 12, a); r(c, X + 1, Y + 2, W - 2, 1, al);
    for (let j = 0; j < 3; j++) { const yy = Y + 5 + j * 3; r(c, X + 1, yy, W - 2, 1, ad); for (let x = X + 3 + (j % 2) * 3; x < X + W - 2; x += 6) r(c, x, yy - 3, 1, 3, ad); }   // stone courses
    const f = blink(160, 3);
    r(c, X + 4, Y + 3, W - 8, 8, '#1f1812'); r(c, X + 5, Y + 7, W - 10, 4, '#3a1c10');
    for (let x = X + 5; x < X + W - 5; x += 2) r(c, x, Y + 8 + ((x + (f ? 1 : 0)) % 3 === 0 ? 0 : 1), 2, 2, (x + (f ? 1 : 0)) % 4 ? '#e8862a' : '#ffd46a');   // coals
    r(c, X + W / 2 - 2, Y + 5 + (f ? 1 : 0), 4, 2, '#ffd46a'); r(c, X + W / 2 - 1, Y + 4 + (f ? 1 : 0), 2, 1, '#fff3c4');   // the flame
    r(c, X + 1, Y + 13, W - 2, 2, ak);
  },
  // v299: bellows: two boards hinged at the nose, pleated leather between, handles, an iron nozzle
  bellows: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.2), ak = sh(a, 0.58), bl = sh(b, 1.15), bk = sh(b, 0.6);
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y + 6, 10, 2, ak); r(c, X + 3, Y + 6, 8, 1, al);   // top board
    r(c, X + 3, Y + 8, 9, 4, b); for (let x = X + 4; x < X + 12; x += 2) r(c, x, Y + 8, 1, 4, bk); r(c, X + 3, Y + 8, 9, 1, bl);   // pleats
    r(c, X + 2, Y + 12, 10, 2, ak); r(c, X + 3, Y + 12, 8, 1, a);   // bottom board
    r(c, X, Y + 5, 3, 2, ak); r(c, X, Y + 13, 3, 2, ak);   // handles
    r(c, X + 12, Y + 9, 3, 2, '#3f4850'); r(c, X + 12, Y + 9, 3, 1, '#6a737c');   // nozzle
  },
  // v299: a grindstone: the wheel on its axle in a wooden frame, a lit rim, a crank, a trough of water under it
  grindstone: (c, X, Y, W, H, a, b) => {
    const bl = sh(b, 1.2), bk = sh(b, 0.6), al = sh(a, 1.25), ad = sh(a, 0.75);
    shadow(c, X, Y, W, H);
    r(c, X + 3, Y + 11, 10, 4, bk); r(c, X + 4, Y + 11, 8, 2, '#5f8fb5'); r(c, X + 4, Y + 11, 8, 1, '#9fc0d8');   // trough
    r(c, X + 2, Y + 6, 2, 9, b); r(c, X + 12, Y + 6, 2, 9, b); r(c, X + 2, Y + 6, 1, 9, bl);   // frame
    r(c, X + 5, Y + 2, 6, 10, ad); r(c, X + 4, Y + 3, 8, 8, ad); r(c, X + 5, Y + 3, 6, 8, a); r(c, X + 5, Y + 2, 6, 1, al); r(c, X + 4, Y + 3, 1, 7, al);   // the wheel
    r(c, X + 6, Y + 5, 4, 4, sh(a, 0.88)); r(c, X + 7, Y + 6, 2, 2, bk);   // its hub
    r(c, X + 3, Y + 7, 10, 1, bk); r(c, X + 13, Y + 7, 2, 1, bk); r(c, X + 14, Y + 5, 1, 3, bk); r(c, X + 14, Y + 4, 1, 1, '#c9a35a');   // axle, crank
  },
  // v299: an anvil on a stump: horn, face lit along its edge, a hardy hole, the stump's rings; a hammer resting on it
  anvil: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.35), ad = sh(a, 0.72), ak = sh(a, 0.5), bl = sh(b, 1.2), bk = sh(b, 0.6);
    shadow(c, X, Y, W, H);
    r(c, X + 4, Y + 10, 8, 5, bk); r(c, X + 5, Y + 10, 6, 4, b); r(c, X + 5, Y + 10, 6, 1, bl); r(c, X + 7, Y + 11, 2, 1, bk);   // the stump
    r(c, X + 6, Y + 7, 4, 3, ak); r(c, X + 6, Y + 7, 3, 3, ad);   // the waist
    r(c, X + 1, Y + 4, 13, 4, ak); r(c, X + 3, Y + 4, 11, 3, a); r(c, X + 3, Y + 4, 11, 1, al);   // the face
    r(c, X, Y + 5, 3, 2, a); r(c, X, Y + 5, 3, 1, al); r(c, X, Y + 6, 1, 1, ak);   // the horn
    r(c, X + 11, Y + 5, 1, 1, ak);   // the hardy hole
    r(c, X, Y + 7, 1, 1, '#c9ccd6'); r(c, X - 1, Y + 8, 3, 1, '#c9ccd6'); r(c, X - 1, Y + 9, 1, 3, '#aeb6bc'); r(c, X + 1, Y + 9, 1, 3, '#6a747c');   // 229: a horseshoe on the horn
    r(c, X + 6, Y + 2, 6, 2, '#5c6268'); r(c, X + 6, Y + 2, 6, 1, '#8d939a'); r(c, X + 11, Y + 1, 3, 1, '#a5753f'); r(c, X + 12, Y + 1, 3, 1, '#c9a35a');   // a hammer
  },
  // v299: a grain sack: a slumped, creased body, the neck tied with twine, a stencilled mark
  sack: (c, X, Y, W, H, a, b) => {
    if (W > 16) { for (let i = 0; i < W; i += 16) ART.sack(c, X + i, Y, 16, H, a, b); return; }   // one to a tile
    const al = sh(a, 1.15), ad = sh(a, 0.82), ak = sh(a, 0.62);
    shadow(c, X, Y, W, H);
    r(c, X + 3, Y + 6, 10, 9, ak); r(c, X + 2, Y + 9, 12, 5, ak);
    r(c, X + 4, Y + 6, 8, 8, a); r(c, X + 3, Y + 9, 10, 4, a); r(c, X + 4, Y + 6, 3, 7, al);
    r(c, X + 10, Y + 8, 1, 4, ad); r(c, X + 7, Y + 12, 4, 1, ad);   // creases
    r(c, X + 6, Y + 3, 4, 4, ak); r(c, X + 6, Y + 3, 4, 3, a); r(c, X + 5, Y + 2, 2, 1, a); r(c, X + 9, Y + 2, 2, 1, a);   // the neck, flared
    r(c, X + 5, Y + 6, 6, 1, '#8a6a3a');   // twine
    r(c, X + 6, Y + 9, 4, 2, b); r(c, X + 7, Y + 9, 2, 1, sh(b, 1.2));   // the mark
  },
  // v299: hay; 272: a bale to a tile (stacked where the block is deep, each row lapping the last), its ends cut square,
  // straw lying every way, two turns of twine biting in, wisps on the floor
  haybale: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.28), am = sh(a, 1.1), ad = sh(a, 0.82), ak = sh(a, 0.6), rows = Math.max(1, Math.round(H / T));
    shadow(c, X, Y, W, H);
    for (let j = 0; j < rows; j++) {
      const y = Y + j * T + (rows > 1 ? 0 : 2), last = j === rows - 1, h = last ? Y + H - 1 - y : T + 1, n = Math.max(1, Math.round(W / 32)), bw = W / n;
      for (let i = 0; i < n; i++) {
        const x = X + Math.round(i * bw) + (j % 2 && n > 1 ? 1 : 0), w = Math.round(bw) - 1;
        r(c, x, y + 1, w, h - 1, ak); r(c, x + 1, y, w - 2, h - 1, a); r(c, x + 1, y, w - 2, 5, am); r(c, x + 1, y, w - 2, 1, al); r(c, x + 1, y + 5, w - 2, 1, ad);   // the top, then the front
        for (let q = 0; q < w * h / 9; q++) { const u = (q * 7 + i * 5 + j * 3) % (w - 5), v = (q * 5 + j) % (h - 3); r(c, x + 2 + u, y + 1 + v, 2 + (q % 2), 1, v < 4 ? (q % 3 ? al : ad) : (q % 3 ? ad : am)); }
        for (const tx of [Math.round(w * 0.24), Math.round(w * 0.72)]) { r(c, x + tx, y, 1, h - 1, sh(b, 0.7)); r(c, x + tx, y, 1, 5, b); r(c, x + tx - 1, y + 5, 3, 1, ak); }
      }
    }
    r(c, X + 2, Y + H - 1, 3, 1, a); r(c, X + W - 6, Y + H - 1, 4, 1, a); r(c, X + W - 9, Y + H, 2, 1, ad);
  },
  // v299: a glass display case: a dark wood base with a panel, glass sides catching the light, the find inside on velvet
  case: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.2), ak = sh(a, 0.55);
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 9, W - 2, 6, ak); r(c, X + 2, Y + 9, W - 4, 5, a); r(c, X + 2, Y + 9, W - 4, 1, al);
    r(c, X + 4, Y + 11, W - 8, 2, sh(a, 0.75));   // the base's panel
    r(c, X + 2, Y + 1, W - 4, 9, '#6a7a86'); r(c, X + 3, Y + 2, W - 6, 7, b); r(c, X + 3, Y + 7, W - 6, 2, '#7a2f3a');   // glass and velvet
    r(c, X + 2, Y + 1, W - 4, 1, '#ffffff'); r(c, X + 4, Y + 2, 1, 5, 'rgba(255,255,255,.6)'); r(c, X + 6, Y + 2, 1, 2, 'rgba(255,255,255,.4)');   // glints
  },
  // v299: a fluted stone pedestal: a moulded cap and base, shaded flutes up the column
  pedestal: (c, X, Y, W, H, a, b, p) => {
    const al = sh(a, 1.15), ad = sh(a, 0.8), bk = sh(b, 0.6), bl = sh(b, 1.15);
    shadow(c, X, Y, W, H);
    r(c, X + 4, Y + 7, 8, 7, ad); r(c, X + 5, Y + 7, 6, 7, a); r(c, X + 5, Y + 7, 1, 7, al); for (const fx of [7, 9]) r(c, X + fx, Y + 7, 1, 7, ad);   // the column
    r(c, X + 3, Y + 5, 10, 2, bk); r(c, X + 3, Y + 5, 10, 1, bl);   // cap
    r(c, X + 3, Y + 13, 10, 2, bk); r(c, X + 4, Y + 13, 8, 1, bl);   // base
  },
  // v299: the skeleton on its plinth; 272: a long-necked beast walking: a tail in tapering bones, an arched spine, ribs
  // curving down, legs bent at the knee, a skull with its jaw open, held up on brass rods
  fossil: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.2), ad = sh(a, 0.74), rod = '#a57a2a', bl = sh(b, 1.25), y0 = Y + H - 7;
    r(c, X, y0 + 6, W, 2, SHADE); r(c, X + 1, y0, W - 2, 6, sh(b, 0.55)); r(c, X + 2, y0, W - 4, 5, b); r(c, X + 1, y0, W - 2, 1, bl); r(c, X + 2, y0 + 3, W - 4, 1, sh(b, 0.75)); r(c, X + W / 2 - 6, y0 + 1, 12, 3, '#c9a35a'); r(c, X + W / 2 - 4, y0 + 2, 8, 1, '#6e4e1a');
    const bone = (x, y, w, h) => { r(c, X + x, Y + y, w, h, ad); r(c, X + x, Y + y, w, Math.max(1, h - 1), a); r(c, X + x, Y + y, w, 1, al); };
    r(c, X + 19, Y + 8, 1, H - 15, rod); r(c, X + 37, Y + 7, 1, H - 15, rod);
    const spine = [[1, 13], [4, 12], [7, 11], [10, 9], [13, 8], [16, 6], [19, 5], [22, 4], [25, 4], [28, 4], [31, 4], [34, 5], [37, 5], [40, 4], [42, 2], [44, 0], [46, -2]];
    spine.forEach(([x, y], i) => { const big = i > 3 && i < 13; bone(x, y, 2, big ? 3 : 2); if (big) r(c, X + x, Y + y - 1, 1, 1, a); });   // vertebrae, a spur on each along the back
    for (let i = 0; i < 6; i++) { const x = 20 + i * 3, d = [6, 8, 9, 9, 8, 6][i]; r(c, X + x, Y + 7, 1, d, a); r(c, X + x - 1, Y + 9, 1, d - 4, al); r(c, X + x + 1, Y + 6 + d, 1, 1, ad); }   // ribs
    for (const [x, back] of [[15, 1], [33, 0]]) { bone(x, 8, 4, 3); bone(x + (back ? 0 : 1), 11, 2, 5); bone(x + (back ? 2 : 0), 15, 2, 6); bone(x + (back ? 1 : -1), H - 9, 5, 2); }   // hip and shoulder, legs, feet
    bone(47, -6, 9, 5); bone(55, -4, 5, 3); r(c, X + 49, Y - 4, 2, 2, '#3f3226'); r(c, X + 57, Y - 3, 1, 1, '#3f3226'); bone(49, 1, 9, 2); for (let i = 52; i < 59; i += 2) r(c, X + i, Y - 1, 1, 1, CREAM);   // the skull, its jaw
  },
  // v299: a row of theatre seats; 272: seen from behind, as they face the screen: rounded velvet backs, a brass number on
  // each, cast iron ends with a wooden arm
  seats: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.28), ad = sh(a, 0.75), ak = sh(a, 0.5), n = W / 8;
    r(c, X, Y + 14, W, 2, SHADE);
    for (let i = 0; i < n; i++) {
      const x = X + i * 8;
      r(c, x + 1, Y + 2, 6, 1, ak); r(c, x, Y + 3, 8, 9, ak); r(c, x + 1, Y + 3, 6, 8, a); r(c, x + 1, Y + 3, 6, 1, al); r(c, x + 1, Y + 4, 1, 6, sh(a, 1.12)); r(c, x + 5, Y + 5, 2, 6, ad); r(c, x + 1, Y + 10, 6, 1, ad);
      r(c, x + 3, Y + 6, 2, 1, '#e9c46a'); r(c, x + 1, Y + 12, 6, 1, sh(b, 0.6)); r(c, x + 1, Y + 13, 1, 2, '#2b211a'); r(c, x + 6, Y + 13, 1, 2, '#2b211a');
    }
    for (const x of [X - 1, X + W - 1]) { r(c, x, Y + 6, 2, 9, '#2b2420'); r(c, x, Y + 5, 2, 2, '#a5753f'); r(c, x, Y + 9, 1, 3, '#55483e'); }
  },
  // v299: nest boxes: a row of lit compartments, straw in each, a perch rail, an egg here and there
  nestbox: (c, X, Y, W, H, a, b) => {
    r(c, X, Y + 1, W, 14, sh(a, 0.6)); r(c, X, Y + 1, W, 1, sh(a, 1.25)); r(c, X + 1, Y + 2, W - 2, 12, a);
    for (let i = 0; i < W; i += 8) {
      r(c, X + i + 1, Y + 4, 6, 8, '#3f2a1a'); r(c, X + i + 1, Y + 9, 6, 3, b); for (let k = 1; k < 7; k += 2) r(c, X + i + k, Y + 8, 1, 1, sh(b, 1.2));   // straw
      if ((i / 8) % 3 === 0) { r(c, X + i + 3, Y + 8, 2, 2, '#f4ead2'); r(c, X + i + 3, Y + 8, 1, 1, '#ffffff'); }
    }
    r(c, X, Y + 13, W, 2, sh(a, 0.75)); r(c, X, Y + 13, W, 1, sh(a, 1.15));   // perch
  },
  // v299: a feed hopper: a planked bin on the wall with a lit lid, a chute, the feed tray below with seed in it
  hopper: (c, X, Y, W, H, a, b) => {
    shadow(c, X, Y, W, H);
    r(c, X + 2, Y - 8, 12, 12, sh(a, 0.6)); r(c, X + 3, Y - 8, 10, 11, a); r(c, X + 2, Y - 9, 12, 2, sh(a, 1.2));
    for (let j = -5; j < 3; j += 3) r(c, X + 3, Y + j, 10, 1, sh(a, 0.75));   // planks
    r(c, X + 4, Y + 4, 8, 6, sh(b, 0.65)); r(c, X + 5, Y + 4, 6, 6, b);   // the chute
    r(c, X + 3, Y + 10, 10, 5, sh(a, 0.6)); r(c, X + 3, Y + 10, 10, 1, sh(a, 1.2)); r(c, X + 5, Y + 11, 6, 2, '#e3c56a'); r(c, X + 6, Y + 11, 2, 1, '#f4dc8a');
  },
  // v299: a feed trough: planked sides lit on top, hay heaped or water in it, little feet
  trough: (c, X, Y, W, H, a, b, p) => {
    shadow(c, X, Y, W, H);
    r(c, X + 1, Y + 7, W - 2, 7, sh(a, 0.6)); r(c, X + 2, Y + 7, W - 4, 6, a); r(c, X + 1, Y + 7, W - 2, 1, sh(a, 1.25)); r(c, X + 2, Y + 11, W - 4, 1, sh(a, 0.78));
    const fill = p.hay ? '#e3c56a' : b; r(c, X + 2, Y + 8, W - 4, 3, fill); r(c, X + 3, Y + 8, W - 6, 1, sh(fill, 1.2));
    if (p.hay) for (let i = X + 3; i < X + W - 3; i += 3) { r(c, i, Y + 5, 1, 4, '#c9a83a'); r(c, i + 1, Y + 6, 1, 2, '#f4dc8a'); }
    r(c, X + 2, Y + 14, 2, 1, '#3f2a1a'); r(c, X + W - 4, Y + 14, 2, 1, '#3f2a1a');
  },
  // v299: a stall divider: a post lit on one side, an iron ring with a rope, a footing block
  stall: (c, X, Y, W, H, a, b) => {
    r(c, X + 6, Y + 1, 4, H - 2, sh(a, 0.65)); r(c, X + 6, Y + 1, 3, H - 3, a); r(c, X + 6, Y + 1, 1, H - 3, sh(a, 1.25)); r(c, X + 6, Y + 1, 4, 1, sh(a, 1.25));
    r(c, X + 7, Y + 4, 2, H - 8, sh(b, 0.8)); r(c, X + 9, Y + 6, 2, 2, '#8d939a'); r(c, X + 10, Y + 8, 1, 4, '#c9b68e');   // ring, rope
    r(c, X + 5, Y + H - 3, 6, 2, sh(b, 0.6)); r(c, X + 5, Y + H - 3, 6, 1, b);
  },
  // v299: a low stage; 272: boards running back from the edge, a worn rug where the player stands, a brass lip with
  // footlights along it and a pleated skirt below
  stage: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.18), ad = sh(a, 0.82), bk = sh(b, 0.55), e = Y + H - 7;
    r(c, X - 1, Y, W + 2, H, bk); r(c, X, Y, W, H - 7, a);
    for (let i = 0, k = 0; i < W; i += 5, k++) { r(c, X + i, Y, 1, H - 7, b); r(c, X + i + 1, Y, 1, H - 7, al); const j = (k * 9 + 5) % (H - 10); r(c, X + i, Y + j, Math.min(5, W - i), 1, b); if (i + 4 < W) { r(c, X + i + 2, Y + j + 2, 1, 1, ad); r(c, X + i + 3, Y + (j + 9) % (H - 11), 1, 4, ad); } }
    r(c, X + W / 2 - 9, Y + 6, 18, 12, '#5a2230'); r(c, X + W / 2 - 8, Y + 7, 16, 10, '#8a3a48'); r(c, X + W / 2 - 6, Y + 9, 12, 6, '#a5564e'); r(c, X + W / 2 - 4, Y + 11, 8, 2, '#e3b45a');
    r(c, X - 1, e, W + 2, 2, '#a57a2a'); r(c, X - 1, e, W + 2, 1, '#f0cf7a');
    for (let i = 0; i < W; i += 4) { r(c, X + i, e + 2, 4, 5, '#6e2430'); r(c, X + i, e + 2, 2, 5, '#8f3440'); r(c, X + i + 3, e + 2, 1, 5, '#4a1822'); }
    for (let i = 5; i < W - 3; i += 7) { r(c, X + i, e - 2, 3, 2, '#7a5a22'); r(c, X + i, e - 2, 3, 1, blink(900, 2) ? '#ffe9a8' : '#ffd97a'); }
  },
  // ---- on the floor, walked over ----
  // v299: a pair of boots by the door: shafts with a turned cuff, laces, soles and a scuff of light on each toe
  boots: (c, X, Y, W, H, a, b) => {
    const al = sh(a, 1.25), ak = sh(a, 0.6);
    r(c, X + 2, Y + 14, 13, 1, SHADE);
    for (const [bx, by] of [[3, 7], [9, 6]]) {
      r(c, X + bx, Y + by, 4, 7, ak); r(c, X + bx, Y + by, 3, 6, a); r(c, X + bx, Y + by, 4, 1, al);   // shaft, cuff
      r(c, X + bx + 1, Y + by + 2, 1, 1, ak); r(c, X + bx + 1, Y + by + 4, 1, 1, ak);   // laces
      r(c, X + bx, Y + by + 5, 6, 2, a); r(c, X + bx + 4, Y + by + 5, 1, 1, al); r(c, X + bx, Y + by + 7, 6, 1, b);   // foot, toe, sole
    }
  },
  // v299: wood shavings on the floor: curls in two tones, lit on top, a few loose flakes
  shavings: (c, X, Y, W, H, a, b) => {
    [[2, 4], [9, 3], [5, 9], [11, 10], [7, 13]].forEach(([u, v], i) => { r(c, X + u, Y + v, 3, 1, a); r(c, X + u, Y + v, 1, 1, sh(a, 1.25)); r(c, X + u + (i % 2 ? 0 : 2), Y + v + 1, 2, 1, b); r(c, X + u + 1, Y + v - 1, 1, 1, a); r(c, X + u + 3, Y + v + 1, 1, 1, sh(b, 0.7)); });
    for (const [u, v] of [[13, 5], [3, 12], [12, 14]]) r(c, X + u, Y + v, 1, 1, a);
  },
  // v299: papers on the floor: two sheets fanned out, lines of writing, a curled corner and a shadow
  papers: (c, X, Y, W, H, a, b, p) => {
    if (p.top) return;   // 229: these sheets are something: a list, a rota, an open book
    r(c, X + 3, Y + 11, 9, 1, SHADE); r(c, X + 7, Y + 13, 8, 1, SHADE);
    r(c, X + 2, Y + 4, 9, 7, sh(a, 0.85)); r(c, X + 2, Y + 4, 9, 6, a); [6, 8].forEach((o) => r(c, X + 3, Y + o, o === 8 ? 4 : 6, 1, b));
    r(c, X + 6, Y + 7, 8, 6, '#cfc2a4'); r(c, X + 6, Y + 7, 8, 5, '#e8dcc0'); [9, 11].forEach((o) => r(c, X + 7, Y + o, o === 11 ? 3 : 6, 1, b));
    r(c, X + 13, Y + 7, 1, 1, '#cfc2a4'); r(c, X + 12, Y + 7, 1, 1, '#f4ead2');   // the curled corner
  },
};

// v100: rain on a window pane: drops that run down the glass and beads that cling to it, from the pane's own seed.
function rainOnGlass(c, X, Y, W, H, night) {
  const t = performance.now() / 1000, run = night ? 'rgba(170,190,220,.55)' : 'rgba(225,238,248,.8)', bead = night ? 'rgba(170,190,220,.4)' : 'rgba(235,245,252,.7)';
  for (let i = 0; i < W; i += 3) {
    const seed = (X * 7 + i * 13) % 17, speed = 9 + (seed % 5) * 3, y = Math.max(0, (((t * speed + seed * 5) % (H + 6)) - 3) | 0);
    if (y < H) r(c, X + i + (seed % 2), Y + y, 1, Math.min(3, H - y), run);
    if (seed % 3 === 0) r(c, X + i + 1, Y + ((seed * 3) % Math.max(1, H - 1)), 1, 1, bead);
  }
}

// Rugs: lie under everything, walked over. 272: bound at the edge, woven rather than flat, tassels at the two short ends.
// [x, y, w, h, [border, field], pattern]: rag (braided, round and round), stripe, diamond (a medallion), plain (sprigs).
export function drawRug(c, [x, y, w, h, [a, b], pat]) {
  const X = x * T + 1, Y = y * T + 1, W = w * T - 2, H = h * T - 2, al = sh(a, 1.28), ad = sh(a, 0.72), bd = sh(b, 0.88), bl = sh(b, 1.12);
  const wide = W >= H, ring = (d, col, t = 1) => { r(c, X + d, Y + d, W - 2 * d, t, col); r(c, X + d, Y + H - d - t, W - 2 * d, t, col); r(c, X + d, Y + d, t, H - 2 * d, col); r(c, X + W - d - t, Y + d, t, H - 2 * d, col); };
  if (pat === 'rag') {
    r(c, X + 2, Y + H, W - 4, 1, SHADE); r(c, X + 1, Y, W - 2, H, ad); r(c, X, Y + 1, W, H - 2, ad);
    const cols = [a, b, al, b, ad, bl];
    for (let d = 1, k = 0; d < Math.min(W, H) / 2; d += 3, k++) {   // a braid three wide: two strands and the seam it is sewn by
      const col = cols[k % cols.length]; ring(d, sh(col, 0.8), Math.min(3, Math.ceil(Math.min(W, H) / 2) - d)); ring(d, col, Math.min(2, Math.ceil(Math.min(W, H) / 2) - d));
      for (let i = d + (k % 2) * 2; i < W - d; i += 4) { r(c, X + i, Y + d, 1, 2, sh(col, 0.84)); r(c, X + i, Y + H - d - 3, 1, 2, sh(col, 0.84)); }
      for (let i = d + 2; i < H - d - 2; i += 4) { r(c, X + d, Y + i, 2, 1, sh(col, 0.84)); r(c, X + W - d - 3, Y + i, 2, 1, sh(col, 0.84)); }
    }
    return;
  }
  for (let i = 1; i < (wide ? H : W) - 1; i += 2) for (const e of [0, 1]) { if (wide) r(c, e ? X + W - 2 : X, Y + i, 2, 1, e ? '#d9c9a0' : '#f4ead2'); else r(c, X + i, e ? Y + H - 2 : Y, 1, 2, e ? '#d9c9a0' : '#f4ead2'); }   // tassels
  const L = X + (wide ? 2 : 0), P = Y + (wide ? 0 : 2), w2 = W - (wide ? 4 : 0), h2 = H - (wide ? 0 : 4);
  r(c, L, P + h2, w2, 1, SHADE); r(c, L, P, w2, h2, ad); r(c, L + 1, P + 1, w2 - 2, h2 - 2, a); r(c, L + 1, P + 1, w2 - 2, 1, al);
  const u = L + 4, v = P + 4, fw = w2 - 8, fh = h2 - 8;
  for (let i = 3; i < w2 - 3; i += 4) { r(c, L + i, P + 2, 2, 1, b); r(c, L + i, P + h2 - 3, 2, 1, b); }   // a stitched line in the border
  for (let i = 5; i < h2 - 4; i += 4) { r(c, L + 2, P + i, 1, 2, b); r(c, L + w2 - 3, P + i, 1, 2, b); }
  r(c, u - 1, v - 1, fw + 2, fh + 2, ad); r(c, u, v, fw, fh, b);
  for (let j = 1; j < fh; j += 2) for (let i = (j >> 1) % 2 * 2; i < fw; i += 4) r(c, u + i, v + j, 1, 1, bd);   // the weave
  const put = (i, j, pw, col) => { const s0 = Math.max(0, i), s1 = Math.min(fw, i + pw); if (s1 > s0 && j >= 0 && j < fh) r(c, u + s0, v + j, s1 - s0, 1, col); };
  const lozenge = (cx, cy, rx, ry, col) => { for (let j = -ry; j <= ry; j++) { const q = Math.round(rx * (1 - Math.abs(j) / (ry + 1))); put(cx - q, cy + j, 2 * q + 1, col); } };
  if (pat === 'stripe') {   // bands across the short way: a broad one, a thin pair, a row of small lozenges
    const len = wide ? fw : fh, span = wide ? fh : fw, bar = (at, t, col) => { if (at >= 0 && at + t <= len) { if (wide) r(c, u + at, v, t, span, col); else r(c, u, v + at, span, t, col); } };
    const n = Math.max(1, Math.round(len / 18)), step = len / n;
    for (let k = 0; k < n; k++) {
      const m = Math.round((k + 0.5) * step); bar(m - 5, 1, a); bar(m - 3, 7, a); bar(m + 5, 1, a); bar(m - 3, 1, al); bar(m + 3, 1, ad);
      for (let i = 3; i < span - 2; i += 6) { if (wide) lozenge(m, i, 2, 1, bl); else lozenge(i, m, 1, 2, bl); }
    }
  } else if (pat === 'diamond') {   // a medallion of lozenges one in another, a small one either side, the corners cut off
    const cx = (fw - 1) >> 1, cy = (fh - 1) >> 1, ry = cy - 1, rx = Math.min(cx - 1, Math.round(ry * 1.5));
    for (let j = 0; j < Math.min(8, cy); j++) { const q = 11 - Math.round(j * 1.5); for (const jj of [j, fh - 1 - j]) { put(0, jj, q, j === Math.min(8, cy) - 1 ? ad : a); put(fw - q, jj, q, a); } }
    if (cx - rx > 12) for (const s1 of [-1, 1]) { const q = cx + s1 * (rx + Math.round((cx - rx) / 2)); lozenge(q, cy, 5, 7, ad); lozenge(q, cy, 4, 5, bl); lozenge(q, cy, 2, 2, a); }
    lozenge(cx, cy, rx, ry, ad); lozenge(cx, cy, rx - 2, ry - 1, a); lozenge(cx, cy, Math.round(rx * 0.7), Math.round(ry * 0.7), bl); lozenge(cx, cy, Math.round(rx * 0.52), Math.round(ry * 0.52), a); lozenge(cx, cy, Math.max(2, Math.round(rx * 0.24)), Math.max(1, Math.round(ry * 0.24)), bl);
  } else for (let j = 4, k = 0; j < fh - 2; j += 7, k++) for (let i = 5 + (k % 2) * 6; i < fw - 3; i += 12) { put(i, j - 1, 1, a); put(i - 1, j, 3, a); put(i, j, 1, bl); put(i, j + 1, 1, a); put(i, j + 2, 1, ad); }   // sprigs
}

// 229: the piece as its kind draws it, then what its floor plan adds to it: a picture of its own (pic), a bed's quilt,
// the things on it (top). render/decor/ has them all.
export function drawPiece(c, p) {
  const P = PIECES[p.k], [a, b] = p.c || P.c, X = p.x * T, Y = p.y * T, W = p.w * T, H = p.h * T;
  if (p.pic) drawPicture(c, p, W, H, b);
  else if (p.k === 'flowers' && POTS[G.outlook?.season]) POTS[G.outlook.season](c, X, Y, a, b);   // 231
  else if (P.furn) for (let i = 0; i < p.w; i++) drawFurniture(c, X + i * T, Y + (p.h - 1) * T, { shape: P.furn, colors: [a, b] });   // the farmhouse furniture art, one tile, along the block
  else {
    ART[P.shape](c, X, Y, W, H, a, b, p, P);
    if (p.hang && p.k === 'nets') HANGS[p.hang](c, X, Y + 3, W, H - 4);
  }
  if (p.quilt) QUILTS[p.quilt](c, X + 1, Y + 14, W - 2, H - 18, a);
  if (p.top && SURFACE[p.k]) drawTops(c, p, X, Y, W, H);
}
