// v405 (roadmap 125a): the picture kit (docs/sketches/125-menus-by-picture.md): every menu builds its rows, cells,
// chips and bars here, so a thing reads by its picture first and its words second. Pieces return HTML strings; the
// icons are data URLs drawn once and cached by the render/ modules they come from.
import { G } from '../core/game.js';
import { esc } from './dom.js';
import { fmtGold } from '../core/format.js';
import { ITEMS } from '../data/items.js';
import { ITEM_KIND } from '../data/bag.js';
import { TOOLS_SHEET, toolTier } from '../data/sprites.js';
import { iconURL } from '../render/itemIcons.js';
import { drawIcon } from '../render/icons.js';
import { ready } from '../render/sheets.js';
import { drawPerson } from '../render/sprites.js';
import { glyphURL } from '../render/glyphs.js';
import { outfitPal } from '../systems/clothing.js';

// ---- Icons (data URLs) ----
export const itemIcon = (k) => iconURL(k, ITEM_KIND[k]);
export const seedIcon = (crop) => iconURL(`seed:${crop}`, 'seed');
export const kitIcon = (k) => iconURL(`kit:${k}`, 'kit');
export const fishIcon = (k, known = true) => iconURL(k, ITEM_KIND[k], { dark: !known });   // not caught: its silhouette (Nuno)
const tools = {};
// A tool from the tool sheet at the tier you own (kept once the sheet has loaded).
export function toolIcon(kind, tier = toolTier(G.S, kind)) {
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
  const pal = outfitPal(G.S.profile, { ...G.S.outfit, [slot]: k || null }), key = JSON.stringify(pal);
  if (looks.has(key)) return looks.get(key);
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 24;
  drawPerson(cv.getContext('2d'), 8, 22, 'down', false, 0, pal);
  const url = cv.toDataURL();
  looks.set(key, url);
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
// other price (moonstones, nuts, coins) as a plain chip. Keeps the shoprow class, so dialogs and the pad treat it
// as before.
export const coin = (n) => `<span class="chip coin" data-price="${n}">${fmtGold(n)}</span>`;
export const shopRow = ({ icon = '', title, detail = '', price = null, tag = '', btns = '', cls = '' }) => {
  const short = price != null && !!G.S && G.S.gold < price;
  return `<div class="shoprow pshop${short ? ' short' : ''}${cls ? ` ${cls}` : ''}">${pic(icon)}<div><b>${title}</b>${detail ? `<span>${detail}</span>` : ''}</div>`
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
  if (ITEMS[o.key]) return itemIcon(o.key);
  return glyph(fallback);
}
