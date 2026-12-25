// v97: everything in a floor plan (data/interiors.js, data/venues.js). 273: painted, not drawn in code: a piece is one or
// more pictures from art/rooms/ laid over each other (layersOf), in the room's colours (render/furnishings.js). Only what
// moves with the hour, the weather and the year is drawn here: the view through a window, the rain on it, a festival's
// garland (render/outlook.js) and the picture house's film.
//   pic:   a picture of its own, <kind>.<pic>: paintings, maps, trophies, boards, signs, things that are one of a kind
//   top:   the things on or in it (thing.<name>), a row or a list of rows, on every kind SURFACE has a place for
//   quilt: what lies on a bed (quilt.<name>); hang: what dries on a rail (hang.<name>); books: whose are in a bookcase (books.<name>)
//   cloth: the colour of a table's runner; dir: which way a seat faces; oar, hay: on the sawhorses, in the trough
// How to add one: docs/WORLD_BUILDING.md. tools/decor_sheet.mjs shows every piece beside its note.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { r, blink } from './pixel.js';
import { drawFurniture } from './sprites.js';
import { drawArt, framesOf, glassOf, has } from './furnishings.js';
import { iconCanvas } from './itemIcons.js';
import { drawView, drawGarland, rainOnGlass, sillOf } from './outlook.js';
import { ITEM_KIND } from '../data/bag.js';
import { PIECES, topRows } from '../data/interiors.js';
import { TILE } from '../data/tiles.js';

// ---- Where each kind of piece holds things: [px below its top edge, inset left, inset right], for a piece H px deep ----
const at = (y, left = 0, right = 0) => () => [y, left, right], table = (H) => [H > T ? 12 : 11, 0, 0];
export const SURFACE = {
  nightstand: at(5), counter: at(3), table, desk: table, lowtable: at(10), hearth: at(-3), crate: at(6), wallshelf: at(10), workbench: at(5, 0, 8),
  case: at(9), pedestal: at(5), basket: at(9, 3, 3), stove: at(2, 0, 5), range: at(3, 0, 6), papers: at(13), schooldesk: at(5, 1, 5), armchair: at(9), bed: (H) => [H - 7, 2, 2],
};
export const SHELVED = new Set(['bookcase', 'pantry']), SHELVES = 3;   // these hold a row on each shelf, their back 12 px up the wall
const season = () => (G.outlook?.season || 'Summer').toLowerCase();
const giftOn = (p) => (p.by ? G.S?.npcs?.[p.by]?.shown : null);   // 232: the latest gift its owner loved (systems/keepsakes.js)

// Which picture of its kind a piece is. `.bare`: painted without what a floor plan can put in its place.
function pictureOf(p) {
  if (p.pic) return `${p.k}.${p.pic}`;
  if (p.dir && p.dir !== 'down') return `${p.k}.${p.dir}`;
  if (p.oar || p.hay) return `${p.k}.${p.oar ? 'oar' : 'hay'}`;
  return (p.top || p.hang || giftOn(p)) && has(`${p.k}.bare`) ? `${p.k}.bare` : p.k;
}

// The pictures a piece is made of, the lowest first: { art, x, y (px, its block's corner), w, h (tiles), colours }. A
// piece of the farmhouse furniture (PIECES furn) starts with { furn, x, y, colours }, one for each tile of its width.
export function layersOf(p) {
  const { furn } = PIECES[p.k], X = p.x * T, Y = p.y * T, W = p.w * T, H = p.h * T, out = [];
  const add = (art, colours = [], o = {}) => out.push({ art, x: X, y: Y, w: p.w, h: p.h, colours, ...o });
  const row = (list, x, w, y) => list.forEach((k, i) => add(`thing.${k}${k === 'vase' ? `.${season()}` : ''}`, [], { x: x + Math.round(((i + 0.5) * w) / list.length) - T / 2, y: Math.round(y) - T, w: 1, h: 1 }));
  if (p.k === 'flowers' && !p.pic && has(`flowers.${season()}`)) add(`flowers.${season()}`, p.c);   // 231; summer's are the furniture sheet's own
  else if (furn && !p.pic) for (let i = 0; i < p.w; i++) out.push({ furn, x: X + i * T, y: Y + H - T, colours: p.c || PIECES[p.k].c });
  else if (!(p.k === 'papers' && p.top)) add(pictureOf(p), p.c);   // 229: with a top these sheets are something: a list, a rota, an open book
  if (p.cloth) add('cloth', [p.cloth], { x: X + W / 2 - T / 2, w: 1 });
  if (p.hang) add(`hang.${p.hang}`);
  if (p.books) add(`books.${p.books}`);
  if (p.quilt) add(`quilt.${p.quilt}`, [p.c?.[0]]);
  const rows = topRows(p);
  if (rows.length && SHELVED.has(p.k)) { const step = (H + 9) / SHELVES; for (let i = 0; i < SHELVES; i++) row(rows[i] || rows[0], X + 2, W - 4, Y - 13 + (i + 1) * step); }
  else if (rows.length && SURFACE[p.k]) { const [y, left, right] = SURFACE[p.k](H); rows.forEach((list, j) => row(list, X + left, W - left - right, Y + y + j * 11)); }
  return out;
}

// How long each frame of a movement is shown, in ms.
const PACE = { hearth: 180, forge: 160, stove: 220, range: 220, lantern: 240, contraption: 250, wallclock: 500, extractor: 600, stage: 900 }, PLAIN_PACE = 300;
function paint(c, l) {
  if (l.furn) return drawFurniture(c, l.x, l.y, { shape: l.furn, colors: l.colours });
  if (!has(l.art)) return;   // tests/decor.test.mjs finds these
  drawArt(c, l.art, l.x, l.y, { ...l, frame: framesOf(l.art) > 1 ? Math.floor(performance.now() / (PACE[l.art.split('.')[0]] || PLAIN_PACE)) : 0 });
}

const BEHIND = { window: behindWindow, cinema: film }, BEFORE = { window: dressWindow, hearth: dressHearth, keepsake: showGift };
export function drawPiece(c, p) {
  BEHIND[p.k]?.(c, p);
  for (const l of layersOf(p)) paint(c, l);
  BEFORE[p.k]?.(c, p);
}

// Rugs lie under everything, walked over: [x, y, w, h, [border, field], pattern] is rug.<pattern>.
export const rugArt = (pat) => `rug.${pat || 'plain'}`;
export const drawRug = (c, [x, y, w, h, colours, pat]) => paint(c, { art: rugArt(pat), x: x * T, y: y * T, w, h, colours });

// The farmhouse's own fixtures: the tiles of its map that are furniture. One wider than a tile is drawn from its first.
const FIXTURES = {
  [TILE.bed]: 'bed', [TILE.diningTable]: 'house.table', [TILE.fridge]: 'house.fridge', [TILE.stove]: 'house.stove', [TILE.crib]: 'house.crib',
  [TILE.casks]: 'house.casks', [TILE.catalogue]: 'house.catalogue', [TILE.phone]: 'house.phone', [TILE.atticLadder]: 'house.ladder',
};
const WHOLE = new Set([TILE.bed, TILE.diningTable]);
export function fixtureAt(grid, x, y) {
  const t = grid[y]?.[x], art = FIXTURES[t];
  if (!art) return null;
  if (t === TILE.atticLadder && grid[y + 1]?.[x] === TILE.outside) return { art: 'house.hatch', w: 1, h: 1 };   // v172: seen from the attic, a hatch in its floor's edge
  if (!WHOLE.has(t)) return { art, w: 1, h: 1 };
  if (grid[y - 1]?.[x] === t || grid[y][x - 1] === t) return null;
  let w = 1, h = 1; while (grid[y][x + w] === t) w++; while (grid[y + h]?.[x] === t) h++;
  return { art, w, h };
}
export function drawFixture(c, x, y, grid) { const f = fixtureAt(grid, x, y); if (f) paint(c, { ...f, x: x * T, y: y * T }); }

// ---- A window: the season and the hour outside (231), and in a room that is not yours something on the sill ----
function daylight() {
  const t = G.S?.time ?? 720, night = t < 360 || t >= 1170, dusk = !night && t >= 1080;
  return { wet: G.indoorRain, light: night ? 'night' : dusk ? 'dusk' : G.indoorRain ? 'wet' : 'day', night };
}
const SKY = { day: '#a3cfe6', dusk: '#e89a6a', wet: '#7f93a3', night: '#1e2a44' }, WET_DUSK = '#8a7a7e';
function behindWindow(c, p) {
  const [gx, gy, w, h] = glassOf('window', p.w, p.h), x = p.x * T + gx, y = p.y * T + gy, { wet, light, night } = daylight();
  r(c, x, y, w, h, wet && light === 'dusk' ? WET_DUSK : SKY[light]);
  if (!night && !wet) r(c, x + 1, y + 1, 3, 2, 'rgba(255,255,255,.55)');
  drawView(c, x, y, w, h, G.outlook || {}, light);
  if (night && !wet && blink(900, 4)) r(c, x + w - 4, y + 2, 1, 1, '#fffbe8');   // a star
  if (wet) rainOnGlass(c, x, y, w, h, night);   // v100
}
function dressWindow(c, p) {
  const out = G.outlook || {}, X = p.x * T, Y = p.y * T;
  if (out.own) return;   // your own house you dress yourself
  const sill = p.h > 1 && sillOf(p, out);
  if (sill) paint(c, { art: sill, x: X + (p.w * T) / 2 - T / 2, y: Y + p.h * T - 4 - T });
  if (out.festival) drawGarland(c, X, Y + 1, p.w * T, out.festival);
}
function dressHearth(c, p) { if (G.outlook?.festival) drawGarland(c, p.x * T - 1, p.y * T - 1, p.w * T + 2, G.outlook.festival); }
function showGift(c, p) { const gift = giftOn(p); if (gift) c.drawImage(iconCanvas(gift, ITEM_KIND[gift]), p.x * T, p.y * T - 1); }

// ---- The picture house: each film is a scene and, as its second frame, what crosses it, from so far to so far in px ----
export const FILMS = [['ship', 14, 58], ['house', 10, 60], ['train', -46, 132]], REEL = 6000;
function film(c, p) {
  const [gx, gy, w, h] = glassOf('cinema', p.w, p.h), X = p.x * T, Y = p.y * T, t = performance.now(), [name, from, to] = FILMS[Math.floor(t / REEL) % FILMS.length];
  const shot = { art: `film.${name}`, y: Y, w: p.w, h: p.h };
  c.save(); c.beginPath(); c.rect(X + gx, Y + gy, w, h); c.clip();
  drawArt(c, shot.art, X, Y, { ...shot, frame: 0 });
  drawArt(c, shot.art, X + from + Math.floor(((t % REEL) / REEL) * (to - from)), Y, { ...shot, frame: 1 });
  if (blink(140, 9)) r(c, X + gx + ((Math.floor(t / 140) * 37) % w), Y + gy, 1, h, '#93979a');   // a scratch on the film
  c.restore();
}
