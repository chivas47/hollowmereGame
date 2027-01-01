import { heldWeapon, tierOf, weaponKind, weaponLabel } from '../systems/gear.js';   // v398
import { G, me } from '../core/game.js';
import { on, changed, notify } from '../core/events.js';
import { today } from '../core/time.js';
import { CROPS, seedsName } from '../data/crops.js';
import { HOTBAR, SEED_SLOT, KIT_SLOT, TOOL_NAMES, ITEM_SLOTS, SLOT_COUNT, isItemSlot, slotKind, heldItem } from '../data/hotbar.js';
import { ITEMS } from '../data/items.js';
import { ITEM_KIND } from '../data/bag.js';
import { iconURL } from '../render/itemIcons.js';
import { PLACEABLES } from '../data/crafting.js';
import { weaponArt, toolTier } from '../data/sprites.js';
import { drawIcon, iconSize } from '../render/icons.js';
import { onSheet } from '../render/sheets.js';
import { cycleSeed, ensureUsefulSeed, announce } from '../systems/seeds.js';
import { cycleKit, ensureUsefulKit, announceKit } from '../systems/placeables.js';
import { keyName, onPad, onTouch, pressKey } from '../core/controls.js';
import { addUpdater } from '../core/registry.js';
import { canWhistle } from '../systems/stable.js';
import { specialWait, specialOf } from '../systems/specials.js';
import { $ } from './dom.js';

let drawnSeed = null, drawnKit = null, drawnWeapon = null; const drawnTiers = [];   // what the seed, kit and weapon slot icons show, and the tools' tiers

const selFor = (kind) => (kind === 'kit' ? (G.S.kit[G.S.kitSel] > 0 ? G.S.kitSel : null) : kind === 'sword' ? weaponArt(heldWeapon(), tierOf()) : kind === 'seeds' ? G.S.seedSel : toolTier(me(), kind));

// Picking the seed or kit slot again switches to the next type.
export function selectSlot(i) {
  if (i < 0 || i >= SLOT_COUNT) return;
  if (isItemSlot(i)) {   // v300: an empty item slot says how to fill it
    if (!heldItem(me(), i)) { const key = !onTouch() && !onPad() && keyName(`slot${i + 1}`); notify(`This item slot is empty. In the Bag, pick an item and ${key ? `press ${key}` : 'use its Item slot buttons'} to put it here.`); return; }
    me().slot = i; changed();
    return;
  }
  if (i === SEED_SLOT) {
    if (me().slot === i) { cycleSeed(); return; }
    me().slot = i; ensureUsefulSeed(); announce(); changed();
    return;
  }
  if (i === KIT_SLOT) {
    if (me().slot === i) { cycleKit(); return; }
    me().slot = i; ensureUsefulKit(); announceKit(); changed();
    return;
  }
  me().slot = i; changed();
}

// 187: a weapon's picture is 32 px, and a statue's (297); every other icon 16 (render/icons.js iconSize).
function fit(c, kind) {
  const n = iconSize(kind, selFor(kind));
  if (c.width !== n) c.width = c.height = n;
  c.classList.toggle('fine', n > 16);
}
function redrawIcon(slot, kind) {
  const c = $(`#slot${slot} canvas`); if (!c) return;
  fit(c, kind); drawIcon(c.getContext('2d'), kind, selFor(kind));
}
// 307: once a frame at most: some ninety sheets arrive together as the game starts.
let owed = false;
onSheet(() => {
  if (owed) return;
  owed = true;
  requestAnimationFrame(() => { owed = false; HOTBAR.forEach((kind, i) => redrawIcon(i, kind)); drawnItems = []; for (let n = 0; n < ITEM_SLOTS; n++) drawItemSlot(n); });
});   // v90: redraw the icons once a sheet arrives (v300: the item slots too)

export function buildHotbar() {
  const bar = $('#bar'); bar.innerHTML = '';
  HOTBAR.forEach((kind, i) => {
    const b = document.createElement('button');
    b.className = 'slot'; b.id = `slot${i}`; b.dataset.key = keyName(`slot${i + 1}`);   // v96: the key shows in the corner (v119: the bound one)
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; fit(c, kind); drawIcon(c.getContext('2d'), kind, selFor(kind));
    b.append(c, document.createElement('span'));
    b.addEventListener('click', () => { selectSlot(i); b.blur(); });
    bar.append(b);
  });
  // v300: the item slots, after the tools; each shows its item's own icon and how many you have
  for (let n = 0; n < ITEM_SLOTS; n++) {
    const i = HOTBAR.length + n, b = document.createElement('button');
    b.className = `slot item${n ? '' : ' firstitem'}`; b.id = `slot${i}`; b.dataset.key = keyName(`slot${i + 1}`); b.dataset.dropslot = n;
    const img = document.createElement('img'); img.alt = ''; img.width = 16; img.height = 16; img.draggable = false;
    b.append(img, document.createElement('span'));
    b.addEventListener('click', () => { selectSlot(i); b.blur(); });
    bar.append(b);
  }
  drawnItems = [];
  for (let n = 0; n < ITEM_SLOTS; n++) drawItemSlot(n);   // empty ones hidden on a phone from the first frame
  drawnSeed = G.S.seedSel; drawnKit = selFor('kit');
}
let drawnItems = [];
// An item slot's picture, label and state.
function drawItemSlot(n) {
  const i = HOTBAR.length + n, b = $(`#slot${i}`); if (!b) return;
  const k = heldItem(me(), i), have = k ? G.S.bag[k] || 0 : 0;
  if (drawnItems[n] !== k) { const img = b.querySelector('img'); if (k) img.src = iconURL(k, ITEM_KIND[k]); else img.removeAttribute('src'); drawnItems[n] = k; }
  b.querySelector('span').textContent = k ? `${have}` : '';
  b.classList.toggle('empty', !k); b.classList.toggle('off', !!k && !have);
  b.setAttribute('aria-pressed', String(me().slot === i));
  b.setAttribute('aria-label', `${keyName(`slot${i + 1}`)}: ${k ? `${ITEMS[k].name}, ${have}` : 'empty item slot'}`);
}
// The slots worth stepping through with a controller's shoulder buttons: every tool, and the filled item slots.
export const usableSlots = () => [...HOTBAR.keys(), ...Array.from({ length: ITEM_SLOTS }, (_, n) => HOTBAR.length + n).filter((i) => heldItem(me(), i))];

// full: the longer form for the Holding line and screen readers (the weapon's own name, not only its kind).
function label(kind, full = false) {
  if (kind === 'sword') return full ? weaponLabel() : weaponKind().name;   // the weapon in hand, not always a sword
  if (kind === 'item') { const k = heldItem(me()); return k ? `${ITEMS[k].name} ${G.S.bag[k] || 0}` : ''; }
  if (kind === 'can') return `Can ${G.S.water}`;
  if (kind === 'seeds') { const n = G.S.seeds[G.S.seedSel] || 0, { name } = CROPS[G.S.seedSel]; return full && !n ? `no ${name.toLowerCase()} seeds left` : `${name} ${n}`; }   // 434
  if (kind === 'kit') { const k = selFor('kit'); return k ? `${PLACEABLES[k].short} ${G.S.kit[k]}` : 'Place'; }
  return TOOL_NAMES[kind][0];
}

// v227: the weapon slot's bar empties as its special cools down; the Special button shows with the weapon in hand.
let shownWait = -1;
addUpdater(() => {
  const w = specialWait(), k = w > 0 ? Math.ceil((w / specialOf().cooldown) * 20) / 20 : 0;
  if (k === shownWait) return;
  shownWait = k;
  const b = $(`#slot${HOTBAR.indexOf('sword')}`);
  if (b) { b.style.setProperty('--cd', k); b.classList.toggle('cooling', k > 0); }
  const sp = $('#special'); if (sp) sp.classList.toggle('cooling', k > 0);
});
let horseWait = 0;   // 208: as you walk away from the horse the Whistle button comes up
addUpdater((dt) => { if ((horseWait -= dt) > 0) return; horseWait = 0.2; const b = $('#whistle'), hide = !canWhistle(); if (b && b.hidden !== hide) b.hidden = hide; });
on('state:changed', () => { const sp = $('#special'); if (sp) sp.hidden = slotKind(me()) !== 'sword'; });

// v119: a rebound key shows in its slot's corner and label.
on('controls:changed', () => {
  for (let i = 0; i < SLOT_COUNT; i++) { const b = $(`#slot${i}`); if (b) b.dataset.key = keyName(`slot${i + 1}`); }
  changed();
});

on('state:changed', () => {
  const season = today().season;
  $('#held').textContent = label(slotKind(me()), true);   // v96: phones hide slot names, so the held tool shows by the basket
  if (G.S.seedSel !== drawnSeed) { redrawIcon(SEED_SLOT, 'seeds'); drawnSeed = G.S.seedSel; }
  if (selFor('sword') !== drawnWeapon && HOTBAR.includes('sword')) { redrawIcon(HOTBAR.indexOf('sword'), 'sword'); drawnWeapon = selFor('sword'); }   // a new weapon or tier
  if (selFor('kit') !== drawnKit) { redrawIcon(KIT_SLOT, 'kit'); drawnKit = selFor('kit'); }
  HOTBAR.forEach((k, i) => { const t = toolTier(me(), k); if (t !== drawnTiers[i]) { redrawIcon(i, k); drawnTiers[i] = t; } });   // v411: an upgraded tool shows its new metal
  HOTBAR.forEach((kind, i) => {
    const b = $(`#slot${i}`); if (!b) return;
    const text = label(kind);
    b.querySelector('span').textContent = text;
    b.setAttribute('aria-pressed', String(me().slot === i));
    const aria = kind === 'seeds' ? `${seedsName(G.S.seedSel)}, ${G.S.seeds[G.S.seedSel]}. Select again or ${pressKey('seeds')} to switch` : kind === 'kit' ? `${text}. Crafted objects to place. Select again to switch` : kind === 'sword' ? label(kind, true) : text;
    b.setAttribute('aria-label', `${keyName(`slot${i + 1}`)}: ${aria}`);
    b.classList.toggle('off', (kind === 'seeds' && (!CROPS[G.S.seedSel].seasons.includes(season) || !(G.S.seeds[G.S.seedSel] > 0))) || (kind === 'kit' && !selFor('kit')));
  });
  for (let n = 0; n < ITEM_SLOTS; n++) drawItemSlot(n);
});
