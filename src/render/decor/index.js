// 229: what makes one piece of decor differ from the next. A piece in a floor plan (data/interiors.js, data/venues.js) has a
// kind, which says how it is built (render/interiors.js), and can add:
//   pic:   a picture of its own, for paintings, maps, trophies, boards, signs, and things that are one of a kind
//   top:   the things on or in it, by name (things.js), a row or a list of rows; they work on every kind SURFACE has a place for
//   quilt: what lies on a bed (quilts.js)
//   hang:  what dries on a rail of herbs (hangs.js)
//   books: whose books are in a bookcase (books.js)
// A piece with a note uses one of them, or says `plain: true`: its kind's own drawing already shows the note.
// tests/decor.test.mjs checks that; tools/decor_sheet.mjs shows every piece beside its note. How to add one: docs/WORLD_BUILDING.md.
import { topRows } from '../../data/interiors.js';
import { Brush } from '../brush.js';
import { IRON, RED, lay, text, tone, wide } from './parts.js';
import { PAINTINGS } from './paintings.js';
import { CHARTS } from './charts.js';
import { TROPHIES } from './trophies.js';
import { BOARDS, SIGNS } from './boards.js';
import { HANGING } from './hung.js';
import { FLOOR, UP } from './stands.js';
import { THINGS } from './things.js';
import { QUILTS } from './quilts.js';
import { HANGS } from './hangs.js';
import { BOOKS } from './books.js';

export { THINGS, QUILTS, HANGS, BOOKS, UP };

// ---- Things on a surface: where each kind of piece holds them: [px below its top edge, inset left, inset right] ----
const table = (W, H) => [(H > 16 ? 3 : 4) + Math.min(H - (H > 16 ? 8 : 9), 9), 0, 0];
const at = (y, left = 0, right = 0) => () => [y, left, right];
export const SURFACE = {
  nightstand: at(5), counter: at(3), table, desk: table, lowtable: at(10), hearth: at(-3), crate: at(6), wallshelf: at(10), workbench: at(5, 0, 8),
  case: at(9), pedestal: at(5), basket: at(9, 3, 3), stove: at(2, 0, 5), range: at(3, 0, 6), papers: at(13), schooldesk: at(5, 1, 5), armchair: at(9), bed: (W, H) => [H - 7, 2, 2],
};
export function drawTops(c, p, X, Y, W, H) {
  const [y, left, right] = SURFACE[p.k](W, H), w = W - left - right;
  topRows(p).forEach((row, j) => row.forEach((k, i) => THINGS[k](c, X + left + Math.round(((i + 0.5) * w) / row.length), Y + y + j * 11)));
}

// ---- Pictures: which kind of piece each hangs on ----
const kinds = { painting: PAINTINGS, chart: CHARTS, plaque: TROPHIES, board: BOARDS, sign: SIGNS, hung: HANGING, floor: FLOOR };
export const PICS = Object.fromEntries(Object.entries(kinds).flatMap(([kind, set]) => Object.keys(set).map((pic) => [pic, kind])));

// The picture named pic at w x h px (its piece's block; one on the floor stands UP px taller), frame the piece's second colour.
export function picture(pic, w, h, frame = '#c9a35a') {
  const kind = PICS[pic], b = new Brush(w, h + (kind === 'floor' ? UP : 0));
  if (kind === 'floor') { FLOOR[pic](b, w, h + UP, frame); return b; }
  if (kind === 'plaque' || kind === 'hung') { kinds[kind][pic](b, w, h); return b; }
  if (kind === 'sign') {
    const { words, wood: c } = SIGNS[pic], x = Math.floor((w - wide(words)) / 2);
    b.r(4, 0, 1, 3, IRON[2]).r(w - 5, 0, 1, 3, IRON[2]).r(1, 2, w - 2, 12, c[0]).r(2, 3, w - 4, 10, c[1]).r(1, 2, w - 2, 1, c[2]).r(1, 14, w - 2, 1, '#1f1812');
    text(b, x, 6, words, c[0]); text(b, x, 5, words, c[3]);
    return b;
  }
  const inside = new Brush(w - 4, h - 4); if (kind === 'board') inside.r(0, 0, w - 4, h - 4, '#2f4a3a').r(w - 14, h - 9, 7, 2, '#375444');
  kinds[kind][pic](inside, w - 4, h - 4);
  const rim = kind === 'board' ? '#a5753f' : kind === 'chart' ? '#cdbb90' : frame;
  b.r(1, h - 1, w - 2, 1, '#1f1812').r(1, 1, w - 2, h - 2, tone(rim, 0.62)).r(1, 1, w - 2, 1, tone(rim, 1.25)).r(1, 1, 1, h - 3, rim);
  lay(b, inside, 2, 2);
  if (kind === 'chart') for (const [x, y] of [[2, 1], [w - 3, 1]]) b.r(x, y, 1, 2, RED);
  if (kind === 'board') b.r(3, h - 2, 4, 1, '#ffffff');
  return b;
}

// A picture is drawn once at each size and colour, then kept.
const kept = new Map();
export function drawPicture(c, p, W, H, frame) {
  const key = `${p.pic}:${W}x${H}:${frame}`;
  if (!kept.has(key)) { const b = picture(p.pic, W, H, frame), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); kept.set(key, cv); }
  c.drawImage(kept.get(key), p.x * 16, p.y * 16 - (PICS[p.pic] === 'floor' ? UP : 0));
}
