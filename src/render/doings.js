// v147: the things neighbours do where they stop (data/doings.js): a prop in the hand or on the ground beside
// them, moving a little. Mirrored when they face left.
// v191: redrawn as small sprites (rows of palette letters) with three-tone shading and a darker outline of their
// own colour, held in the hand or set on the ground with a soft shadow.
// 134a: held for real. A prop's art marks the pixels a hand grips (grip(x, y)); the prop is moved to where the
// sprite's hand really is in this facing and step (PERSON.hands, from tools/sprites/person_full.py), and a hand closes
// over each grip, a short sleeve reaching to it from the sprite's hand when the grip is a pixel or more away. Facing
// away, a held prop is drawn behind the body (drawDoing's 'behind' layer, before the person), never simply hidden.
// Front views are drawn for the hands at (4, -5) and (-5, -5), side views (`side`, else the front art) for the near
// hand at (1, -5): an adult standing. Nothing held passes in front of the head. Juno's satchel is worn (her look's bag).
import { r } from './pixel.js';
import { handsOf, sleeveOf } from './holding.js';
import { PERSON } from '../data/person.js';
import { lookOf } from '../data/people.js';

// One palette for every prop, so the set reads as one hand. '.' is nothing.
const PAL = {
  o: '#2e2219', s: 'rgba(0,0,0,.22)', L: 'rgba(240,240,235,.65)',
  W: '#b88c5a', w: '#8a6440', d: '#5e3f24',                       // wood: light, mid, dark
  I: '#d4d8de', i: '#9498a2', j: '#5c606a',                       // iron
  P: '#fbf5e6', p: '#e4d8bc', q: '#b8a682',                       // paper
  R: '#e8604c', r: '#a83a30',                                     // red
  G: '#8cc152', g: '#5a9435', h: '#36602a',                       // green
  B: '#a4dcf0', b: '#5a94c0', n: '#3a6488',                       // blue
  Y: '#ffe594', y: '#ecb84c', z: '#b07e2a',                       // gold
  V: '#d0804a', v: '#a0522d', u: '#6a2e16',                       // varnish (the fiddle)
  c: '#b88454', e: '#8a5a32', k: '#5a3820',                       // leather
  m: '#d2bc86', M: '#9c8452',                                     // net twine
  t: '#46684a', T: '#2e4a32',                                     // the ledger's green cloth
  x: '#6e4a2e',                                                   // turned soil
};

// Rows of letters to runs of one colour, worked out once per sprite.
const RUNS = new WeakMap();
function runs(rows) {
  let out = RUNS.get(rows);
  if (out) return out;
  out = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ch = row[x];
      let k = x + 1;
      while (k < row.length && row[k] === ch) k++;
      if (ch !== '.' && ch !== ' ') out.push([x, y, k - x, ch]);
      x = k;
    }
  });
  RUNS.set(rows, out);
  return out;
}
// R(dx, dy, w, h, colour) records a rect from the feet, facing right (moved by sx, sy); R.spr(ox, oy, rows) a sprite.
const record = (sx = 0, sy = 0) => {
  const out = [];
  const R = (dx, dy, w, h, col) => { out.push([dx + sx, dy + sy, w, h, col]); };
  R.spr = (ox, oy, rows) => { for (const [x, y, w, ch] of runs(rows)) R(ox + x, oy + y, w, 1, PAL[ch]); };
  R.out = out;
  return R;
};
// A straight run of pixels from (x0, y0) to (x1, y1), both ends included.
function line(R, x0, y0, x1, y1, col) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)), 1, 1, col);
}
// Every Nth column of a sprite: a flat thing (a book, a map) seen at an angle from the side.
const squeeze = (rows) => rows.map((row) => [...row].filter((_, i) => i % 2 === 0).join(''));
const step = (t, rate, n) => Math.floor(t * rate) % n;
// A round, stepped pool of light (rows of one rect each), centred on (cx, cy).
const disc = (R, cx, cy, rad, col) => {
  for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, col); }
};

// --- the sprites ---
const NET = [
  'odYdddddYdo',
  'M.M.M.M.M.M',
  '.m.m.m.m.m.',
  'M.M.M.M.M.M',
  '.m.m.m.m.m.',
  '..M.M.M.M..',
];
const EASEL = [
  'ooooooooo',
  'oBBBBBYBo',
  'oBBBBBBBo',
  'oBBGgBBBo',
  'oGGgGGGGo',
  'oggghgggo',
  'ooooooooo',
];
const EASEL_LEGS = [
  'ddddddddd',
  '.wW...Ww.',
  '.w..d..w.',
  '.w..d..w.',
  'w...d...w',
  'w...d...w',
  'w...d...w',
  'w.......w',
  'w.......w',
  'w.......w',
  'w.......w',
  'sssssssss',
];
const SKETCHBOOK = [
  'ePPPPPe',
  'ePqqPPe',
  'ePPpqPe',
  'ePqPPPe',
  'eeeeeee',
];
const TRUG = [
  '..G.gR..',
  '.GgGhRg.',
  'WWWWWWWW',
  'dwwwwwwd',
  '.dddddd.',
  'ssssssss',
];
const HAMMER_HEAD = ['jIIIj', 'jiiij'];
const SAWHORSE = [
  'pWWWWWWWWWWWWWWp',
  'wwwwwdwwwwwwwwww',
  '..d.d.....d.d...',
  '..d.d.....d.d...',
  '.d...d...d...d..',
  '.d...d...d...d..',
  'ssssssssssssssss',
];
const SAW = ['dwIIIIIIj', 'dwiiiiiij', '..jijijij'];   // the handle on the left, in the hand
const FIDDLE = [
  '.VVv.....',
  'VVuvuuuuu',
  'vVvvv...u',
  '.vvu.....',
];
const BOOK = [
  '.PPPoPPP.',
  'rPqPoPqPr',
  'rPPqoPPqr',
  'rPqPoPqPr',
  'rrrrrrrrr',
];
const PAGE = ['.PP', 'PPq'];
const MAP = [
  'qpPPPPPPPpq',
  'qPPbPPGPPPq',
  'qPPbbPhGPPq',
  'qPGPbPPrPrq',
  'qPhPPbbPrPq',
  'qpppppppppq',
];
const POT = [
  '.jjj.',
  'j...j',
  'YYYYy',
  'iIIij',
  'iIiij',
  'jjjjj',
  'sssss',
];
const LEDGER = [
  'tPPoPPt',
  'tPqoPqt',
  'tPPoqPt',
  'tPqoPPt',
  'TTTTTTT',
];
const MUG = ['IIIi.', 'IiijI', 'Iiij.', 'IiijI', 'jjjj.'];
const RAG = ['.PP', 'PPp', 'Ppq'];
const DOC_BAG = [
  '..kkk..',
  '.k...k.',
  'ceeYeec',
  'eeeeeek',
  'eeeeeek',
  'kkkkkkk',
  'sssssss',
];
const WRENCH = ['..j.j', '.iIIi', '.Ij..', 'Ij...', 'jj...'];   // held at the bottom left, the jaws up and away
const LANTERN = ['.jjj.', 'jYYYj', 'jYPYj', 'jYYYj', '.jjj.'];
const BOWL = ['PyYyyP', 'pPPPPq', '.pPPq.', '..qq..'];
const BASKET = [
  '.dddd.',
  'd....d',
  'dGRRWd',
  'WwWwWw',
  'wWwWwW',
  '.wWwW.',
];

// ground(R, t): on the ground beside them, from the feet. held: { f(R, t, grip), side?(R, t, grip), two?, fixed? }:
// f draws for the front hands (4, -5) and (-5, -5), side for the near hand (1, -5); grip(x, y) marks where a hand
// holds it. two: in both hands (moved with the middle of the hands, not the right one). fixed: tied to something on the
// ground (the easel), so it stays put and the arm reaches. worn: a part of the look instead (data/people.js gear).
// 183f: a column further out where the head is wider than the 16 x 20 one (its right column +3), so what is raised
// beside it (the hammer, the wrench's jaws) clears the face; 0 on the 16 x 20 sheet.
const OUT = PERSON.anchors.head[1] > 7 ? 3 : PERSON.anchors.head[1] > 3 ? 1 : 0;
const HAMMER = (R, t, grip) => {
  const s = step(t, 3, 3);
  grip(4, -5);
  if (s === 0) { line(R, 5, -6, 8 + OUT, -9, PAL.w); R.spr(6 + OUT, -11, HAMMER_HEAD); }   // raised, up and away from the face (183f, 205: OUT further beside a wider head)
  else if (s === 1) { R(5, -6, 5, 1, PAL.w); R.spr(10, -8, ['ij', 'Ij', 'Ij', 'ij']); }
  else {
    line(R, 5, -5, 7, -3, PAL.w); R.spr(6, -2, HAMMER_HEAD);
    R(11, -4, 1, 1, PAL.Y); R(12, -6, 1, 1, PAL.y); R(5, -2, 1, 1, PAL.Y); R(10, -1, 1, 1, PAL.y);   // sparks
  }
};
const WRENCHING = (R, t, grip, { view } = {}) => {   // 183f: facing you, two columns out beside a wider head, so the raised jaws clear it
  const k = step(t, 1.5, 2), o = view === 'side' ? 0 : Math.min(2 * OUT, 4), d = OUT > 1 && view !== 'side' ? 1 : 0;   // 205: beside the painted hair, lower too, under the chin
  R.spr(4 + o, -9 - k + d, WRENCH); grip(4 + o, -5 - k + d);
};
// The front art moved by (dx, dy), its grips with it.
const moved = (f, dx, dy = 0) => (R, t, grip, at = {}) => {
  const M = (x, y, w, h, col) => R(x + dx, y + dy, w, h, col);
  M.spr = (ox, oy, rows) => R.spr(ox + dx, oy + dy, rows);
  f(M, t, (x, y) => grip(x + dx, y + dy), { ...at, sx: (at.sx || 0) + dx, sy: (at.sy || 0) + dy });
};
// 134e: a broom (redrawn): as long as a broom is (chest high), held in the hand at the hip, its top at the chest and its foot
// on the ground in front. Swept side to side about the hand, as a lever: the foot one way, the top the other. Dust
// flies off the end of each stroke.
const WATERING = (R, t, grip) => {   // held low at the hip by its handle, the spout tipped over the bed
  const tip = step(t, 0.8, 2);
  R(3, -3, 5, 3, PAL.i); R(3, -3, 5, 1, PAL.I); R(3, -1, 5, 1, PAL.j);   // the can
  R(4, -5, 3, 1, PAL.j); R(3, -4, 1, 1, PAL.j); R(7, -4, 1, 1, PAL.j);   // its handle
  line(R, 8, -2, 11, -4 + tip, PAL.j); R(11, -5 + tip, 2, 1, PAL.i);     // the spout and its rose
  const k = step(t, 6, 2);
  R(12, -3 + tip + k, 1, 1, PAL.B); R(11, -1 + k, 1, 1, PAL.b);           // drops
  grip(5, -5);
};
const BROOM = (R, t, grip, { sy = 0 } = {}) => {   // 183f: its top at the chest and its foot on the ground wherever the hand is (sy: how far it moved)
  const k = [-1, 0, 1, 0][step(t, 2.6, 4)], fx = 6 + k, g = -sy, top = PERSON.anchors.shoulders - PERSON.h - sy;
  const tx = 4 - Math.round((2 + k) * (-6 - top) / 3);   // leaning a third of a column a row, as before
  line(R, 4, -5, tx, top + 1, PAL.w); R(tx, top, 1, 1, PAL.d);                       // the handle up from the hand to the chest, its end
  line(R, 4, -5, fx, g - 2, PAL.w);                                                   // and down to the foot
  R(fx - 1, g - 2, 3, 1, PAL.d);                                                      // the binding
  R(fx - 2, g - 1, 5, 1, PAL.y); R(fx - 2, g, 5, 1, PAL.z);                           // the bristles, splayed on the ground
  if (k) R(fx + 3 * k, g, 1, 1, PAL.L);                                               // dust at the end of a stroke
  grip(4, -5);
};
const EASEL_X = Math.max(0, PERSON.anchors.head[1] - 3);   // 0 beside the 16 x 20 head (its right column +3)
const ART = {
  broom: { held: { f: BROOM, side: moved(BROOM, -3) } },
  rod: { held: {
    f: (R, t, grip, { sx = 0, sy = 0 } = {}) => {
      grip(4, -5);
      R(4, -6, 1, 2, PAL.y); R(5, -7, 1, 1, PAL.z);                                      // the cork grip
      const bob = step(t, 1.5, 4) === 0 ? 1 : 0, g = -sy;
      // 183f: the rod up at 45 degrees where it clears the head; on a sheet with a wider head (or the hand higher) it
      // is held lower, two columns out a row, out in front under the chin, and the float still sits on the water
      const clear = ([x, y]) => x + sx > PERSON.anchors.head[1] + 1 || y + sy > PERSON.anchors.shoulders - PERSON.h - 1;
      const steep = Array.from({ length: 9 }, (_, i) => [5 + i, -8 - i]);
      if (steep.every(clear) && !g) {
        steep.forEach(([x, y], i) => R(x, y, 1, 1, i % 3 === 2 ? PAL.W : PAL.d));
        R(14, -16, 1, 7, PAL.L); R(15, -9, 1, 6 + bob, PAL.L);                         // the line, sagging
        R(14, -3 + bob, 3, 1, PAL.R); R(14, -2 + bob, 3, 1, PAL.P); R(15, -4 + bob, 1, 1, PAL.r);
        if (bob) { R(12, 0, 2, 1, PAL.L); R(17, 0, 2, 1, PAL.L); }                     // a ripple when it dips
        return;
      }
      for (let i = 0; i < 12; i++) R(5 + i, -8 - (i >> 1), 1, 1, i % 3 === 2 ? PAL.W : PAL.d);
      R(16, -13, 1, g + 9 + bob, PAL.L);                                                // the line, straight down
      R(15, g - 3 + bob, 3, 1, PAL.R); R(15, g - 2 + bob, 3, 1, PAL.P); R(16, g - 4 + bob, 1, 1, PAL.r);
      if (bob) { R(13, g, 2, 1, PAL.L); R(18, g, 2, 1, PAL.L); }
    },
    side: (R, t, grip, { sy = 0 } = {}) => {                                            // lower, out in front, under the chin
      grip(1, -5);
      R(1, -6, 1, 2, PAL.y);
      for (let i = 0; i < 12; i++) R(2 + i, -7 - (i >> 1), 1, 1, i % 3 === 2 ? PAL.W : PAL.d);
      const bob = step(t, 1.5, 4) === 0 ? 1 : 0, g = -sy;                               // 183f: the float on the water wherever the hand is
      R(14, -12, 1, 8 + bob + g, PAL.L);
      R(13, g - 3 + bob, 3, 1, PAL.R); R(13, g - 2 + bob, 3, 1, PAL.P); R(14, g - 4 + bob, 1, 1, PAL.r);
      if (bob) { R(11, g, 2, 1, PAL.L); R(16, g, 2, 1, PAL.L); }
    },
  } },
  nets: { held: {
    two: true,
    f: (R, t, grip) => {                                                               // a pole across both hands, the mesh hanging
      R.spr(-6, -5, NET.slice(0, 1));
      R.spr(-6 + step(t, 2, 2), -4, NET.slice(1));                                    // the mesh sways
      grip(-5, -5); grip(4, -5);
    },
    side: (R, t, grip) => {
      R(1, -5, 7, 1, PAL.d); R(4, -5, 1, 1, PAL.Y); R(8, -5, 1, 1, PAL.o);
      R.spr(2 + step(t, 2, 2), -4, NET.slice(1).map((row) => row.slice(0, 6)));
      grip(1, -5);
    },
  } },
  easel: {   // 183f: stood EASEL_X further out beside a wider head, so the canvas and the brush stay clear of the face
    ground: (R) => { R.spr(6 + EASEL_X, -11, EASEL_LEGS); R.spr(6 + EASEL_X, -18, EASEL); },
    held: { fixed: true, f: (R, t, grip, { view } = {}) => {
      const e = EASEL_X;
      if (step(t, 1, 3) === 1) R(10 + e, -15, 1, 1, PAL.R);                           // a new dab of colour
      const k = step(t, 3, 2);
      if (e && view === 'side') {   // 183f: side on, the hand stays within reach, low, the brush angled up past the nose
        grip(5, -8);
        const n = PERSON.anchors.head[1] + 1;                                           // 205: past the head, however wide
        R(6, -9, n - 6, 1, PAL.d); R(n, -9, 1, 1, PAL.w); R(n + 1, -10 - k, 1, 1, PAL.k); R(n + 2, -11 - k, 1, 1, PAL.b);
        return;
      }
      const h = Math.min(6 + e, 10);   // 205: the hand no further out than the arm reaches, the brush's handle longer instead
      grip(h, -8);
      R(h, -9, 7 + e - h, 1, PAL.d); R(7 + e, -10, 1, 1, PAL.w); R(7 + e, -11 - k, 1, 1, PAL.k); R(8 + e, -12 - k, 1, 1, PAL.b);   // the brush, dabbing
    } },
  },
  sketch: { held: {
    f: (R, t, grip) => {                                                               // the book in one hand, the pencil in the other
      R.spr(-4, -7, SKETCHBOOK); grip(-5, -5);
      const k = step(t, 4, 4);
      R(-3 + k, -4, 1, 1, PAL.o); R(-2 + k, -5, 1, 1, PAL.y); R(-1 + k, -6, 1, 1, PAL.y);
      grip(k, -6);
    },
    side: (R, t, grip) => {
      R.spr(2, -7, squeeze(SKETCHBOOK)); grip(1, -5);
      const k = step(t, 4, 2);
      R(3 + k, -8, 1, 1, PAL.y); R(3 + k, -7, 1, 1, PAL.o);
    },
  } },
  trowel: {
    ground: (R, t) => {
      R.spr(6, -5, TRUG); R(3, -1, 3, 1, PAL.x);
      if (step(t, 2, 2)) { R(2, -2, 1, 1, PAL.x); R(6, -3, 1, 1, PAL.x); }            // soil flicked up
    },
    held: { f: (R, t, grip) => {
      const k = step(t, 2, 2);
      grip(4, -5 + k); R(4, -6 + k, 1, 2, PAL.w); R(4, -4 + k, 1, 2, PAL.I); R(5, -3 + k, 1, 1, PAL.i);
    } },
  },
  // 134j: watering the garden on a dry morning: a can by its handle, the spout tipped, drops falling.
  watercan: { held: { f: WATERING, side: moved(WATERING, -2) } },
  hammer: { held: { f: HAMMER, side: moved(HAMMER, -1) } },
  saw: {
    ground: (R, t) => { R.spr(5, -6, SAWHORSE); R(14, -4 + step(t, 6, 4), 1, 1, PAL.W); R(13, -1, 3, 1, PAL.p); },   // sawdust falling, a little heap
    held: { f: (R, t, grip) => { const k = step(t, 6, 3); R.spr(4 + k, -8, SAW); grip(4 + k, -7); } },
  },
  satchel: { worn: 'bag' },
  fiddle: { held: {
    f: (R, t, grip) => {                                                               // under the chin, the neck to their left
      R.spr(-1, -8, FIDDLE); R(8, -8, 1, 1, PAL.u); grip(6, -6);
      const k = step(t, 4, 2);
      line(R, -7 + k, -4, 2 + k, -7, PAL.P); R(-7 + k, -4, 1, 1, PAL.d);              // the bow, across the strings
      grip(-5 + k, -5);
    },
    side: (R, t, grip) => {
      R.spr(0, -8, FIDDLE); R(9, -8, 1, 1, PAL.u);
      const k = step(t, 4, 2);
      line(R, k, -3, 4 + k, -8, PAL.P); R(k, -3, 1, 1, PAL.d);
      grip(1 + k, -4);
    },
  } },
  book: { held: {
    two: true,
    f: (R, t, grip, { sy = 0, chin = -99 } = {}) => {
      const d = Math.max(0, chin + 1 - (-7 + sy));                                     // 183f: lower where the face is close above the hands (a child's big head)
      R.spr(-4, -7 + d, BOOK); grip(-5, -5); grip(4, -5);
      if (step(t, 0.5, 4) === 0) R.spr(-3, -7 + d, PAGE);                            // a page turning
    },
    side: (R, t, grip) => {
      R.spr(2, -7, squeeze(BOOK)); grip(1, -5);
      if (step(t, 0.5, 4) === 0) R(3, -7, 2, 1, PAL.P);
    },
  } },
  map: { held: {
    two: true,
    f: (R, t, grip) => {
      R.spr(-5, -7, MAP); grip(-5, -5); grip(4, -5);
      R(-5, -8, 1, 1, PAL.p); R(5, -8, 1, 1, PAL.p); R(-5, -1, 1, 1, PAL.q); R(5, -1, 1, 1, PAL.q);   // the rolled ends
    },
    side: (R, t, grip) => {
      R.spr(2, -7, squeeze(MAP)); grip(1, -5);
      R(2, -8, 1, 1, PAL.p); R(7, -8, 1, 1, PAL.p); R(2, -1, 1, 1, PAL.q); R(7, -1, 1, 1, PAL.q);
    },
  } },
  bees: { ground: (R, t) => {
    for (let i = 0; i < 4; i++) {
      const x = Math.round(Math.sin(t * 2.6 + i * 1.7) * 8), y = -17 + Math.round(Math.cos(t * 3.3 + i * 2.1) * 4);
      R(x, y, 1, 1, PAL.y); R(x + 1, y, 1, 1, PAL.o);
      if (step(t + i * 0.13, 10, 2)) R(x, y - 1, 1, 1, PAL.L);                         // wings, a blur
    }
  } },
  brush: {
    ground: (R) => { R.spr(6, -6, POT); R(2, -1, 4, 1, PAL.z); R(3, -1, 2, 1, PAL.y); },   // the pot, the fresh stroke
    held: { f: (R, t, grip) => {
      const k = step(t, 3, 2);
      R(4, -8 + k, 1, 3, PAL.w); R(4, -5 + k, 1, 1, PAL.k); R(4, -4 + k, 1, 1, PAL.y);   // handle, ferrule, wet bristles
      grip(4, -6 + k);
    } },
  },
  ledger: { held: {
    f: (R, t, grip) => {                                                               // the ledger in one hand, the quill in the other
      R.spr(-4, -7, LEDGER); grip(-5, -5);
      const k = step(t, 3, 3);
      R(-2 + k, -4, 1, 1, PAL.o); R(-1 + k, -5, 1, 1, PAL.p); R(k, -6, 1, 1, PAL.P); R(1 + k, -7, 1, 1, PAL.P); R(1 + k, -8, 1, 1, PAL.P);
      grip(k, -6);
    },
    side: (R, t, grip) => {
      R.spr(2, -7, squeeze(LEDGER)); grip(1, -5);
      const k = step(t, 3, 2);
      R(3 + k, -8, 1, 1, PAL.P); R(3 + k, -7, 1, 1, PAL.o);
    },
  } },
  cloth: { held: {
    f: (R, t, grip) => {                                                               // the mug in one hand, the rag going round it
      R.spr(-3, -7, MUG); grip(-4, -5);
      const o = [[0, 0], [1, 0], [1, 1], [0, 1]][step(t, 3, 4)];
      R.spr(1 + o[0], -8 + o[1], RAG); grip(2 + o[0], -6 + o[1]);
    },
    side: (R, t, grip) => {
      R.spr(2, -7, MUG); grip(1, -5);
      const o = [[0, 0], [1, 0], [1, 1], [0, 1]][step(t, 3, 4)];
      R.spr(4 + o[0], -8 + o[1], RAG);
    },
  } },
  bag: { ground: (R) => { R.spr(6, -6, DOC_BAG); } },
  wrench: { held: { f: WRENCHING, side: moved(WRENCHING, 0) } },
  lantern: { held: { f: (R, t, grip) => {                                             // hanging from the hand
    const on = step(t, 5, 3);
    disc(R, 4, -2, on ? 7 : 6, 'rgba(255,210,120,.12)'); disc(R, 4, -2, 4, 'rgba(255,225,150,.16)');
    R.spr(2, -4, LANTERN); grip(4, -5);
    R(4, -2, 1, 1, on ? PAL.P : PAL.Y);                                               // the flame
  } } },
  // v148: lunch, a bowl with steam; shopping, a basket on the arm
  meal: { held: {
    f: (R, t, grip) => {                                                               // the bowl in one hand, the spoon in the other
      R.spr(-3, -6, BOWL); grip(-4, -4);
      R(2, -7, 1, 1, PAL.i); R(3, -8, 1, 1, PAL.I); grip(3, -7);
      steam(R, t, -1, -8);
    },
    side: (R, t, grip) => {
      R.spr(2, -6, BOWL); grip(1, -5);
      R(6, -7, 1, 1, PAL.i); R(7, -8, 1, 1, PAL.I);
      steam(R, t, 3, -8);
    },
  } },
  basket: { held: { f: (R, t, grip) => { R.spr(2, -5, BASKET); grip(4, -5); } } },   // hanging from the hand by its handle
};
function steam(R, t, x, y) {
  for (let i = 0; i < 3; i++) {
    const k = (t * 3 + i * 1.3) % 4;
    R(x + i + Math.round(Math.sin(t * 2 + i + k) * 0.8), y - Math.floor(k), 1, 1, `rgba(255,255,255,${(0.55 - k * 0.12).toFixed(2)})`);
  }
}
export const DOING_KINDS = Object.keys(ART);
export const HELD_DOING_KINDS = DOING_KINDS.filter((kind) => ART[kind].held);
export const WORN_DOINGS = Object.fromEntries(DOING_KINDS.filter((kind) => ART[kind].worn).map((kind) => [kind, ART[kind].worn]));

const FRONT = [4, -5], SIDE = [1, -5];
const viewOf = (dir) => (dir === 'down' ? 'front' : dir === 'up' ? 'back' : 'side');

// What a doing draws for one person in one frame, facing right (mirror for left): rects [dx, dy, w, h, colour] from
// the feet, the grips, the hands they close from and the arms that reach. behind: drawn before the person.
// 188: how many rows lower than the hand a prop is held from the side so that no frame of it crosses the face: worked out
// from the sheet's own head and hand, so new body art or a new prop needs no offset of its own. The least that clears
// its whole movement (sampled over MOVES s), so it never jumps between frames; kept per hand place.
const MOVES = 8, LOWEST = 3, clears = new Map();
function clearance(kind, f, sx, sy, view, chin) {
  const id = `${kind}|${sx}|${sy}|${chin}`;
  if (clears.has(id)) return clears.get(id);
  const [x0, x1] = PERSON.anchors.head;
  const crosses = (low) => {
    for (let t = 0; t < MOVES; t += 0.05) {
      const R = record(sx, sy + low);
      f(R, t, () => {}, { sx, sy: sy + low, view, chin });
      if (R.out.some(([x, y, w, , col]) => !String(col).startsWith('rgba') && y <= chin && x <= x1 + 1 && x + w > x0)) return true;
    }
    return false;
  };
  let low = 0;
  while (low < LOWEST && crosses(low)) low++;
  if (low === LOWEST && crosses(low)) low = 0;   // held up at the face on purpose, or too tall to clear it: as drawn
  clears.set(id, low);
  return low;
}

export function heldParts(kind, dir, look, { t = 0, moving = false, walkT = 0 } = {}) {
  const a = ART[kind]?.held;
  if (!a) return null;
  const view = viewOf(dir), m = dir === 'left' ? -1 : 1;
  const hands = handsOf(look, dir, moving, walkT).map(([x, y]) => [m < 0 ? -x - 1 : x, y]).sort((p, q) => p[0] - q[0]);
  const near = view === 'side' ? hands[0] : hands[hands.length - 1];
  const sided = view === 'side' && a.side, f = sided ? a.side : a.f, base = sided ? SIDE : FRONT;
  let sx = near[0] - base[0], sy = near[1] - base[1];
  if (view !== 'side' && a.two && hands.length > 1) sx = Math.round((hands[0][0] + hands[hands.length - 1][0]) / 2 + 0.5);
  if (a.fixed) sx = sy = 0;
  const chin = PERSON.anchors.shoulders - PERSON.h - 1 + (PERSON.bodies[lookOf(look || {}).body]?.dy || 0);   // 183f: the face's lowest row, this body
  if (view === 'side' && !a.fixed) sy += clearance(kind, f, sx, sy, view, chin);
  const R = record(sx, sy), grips = [];
  f(R, t, (x, y) => grips.push([x + sx, y + sy]), { sx, sy, view, chin });   // 183f: what stands on the ground can keep its foot there
  const arms = [];
  if (view !== 'back') {
    const skin = look?.skin || '#e8b88f', sleeve = sleeveOf(look);
    for (const g of grips) {
      const h = hands.reduce((best, p) => (reach(p, g) < reach(best, g) ? p : best), hands[0]);
      if (reach(h, g) > 1) {   // a sleeve from the sprite's hand to the grip
        const n = reach(h, g);
        for (let i = 0; i < n; i++) arms.push([Math.round(h[0] + (g[0] - h[0]) * i / n), Math.round(h[1] + (g[1] - h[1]) * i / n), 1, 1, sleeve]);
      }
      arms.push([g[0], g[1], 1, 1, skin]);
    }
  }
  return { behind: view === 'back', rects: R.out, grips, hands, arms };
}
export const reach = (p, q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]));

function paint(c, px, py, m, rects) {
  for (const [dx, dy, w, h, col] of rects) r(c, m < 0 ? px - dx - w : px + dx, py + dy, w, h, col);
}

// look: the neighbour's colours (their skin closes over the grip, their sleeve reaches). layer: 'front', after the
// person (the ground props, and held ones unless they face away), or 'behind', before the person (held, facing away).
export function drawDoing(c, px, py, dir, kind, t = performance.now() / 1000, look = null, { layer = 'front', moving = false, walkT = 0 } = {}) {
  const a = ART[kind];
  if (!a || a.worn) return;
  const x = Math.round(px), y = Math.round(py), m = dir === 'left' ? -1 : 1;
  if (a.ground && layer === 'front') { const R = record(); a.ground(R, t); paint(c, x, y, m, R.out); }
  const held = heldParts(kind, dir, look, { t, moving, walkT });
  if (held && held.behind === (layer === 'behind')) { paint(c, x, y, m, held.rects); paint(c, x, y, m, held.arms); }
}
