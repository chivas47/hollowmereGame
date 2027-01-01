// What the acting farmer holds (core/game.js me(): you, or farmer two): every key, click, tap and controller button that
// puts a hotbar slot in hand comes through here, so both farmers pick and switch by the same rules.
import { G, me } from '../core/game.js';
import { mover } from './world.js';
import { changed, notify } from '../core/events.js';
import { SEED_SLOT, KIT_SLOT, SLOT_COUNT, isItemSlot, slotKind, heldItem } from '../data/hotbar.js';
import { keyName, onPad, onTouch } from '../core/controls.js';
import { cycleSeed, ensureUsefulSeed, announce } from './seeds.js';
import { cycleKit, ensureUsefulKit, announceKit, choice } from './placeables.js';

// 441: the slot a controller's LT presses, again and again to switch: the kit's while you hold it with a choice in it, else the seeds'.
export const switchSlot = () => (slotKind(me()) === 'kit' && choice() ? KIT_SLOT : SEED_SLOT);

// Picking the seed or kit slot again switches to the next type.
export function selectSlot(i) {
  if (i < 0 || i >= SLOT_COUNT || G.bed?.[mover()]) return;   // 451: nothing in hand while lying in bed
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
