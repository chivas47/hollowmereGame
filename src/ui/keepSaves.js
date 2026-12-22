// 195: what keeps a farm from being lost with the browser's storage: asks the browser to protect it, remembers when
// it was last saved as a file, and says so on the menu's Saves page. The copies themselves: core/copies.js.
import { G } from '../core/game.js';
import { on } from '../core/events.js';
import { dateParts } from '../core/time.js';
import { saveKey, currentSlot } from '../core/slots.js';
import { fileDue } from '../core/copies.js';
import { onItch } from '../core/host.js';
import { $ } from './dom.js';

const key = () => `${saveKey(currentSlot())}-file`;
function record() { try { return JSON.parse(localStorage.getItem(key())) || {}; } catch (e) { return {}; } }
function note(field) { try { localStorage.setItem(key(), JSON.stringify({ ...record(), [field]: G.S.day })); } catch (e) { /* storage unavailable */ } }

export const fileSaved = () => { note('saved'); describe(); };
// True on a morning that should offer a file; asking counts, so it is offered once.
export function offerFile() {
  if (!fileDue(G.S.day, record())) return false;
  note('asked');
  return true;
}

// From the second morning, when there is a farm worth keeping: some browsers ask the player. itch.io's player is a
// frame on an origin every itch game shares, so not there.
let asked = false;
async function protect() {
  if (asked) return;
  asked = true;   // once a visit: a player who waved it away is not asked every morning
  try { if (!onItch && navigator.storage?.persist && !await navigator.storage.persisted()) await navigator.storage.persist(); }
  catch (e) { /* not supported */ }
}
on('day:report', protect);

const apple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function describe() {
  const { saved } = record(), d = saved <= G.S?.day ? dateParts(saved) : null;
  let kept = false;
  try { kept = !!await navigator.storage?.persisted?.(); } catch (e) { /* not supported */ }
  $('#saveNote').textContent = `${d ? `Last saved as a file: ${d.season} ${d.d}, Year ${d.year}.` : 'Not saved as a file yet.'} `
    + (kept ? 'This browser has agreed not to clear your farm to make room, but clearing its site data still would.'
      : `This browser may clear your farm if you do not play for a while${apple() && !navigator.standalone ? '. Adding the game to your Home Screen makes that less likely, but it starts with its own farms: bring yours over as a file' : ''}.`);
}
on('menu:page', (name) => { if (name === 'saves') describe(); });
