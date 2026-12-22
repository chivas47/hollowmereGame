// The save slots, kept light (no game data) so the title screen can list them before the game has loaded
// (src/boot.js). Each slot has a live save and a morning copy; one slot is in play. core/state.js reads and writes
// the farms themselves.
import { SAVE_KEY, SLOTS, SLOT_KEY } from './constants.js';
import { DEFAULT_PROFILE } from '../data/profile.js';
import { copiesOf, readCopy } from './copies.js';

export const saveKey = (n) => (n === 1 ? SAVE_KEY : `${SAVE_KEY}-${n}`);
export const morningKey = (n) => `${saveKey(n)}-morning`;
let slot = 1;
try { slot = Math.min(SLOTS, Math.max(1, +localStorage.getItem(SLOT_KEY) || 1)); } catch (e) { /* storage unavailable */ }
export const currentSlot = () => slot;

// Makes slot n the one in play (core/state.js useSlot loads its farm).
export function setSlot(n) {
  slot = n;
  try { localStorage.setItem(SLOT_KEY, String(n)); } catch (e) { /* storage unavailable */ }
}

// 199: one tab plays a farm at a time. The tab that opened it last writes its mark beside the save; any other tab that
// had it open finds the mark changed, stops saving (it would write an older farm over the newer one) and goes back to
// the title (ui/otherTab.js).
const TAB = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export const tabKey = (n) => `${saveKey(n)}-tab`;
let mine = 0;   // the slot this tab has marked
export function claimFarm(tab = TAB) {
  mine = 0;
  try { localStorage.setItem(tabKey(slot), tab); mine = slot; } catch (e) { /* storage unavailable or full: no guard, but the farm still plays */ }
}
export function playedElsewhere() {
  if (mine !== slot) return false;
  try { const t = localStorage.getItem(tabKey(slot)); return !!t && t !== TAB; } catch (e) { return false; }
}

// v127: what a slot holds, for the slot list: { farm, name, day, gold } or null when empty. Read without merging.
export function slotInfo(n) {
  const d = savedFarm(n), p = d?.profile === undefined ? DEFAULT_PROFILE : d.profile;   // v271: a save from before names loads with the default ones (merge)
  return d && { farm: p?.farm || null, name: p?.name || null, day: d.day, gold: d.gold };
}

// 195: the farm a slot opens with: the live save, else the morning copy (v118), else the newest earlier morning that
// can be read. The title and the game both read it here, so a damaged save never shows its slot as empty.
// make turns the stored farm into what the caller wants (state.js merges it); a farm it throws on counts as damaged.
export function savedFarm(n, make = (d) => d) {
  const base = saveKey(n), sources = [() => localStorage.getItem(base), () => localStorage.getItem(morningKey(n)),
    ...copiesOf(base).filter((c) => c.kind === 'morning').map((c) => () => readCopy(base, c.id))];
  for (const read of sources) {
    try { const d = JSON.parse(read()); if (d?.day) return make(d); } catch (e) { /* storage unavailable or a damaged save */ }
  }
  return null;
}
