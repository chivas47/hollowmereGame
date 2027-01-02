// v405 (roadmap 125a): the picture kit (docs/sketches/125-menus-by-picture.md): every menu builds its rows, cells,
// chips and bars here, so a thing reads by its picture first and its words second. Pieces return HTML strings; the
// icons are data URLs drawn once and cached by the render/ modules they come from.
import { G, me, lookOwner } from '../core/game.js';
import { esc } from './dom.js';
import { fmtGold } from '../core/format.js';
import { ITEMS } from '../data/items.js';
import { CLOTHES } from '../data/clothing.js';
import { ITEM_KIND } from '../data/bag.js';
import { SNACKS } from '../data/theatre.js';
import { TOOLS_SHEET, CHILDREN_SHEET, toolTier } from '../data/sprites.js';
import { iconURL } from '../render/itemIcons.js';
import { drawIcon } from '../render/icons.js';
import { ready } from '../render/sheets.js';
import { drawPerson, drawChild } from '../render/sprites.js';
import { buildingKey, buildingPicture } from '../render/buildings.js';
import { SITES } from '../systems/sites.js';
import { drawBeast, drawPet } from '../render/beasts.js';
import { ANIMALS, PETS } from '../data/beasts.js';
import { PET_LOOKS, PET_HATS } from '../data/pets.js';
import { PERSON } from '../data/person.js';
import { PORTRAIT } from '../render/anchors.js';   // 183f
import { NPCS } from '../data/npcs.js';
import { lookOf as npcLook } from '../systems/npcs.js';
import { glyphURL } from '../render/glyphs.js';
import { outfitPal } from '../systems/clothing.js';
import { baseOf, piece, tierOf } from '../systems/gear.js';
import { gearPictureURL } from '../render/gearArt.js';

// ---- Icons (data URLs) ----
export const itemIcon = (k) => iconURL(k, ITEM_KIND[k]);
export const seedIcon = (crop) => iconURL(`seed:${crop}`, 'seed');
export const kitIcon = (k) => iconURL(`kit:${k}`, 'kit');
// 430: a building of yours by its site (systems/sites.js), or the farmhouse, as it stands outside.
const yards = {};
export function siteIcon(k) {
  const s = SITES[k], key = s ? buildingKey({ art: s.art, site: k, w: s.def.footprint.w, h: s.def.footprint.h }) : k;
  return yards[key] ??= buildingPicture(key)?.toDataURL() ?? null;
}
// 197: a snack from the picture house's counter: eaten there, never a bag item, so its kind says plate or bottle.
export const snackIcon = (k) => iconURL(k, SNACKS[k].kind === 'drink' ? 'drink' : 'food');
export const fishIcon = (k, known = true) => iconURL(k, ITEM_KIND[k], { dark: !known });   // not caught: its silhouette (Nuno)
// 125d: any item as its dark silhouette until found (museum pieces), the same way.
export const itemSilhouette = (k) => iconURL(k, ITEM_KIND[k], { dark: true });
// A drawn canvas filled dark where it has pixels: what is not met yet keeps its shape (Nuno: silhouettes).
export function darken(cv) { const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(28,20,14,.82)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; return cv; }
// A piece of gear you own (its uid), a weapon at its tier: null when you have no such piece.
export const pieceIconURL = (uid) => (baseOf(uid) ? gearPictureURL(piece(uid).base, tierOf(uid)) : null);
const tools = {};
// A tool from the tool sheet at the tier you own (kept once the sheet has loaded).
export function toolIcon(kind, tier = toolTier(me(), kind)) {
  const key = `${kind}:${tier}`;
  if (tools[key]) return tools[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  drawIcon(cv.getContext('2d'), kind, tier);
  const url = cv.toDataURL();
  if (ready(TOOLS_SHEET.sheet)) tools[key] = url;
  return url;
}
// Each skill by the thing it works with.
const SKILL_ART = { farming: () => toolIcon('hoe'), fishing: () => toolIcon('rod'), mining: () => toolIcon('pick'), combat: () => toolIcon('sword'), foraging: () => itemIcon('leek'), ranching: () => itemIcon('egg') };
export const skillIcon = (k) => (SKILL_ART[k] || (() => glyphURL('skills')))();
// A piece of clothing shown on your own farmer (your outfit with that piece in its slot): you see the look you would get.
const looks = new Map();
export function clothesIcon(slot, k) {
  const pal = outfitPal(lookOwner(), { ...me().outfit, [slot]: k || null }), key = JSON.stringify(pal);
  if (looks.has(key)) return looks.get(key);
  const cv = document.createElement('canvas'); cv.width = 24; cv.height = 36;   // 188: the whole 24 x 32 person, tall hats included (find 80)
  drawPerson(cv.getContext('2d'), 12, 35, 'down', false, 0, pal);
  const url = cv.toDataURL();
  looks.set(key, url);
  return url;
}
// Your farmer as they are dressed now, for the middle of the equipment screen (CSS scales it, pixelated).
export const portraitURL = () => clothesIcon('hat', me().outfit?.hat);
// 180f: a saved outfit on your farmer: its pieces, its glasses and jewellery.
export function outfitIcon(o) {
  const pal = outfitPal({ look: { ...lookOwner()?.look, ...o.adorn } }, o.pieces), key = JSON.stringify(pal);
  if (looks.has(key)) return looks.get(key);
  const cv = document.createElement('canvas'); cv.width = 24; cv.height = 36;   // 188: the whole 24 x 32 person, tall hats included (find 80)
  drawPerson(cv.getContext('2d'), 12, 35, 'down', false, 0, pal);
  const url = cv.toDataURL();
  looks.set(key, url);
  return url;
}
// 216: a piece of clothing for sale, on your own farmer in a square: a hat whole, on its head (253: 24 across, for a wide brim or a tall crown), the rest from the brow down, bareheaded.
export function wearIcon(k) {
  const slot = CLOTHES[k].slot, pal = outfitPal(lookOwner(), { ...me().outfit, hat: null, [slot]: k }), key = `wear:${slot === 'hat'}:${JSON.stringify(pal)}`;
  if (looks.has(key)) return looks.get(key);
  const cv = document.createElement('canvas'), n = slot === 'hat' ? 24 : 16; cv.width = cv.height = n;
  drawPerson(cv.getContext('2d'), n / 2, slot === 'hat' ? 32 : 16, 'down', false, 0, pal);
  const url = cv.toDataURL();
  if (ready(PERSON.sheet)) looks.set(key, url);
  return url;
}
// 458: a hairstyle on your own farmer, bareheaded: what a style card gives.
export function hairIcon(k) {
  const pal = { ...outfitPal(lookOwner(), { ...me().outfit, hat: null }), hairStyle: k, long: false }, key = `hair:${JSON.stringify(pal)}`;
  if (looks.has(key)) return looks.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 24;
  drawPerson(cv.getContext('2d'), 12, 32, 'down', false, 0, pal);
  const url = cv.toDataURL();
  if (ready(PERSON.sheet)) looks.set(key, url);
  return url;
}
export const glyph = (name) => glyphURL(name);

// ---- Pieces (HTML) ----
const pic = (url, cls = 'pic') => (url ? `<img class="${cls}" src="${url}" alt="" draggable="false">` : '');
// A row: picture, a title with a line under it, and what sits at its right (a value, chips, buttons).
export const pictureRow = ({ icon, title, sub = '', right = '', cls = '' }) =>
  `<div class="prow ${cls}">${pic(icon)}<div class="ptext"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>${right ? `<div class="pright">${right}</div>` : ''}</div>`;
// A cell of a grid: a button with a picture, a count badge, its name for hover and screen readers.
export const pictureCell = ({ icon, label, count = null, attrs = '', cls = '', tall = false }) =>
  `<button class="pcell ${cls}${tall ? ' tall' : ''}" ${attrs} title="${esc(label)}" aria-label="${esc(label)}${count !== null ? `, ${count}` : ''}">${pic(icon)}${count !== null ? `<b>${count}</b>` : ''}</button>`;
export const pictureGrid = (cells) => `<div class="pgrid">${cells.join('')}</div>`;
// A short tag: tone '' (plain), 'good', 'warn', 'muted'.
export const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;
// Progress as a bar with its numbers on it.
export const bar = (value, max, label) => `<span class="pbar" role="meter" aria-valuenow="${value}" aria-valuemax="${max}" aria-label="${esc(label)}"><i style="width:${Math.min(100, (value / Math.max(1, max)) * 100)}%"></i><em>${label}</em></span>`;
// A tab's label with its picture before the word.
export const tabLabel = (name, word) => `${pic(glyph(name), 'tabpic')}${word}`;
export const nameOf = (k) => ITEMS[k]?.name || k;

// ---- Shops (125b) ----
// A shop's row: the thing's picture, its name and a line, then its price as a coin chip and the buttons. price is
// gold: short of it, the row greys and the chip turns red (coinsFit keeps that true after a purchase). tag: any
// other price (moonstones, nuts, coins) as a plain chip. art: its picture as HTML, where it is no image. Keeps the shoprow class, so dialogs and the pad treat it
// as before.
export const coin = (n) => `<span class="chip coin" data-price="${n}">${fmtGold(n)}</span>`;
export const shopRow = ({ icon = '', art = '', title, detail = '', price = null, tag = '', btns = '', cls = '' }) => {
  const short = price != null && !!me() && G.S.gold < price;
  return `<div class="shoprow pshop${short ? ' short' : ''}${cls ? ` ${cls}` : ''}">${art || pic(icon)}<div><b>${title}</b>${detail ? `<span>${detail}</span>` : ''}</div>`
    + `<div class="btns">${price != null ? coin(price) : ''}${tag ? chip(tag) : ''}${btns}</div></div>`;
};
export function coinsFit(root = document) {
  root.querySelectorAll('.pshop [data-price]').forEach((c) => c.closest('.pshop').classList.toggle('short', G.S.gold < +c.dataset.price));
}
// What an offer gives, as a picture: a kit piece, seeds, a bag item, or the item its key names (shop data of every
// shape: the island, casino and moonstone counters, festival stalls); a fallback picture when nothing matches.
export function offerIcon(o, fallback = 'items') {
  const first = (m) => (typeof m === 'string' ? m : Object.keys(m || {})[0]);
  if (o.kit) return kitIcon(first(o.kit));
  if (o.seeds) return seedIcon(first(o.seeds));
  if (o.placeable) return kitIcon(o.key);
  if (o.bag) return itemIcon(first(o.bag));
  if (CLOTHES[o.hat || o.wear]) return wearIcon(o.hat || o.wear);
  if (ITEMS[o.key]) return itemIcon(o.key);
  if (o.style?.startsWith('hair:')) return hairIcon(o.style.slice(5));   // 458
  if (o.energy) return iconURL(o.key, 'drink');
  return glyph(fallback);
}

// ---- Animals and faces (125e) ----
// A farm animal standing, facing right, from the animal sheet (kept once the sheet has loaded; code art before).
const BEAST_PIC = 24;   // px of its square; styles.css .beastrow shows it at twice that, the scale of the items' pictures
const beasts = {};
export const animalIcon = (kind) => standing(kind, ANIMALS, (c) => drawBeast(c, kind, -ANIMALS.origin[0], -ANIMALS.origin[1], false));
// 431: your cat or dog the same way, in its own colours and its hat.
export const petIcon = (p) => standing(`${p.kind}:${p.look}:${p.hat || ''}`, PETS, (c) => drawPet(c, p.kind, PET_LOOKS[p.kind][p.look] || PET_LOOKS[p.kind][0], -PETS.origin[0], -PETS.origin[1], false, undefined, PET_HATS[p.hat]?.color));
function standing(key, sheet, draw) {
  if (beasts[key]) return beasts[key];
  const S = sheet.size, cv = document.createElement('canvas'), out = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d', { willReadFrequently: true }); draw(c);
  const d = c.getImageData(0, 0, S, S).data; let x0 = S, x1 = 0, y0 = S, y1 = 0;   // what is drawn, so it sits in the middle
  for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % S, y = (i >> 2) / S | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const n = out.width = out.height = Math.max(BEAST_PIC, x1 - x0 + 1, y1 - y0 + 1);   // a horse is wider than the square
  out.getContext('2d').drawImage(cv, Math.floor((n - x0 - x1) / 2), Math.floor((n - y0 - y1) / 2));
  const url = out.toDataURL();
  if (ready(sheet.sheet)) beasts[key] = url;
  return url;
}
// A neighbour's face (head and shoulders, as the talk box shows them) in today's clothes; Nuno: from their walking
// sprites until portraits exist.
const faces = {};
export function faceIcon(id, known = true) {
  const def = NPCS.find((d) => d.id === id);
  if (!def) return glyph('people');
  const key = `${id}:${G.S?.day}:${known}`;
  if (faces[key]) return faces[key];
  const cv = document.createElement('canvas'); cv.width = PORTRAIT.w; cv.height = PORTRAIT.h;   // the talk box's crop (ui/talkbox.js PORTRAIT)
  drawPerson(cv.getContext('2d'), -PORTRAIT.x, -PORTRAIT.y, 'down', false, 0, npcLook(def));
  if (!known) darken(cv);   // not met yet: their shape only
  const url = cv.toDataURL();
  if (ready(PERSON.sheet)) faces[key] = url;
  return url;
}

// 463: a child of yours by age (render/sprites.js drawChild); i: which one.
export function childIcon(stage, i) {
  const S = CHILDREN_SHEET, key = `child:${stage}:${i}`;
  if (faces[key]) return faces[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = S.size;
  drawChild(cv.getContext('2d'), -S.origin[0], -S.origin[1], stage, i);
  const url = cv.toDataURL();
  if (ready(S.sheet)) faces[key] = url;
  return url;
}

// Goods by picture with their counts ({ key: n }), under a heading; none: the line when there are none (125e: what
// waits in the coop, barn and mill, what a letter encloses).
export function goodsGrid(goods, head, none = '') {
  const got = Object.entries(goods || {}).filter(([, n]) => n);
  if (!got.length) return none ? `<p style="margin-top:12px">${none}</p>` : '';
  return `<p style="margin-top:12px">${head}:</p>${pictureGrid(got.map(([k, n]) => pictureCell({ icon: itemIcon(k), label: nameOf(k), count: n, attrs: 'tabindex="-1"' })))}`;
}

// ---- Recipe cards (125c) ----
// One ingredient: its picture and have/need, green when you have enough and red when you do not.
export const need = (icon, label, n, have) =>
  `<span class="need ${have >= n ? 'ok' : 'short'}" title="${esc(label)}" aria-label="${esc(label)}: ${have} of ${n}"><img class="inpic" src="${icon}" alt="">${have}/${n}</span>`;
// 430: everything a building, a tool or a project takes ({ item: n }), as those chips.
export const needsOf = (needs) => Object.entries(needs || {}).map(([k, n]) => need(itemIcon(k), nameOf(k), n, G.S.bag[k] || 0));
// A recipe as a card: the result's picture, its name and line, what it needs as ingredient chips, then the buttons.
export const recipeCard = ({ icon, title, detail = '', needs = [], price = null, btns = '', cls = '' }) =>
  shopRow({ icon, title, detail: `${detail}${needs.length ? `<span class="needs">${needs.join('')}</span>` : ''}`, price, btns, cls: `recipe ${cls}`.trim() });
