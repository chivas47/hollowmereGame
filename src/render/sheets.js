// v77: pixel art from PNG sprite sheets in assets/sprites/. A sheet is a grid of frames; a layered sheet has one
// row band per layer drawn in grey, tinted at runtime to a palette (white = the colour, grey = its shades).
// Until a sheet has loaded (or in node, for tools/balance.mjs) ready() is false and callers draw their code art, if they
// have any (people, creatures and buildings do not: what they stand in is drawn again when their sheet arrives).
import { PERSON } from '../data/person.js';
import { BIRDS_SHEET, PLACED_SHEET, DECOR_SHEETS, BEAMS_SHEET, DEBRIS_SHEET, COVER_SHEET, MOUNDS_SHEET, WAYSIDE_SHEET, LIGHTS_SHEET, FURN_SHEET, ITEMS_SHEET, MONSTERS } from '../data/sprites.js';
import { WALLPAPERS, FLOORS } from '../data/furniture.js';
import { PATTERNS } from '../data/people.js';
import { ramp, toneOf, gradient } from './ramp.js';
import { MONSTER_FULL, MONSTER_PAINTED, MONSTER_SHEET } from '../data/monsterSheet.js';
import { GUARDIAN_SHEET, STATUE_SHEET } from '../data/guardianSheet.js';
import { BUILDING_REVS } from '../data/buildings.js';
import { unpack, uncut, unpackAhead, compose, plain } from './bands.js';

// 181b: sheets tinted by ramps (render/ramp.js: hue-shifted shades, near-black outlines) instead of multiplied.
const RAMPED = new Set(['person3', 'lights']);   // 182a: full-colour bands, recoloured by gradient map
const FULL = new Set(PERSON.full ? [PERSON.sheet] : []);   // 183b: full-colour art, recoloured by gradient map
const MONSTER_BODIES = new Set(MONSTER_FULL.flatMap((s) => [`${s}.body`, `${s}.glow`]));   // 186a: full-colour monster shapes' bodies, the same way; 186b: and glows
const MONSTER_PAINT = new Set(MONSTER_PAINTED.map((s) => `${s}.paint`));   // 360: painted ones keep their colours; a colour given washes over them (a blow, a wind-up)
const SOFT = /\|(skin|shirt|sleeve|acc|pants|hat|band)$/;   // 251: cloth as skin: a cream cardigan shaded orange, a pale blue coat royal blue
function rampBand(t, colour, w, h, full, soft) {   // 185b: soft for skin (render/ramp.js)
  const d = t.getImageData(0, 0, w, h), px = d.data;
  if (full) { const G = gradient(colour, soft); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const g = px[i] * 3; px[i] = G[g]; px[i + 1] = G[g + 1]; px[i + 2] = G[g + 2]; } }
  else { const R = ramp(colour, soft); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const c = R[toneOf(px[i])]; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; } }
  t.putImageData(d, 0, 0);
}

const sheets = {};
// Sheets whose layout changes with their generator: the URL carries the PNG's revision, so a browser never pairs a
// cached old PNG with the new layout, and a PNG of the wrong size counts as not loaded (code art) rather than
// drawing blank or wrong frames. [revision, width, height]
const CHECK = {
  [BIRDS_SHEET.sheet]: [BIRDS_SHEET.rev, BIRDS_SHEET.size * BIRDS_SHEET.columns, BIRDS_SHEET.size * BIRDS_SHEET.rows.length],
  monsters: MONSTER_SHEET,   // 242
  guardians: GUARDIAN_SHEET,   // 266
  statues: STATUE_SHEET,   // 297
  [ITEMS_SHEET.sheet]: [ITEMS_SHEET.rev, ITEMS_SHEET.size * ITEMS_SHEET.per, ITEMS_SHEET.size * Math.ceil(ITEMS_SHEET.order.length / ITEMS_SHEET.per)],   // 430
  [PLACED_SHEET.sheet]: [PLACED_SHEET.rev, PLACED_SHEET.w * PLACED_SHEET.order.length, PLACED_SHEET.h],   // 297: the statues left it
  ...BUILDING_REVS,   // 271
  [DECOR_SHEETS.walls]: [DECOR_SHEETS.rev, DECOR_SHEETS.size * WALLPAPERS.length, DECOR_SHEETS.wallH],   // 332
  [DECOR_SHEETS.floors]: [DECOR_SHEETS.rev, DECOR_SHEETS.size * FLOORS.length, DECOR_SHEETS.size],
  [BEAMS_SHEET.sheet]: [BEAMS_SHEET.rev, BEAMS_SHEET.w, BEAMS_SHEET.h],
  [DEBRIS_SHEET.sheet]: [DEBRIS_SHEET.rev, DEBRIS_SHEET.size * DEBRIS_SHEET.order.length, DEBRIS_SHEET.size * DEBRIS_SHEET.rows],   // 334
  [COVER_SHEET.sheet]: [COVER_SHEET.rev, COVER_SHEET.size * COVER_SHEET.looks, COVER_SHEET.size * COVER_SHEET.rows.length],   // 418
  [MOUNDS_SHEET.sheet]: [MOUNDS_SHEET.rev, MOUNDS_SHEET.w, MOUNDS_SHEET.h],   // 419
  [FURN_SHEET.sheet]: [FURN_SHEET.rev, FURN_SHEET.w * FURN_SHEET.order.length, FURN_SHEET.h * FURN_SHEET.layers.length],   // 424
  [LIGHTS_SHEET.sheet]: [LIGHTS_SHEET.rev, LIGHTS_SHEET.w, LIGHTS_SHEET.height],   // 424
  [WAYSIDE_SHEET.sheet]: [WAYSIDE_SHEET.rev, WAYSIDE_SHEET.w * WAYSIDE_SHEET.order.length, WAYSIDE_SHEET.h * 2],
};
// Tinted copies, least recently used first. 307: held to a budget of pixels (4 bytes each: about 56 MB), and the one let
// go is the one unused longest: letting go of the oldest made had a busy map tint its people again every frame.
const TINT_BUDGET = 14e6;
const tints = new Map();
let tintPx = 0;
function tintAt(key) {
  const cv = tints.get(key);
  if (cv) { tints.delete(key); tints.set(key, cv); }
  return cv;
}
function keepTint(key, cv) {
  tints.set(key, cv); tintPx += cv.width * cv.height;
  while (tintPx > TINT_BUDGET && tints.size > 1) { const [k, o] = tints.entries().next().value; tints.delete(k); tintPx -= o.width * o.height; }
  return cv;
}
// The canvas a band is tinted on, one for all: read back often, so the browser keeps it where reading costs nothing.
let band0 = null;
function bandCanvas(w, h) {
  if (!band0) band0 = document.createElement('canvas');
  if (band0.width !== w || band0.height !== h) Object.assign(band0, { width: w, height: h });
  return band0.getContext('2d', { willReadFrequently: true });
}
const hasImage = typeof Image !== 'undefined';

// 183f: a sheet saved in pages (PERSON.pages): every page loads, and the sheet is ready when all have. 370: each band on
// them is cut to what it draws (PERSON.cuts: [page, x, y, w, h, left, top]); bandPixels() puts it back in its frames. s.img
// has the size of the bands put back, not a picture; s.pages the page images, let go of once every band is read.
const PAGED = PERSON.pages ? { [PERSON.sheet]: { pages: PERSON.pages, cuts: PERSON.cuts, w: PERSON.w * PERSON.columns, h: PERSON.h, columns: PERSON.columns, frame: PERSON.w } } : {};
function pagedSheet(name, s) {
  const P = PAGED[name];
  const on = P.pages.map(() => []);   // each page's bands
  P.cuts.forEach(([page], n) => on[page].push(n));
  let left = P.pages.length;
  s.pages = P.pages.map((file, i) => {
    const img = new Image(), rows = Math.max(...on[i].map((n) => P.cuts[n][2] + P.cuts[n][4]));
    img.onload = () => {
      if (img.width !== P.w || img.height !== rows) return console.warn(`Sprite sheet ${file} is ${img.width} x ${img.height}, not ${P.w} x ${rows}; using code art.`);
      if (--left > 0) return;
      s.ok = true; listeners.forEach((fn) => fn(name));
      unpackAhead(s.pages, on, (from, n) => bandPixels(name, n, from)).then(() => { s.pages = null; });   // 307
    };
    img.onerror = () => console.warn(`Sprite sheet ${file} failed to load; using code art.`);
    img.src = `assets/sprites/${file}.png?v=${PERSON.rev}`;
    return img;
  });
  s.img = { width: P.w, height: P.h * P.cuts.length };
  return s;
}
// 307: a paged sheet's band as the pixels it has (render/bands.js), read the first time it is wanted. from: its page, decoded.
function bandPixels(name, index, from = null) {
  const s = sheet(name), known = (s.bands ||= []);
  if (known[index]) return known[index];
  const P = PAGED[name], [page, x, y, w, h, left, top] = P.cuts[index], across = w * P.columns, t = bandCanvas(P.w, P.h);
  t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, across, h);
  t.drawImage(from || s.pages[page], x, y, across, h, 0, 0, across, h);
  return (known[index] = uncut(unpack(t.getImageData(0, 0, across, h).data), P.columns, P.frame, [w, left, top]));
}
// A band alone, uncoloured, as a picture to draw from: [image, its top row there].
function band(name, index, size) {
  const s = sheet(name);
  if (!PAGED[name]) return [s.img, index * size];
  const cv = document.createElement('canvas'), whole = new ImageData(PAGED[name].w, size);
  cv.width = whole.width; cv.height = size;
  compose(whole.data, cv.width, [[index, null, null]], (n) => bandPixels(name, n));
  cv.getContext('2d').putImageData(whole, 0, 0);
  return [cv, 0];
}
const places = new Map();   // a sheet's layer names -> where each is in the list
const placeOf = (names, layer) => { let m = places.get(names); if (!m) places.set(names, (m = new Map(names.map((n, i) => [n, i])))); return m.get(layer); };

// 364: a sheet is used as a decoded bitmap. An <img> is decoded by the first frame that draws from it, a hitch in play, and
// looked up among the browser's decoded pictures at every draw after that, a hundred times a frame. The image itself where
// a browser cannot. (The paged sheet is only ever read band by band: it stays as it is.)
const decoded = async (img) => { try { return await createImageBitmap(img); } catch (e) { return img; } };
const RETRY = [1000, 4000, 15000];   // ms before a sheet that failed to load is asked for again
export function sheet(name) {
  if (sheets[name]) return sheets[name];
  const s = sheets[name] = { img: null, ok: false };
  if (!hasImage) return s;
  if (PAGED[name]) return pagedSheet(name, s);
  const img = new Image();
  const [rev, w, h] = CHECK[name] || [];
  img.onload = () => {
    if (w && (img.width !== w || img.height !== h)) return console.warn(`Sprite sheet ${name} is ${img.width} x ${img.height}, not ${w} x ${h}; using code art.`);
    decoded(img).then((bitmap) => { s.img = bitmap; s.ok = true; listeners.forEach((fn) => fn(name)); });
  };
  const src = `assets/sprites/${name}.png${rev ? `?v=${rev}` : ''}`, waits = [...RETRY];
  img.onerror = () => {   // 271: a dropped connection is not the end of it: buildings have no other art
    if (!waits.length) return console.warn(`Sprite sheet ${name} failed to load.`);
    setTimeout(() => { img.src = src; }, waits.shift());
  };
  img.src = src;
  s.img = img;
  return s;
}
// v297: while a picture is drawn under missingWhile(), the sheets it asked for that had not loaded yet are noted, so
// its cache can be dropped when one of those arrives (and only then).
let missing = null;
export const ready = (name) => { const ok = sheet(name).ok; if (!ok && missing) missing.add(name); return ok; };
export function missingWhile(fn) {
  const outer = missing, mine = (missing = new Set());
  try { return { value: fn(), missing: mine }; } finally { if (outer) mine.forEach((n) => outer.add(n)); missing = outer; }
}

const listeners = [];
// Runs fn(name) whenever a sheet finishes loading (for still pictures drawn once, like the creation preview).
export const onSheet = (fn) => listeners.push(fn);
// v297: start every sheet loading at boot, before the farmer walks anywhere. 307: the late ones once the rest have arrived
// (or at once when something asks for one).
let loaded = false;
const waiting = [];
export function whenLoaded(fn) { if (loaded) fn(); else waiting.push(fn); }   // 312: once every sheet but the late ones is here
export function preloadSheets(names, late = []) {
  if (!hasImage) return;
  const first = names.filter((n) => !late.includes(n));
  onSheet(() => { if (!loaded && first.every((n) => sheets[n]?.ok)) { loaded = true; late.forEach(sheet); waiting.splice(0).forEach((fn) => fn()); } });
  first.forEach(sheet);
}

// v181: a copy of a whole sheet with its green pixels shifted toward wash.to, each keeping its brightness, wash.mix
// of the way (data/sprites.js SEASON_WASH). Browns, greys and outlines that are not green stay as drawn. Cached.
export function recoloured(name, wash) {
  const key = `${name}|wash|${wash.to}|${wash.mix}`;
  let cv = tintAt(key);
  if (cv) return cv;
  const img = sheet(name).img;
  cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data, n = parseInt(wash.to.slice(1), 16);
  const to = [n >> 16, (n >> 8) & 255, n & 255], lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], tl = lum(to);
  for (let i = 0; i < px.length; i += 4) {
    const c = [px[i], px[i + 1], px[i + 2]];
    if (!px[i + 3] || c[1] <= c[0] || c[1] < c[2]) continue;   // only green
    const k = lum(c) / tl;
    for (let j = 0; j < 3; j++) px[i + j] = Math.round(c[j] + (Math.min(255, to[j] * k) - c[j]) * wash.mix);
  }
  g.putImageData(d, 0, 0);
  return keepTint(key, cv);
}

// A canvas with every frame of a layered sheet tinted and stacked. layers: [[name, colour or null], ...] in draw
// order; a null colour draws the band untinted (ink: eyes, shadow). Cached by sheet name and palette.
// 307: a list that never changes (frozen: data/people.js personParts) has its key worked out once.
const keys = new WeakMap();
function tintKey(name, layers) {
  let k = keys.get(layers);
  if (!k) { k = `${name}|${layers.map((l) => l.join(':')).join('|')}`; if (Object.isFrozen(layers)) keys.set(layers, k); }
  return k;
}
export function tinted(name, layerNames, layers, size) {
  const key = tintKey(name, layers);
  let cv = tintAt(key);
  if (cv) return cv;
  const img = sheet(name).img;
  cv = document.createElement('canvas'); cv.width = img.width; cv.height = size;
  if (PAGED[name] && FULL.has(name) && plain(layers)) {   // 307: put together from pixel lists
    const whole = new ImageData(cv.width, size);
    compose(whole.data, cv.width, layers, (l) => bandPixels(name, placeOf(layerNames, l)), (l) => SOFT.test(l));
    cv.getContext('2d').putImageData(whole, 0, 0);
    return keepTint(key, cv);
  }
  const g = cv.getContext('2d'), t = bandCanvas(img.width, size), tmp = t.canvas;
  for (const [layer, colour, pattern] of layers) {
    const [src, sy] = band(name, layerNames.indexOf(layer), size);   // 183f: from its page
    t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, tmp.width, size);
    t.drawImage(src, 0, sy, img.width, size, 0, 0, img.width, size);
    if (colour && name === 'monsters' && MONSTER_BODIES.has(layer) && /^#[0-9a-f]{6}$/i.test(colour)) rampBand(t, colour, tmp.width, size, true, true);   // 186a; 186e: soft, as skin (185b): a pale bone or ghost does not shade red
    else if (colour && name === 'monsters' && MONSTER_PAINT.has(layer)) {
      t.globalCompositeOperation = 'source-atop'; t.globalAlpha = MONSTERS.wash; t.fillStyle = colour; t.fillRect(0, 0, tmp.width, size); t.globalAlpha = 1;
    } else if (colour && RAMPED.has(name) && /^#[0-9a-f]{6}$/i.test(colour)) rampBand(t, colour, tmp.width, size, FULL.has(name), !FULL.has(name) || SOFT.test(layer));   // 424: lights, soft: a cream stove does not shade orange
    else if (colour) {
      t.globalCompositeOperation = 'multiply'; t.fillStyle = colour; t.fillRect(0, 0, tmp.width, size);
      t.globalCompositeOperation = 'destination-in'; t.drawImage(src, 0, sy, img.width, size, 0, 0, img.width, size);
    }
    if (pattern && PATTERNS[pattern]) { t.globalCompositeOperation = 'source-atop'; t.drawImage(patternMask(pattern, img.width, size, colour), 0, 0); }   // 180e2
    g.drawImage(tmp, 0, 0);
  }
  return keepTint(key, cv);
}

// 180e2: a pattern's marks over a whole band: a shade darker on a light cloth, lighter on a dark one.
const masks = new Map();
function patternMask(kind, w, h, colour) {
  const n = parseInt((colour || '#888888').slice(1), 16), lum = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  const ink = lum < 0.35 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.28)', key = `${kind}|${w}|${h}|${ink}`;
  if (masks.has(key)) return masks.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = ink;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (PATTERNS[kind].at(x % 16, y)) g.fillRect(x, y, 1, 1);
  masks.set(key, cv);
  return cv;
}

// Draws frame f of row (default 0) of a sheet (a tinted canvas or an image) of square frames at x, y.
export const frame = (c, src, f, size, x, y, row = 0) => c.drawImage(src, f * size, row * size, size, size, x, y, size, size);
