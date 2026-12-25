// v65: Rook's boat: the repair, then the trip to the island (systems/island.js).
import { G, me } from '../core/game.js';
import { on } from '../core/events.js';
import { canRepair, repairBoat, sail, fare } from '../systems/island.js';
import { aiming, aimFor, hopeParts, partText } from '../systems/hopes.js';   // 209
import { HOPES } from '../data/hopes.js';
import { openModal, closeModal } from './modal.js';
import { $ } from './dom.js';
import { fmtGold } from '../core/format.js';

function boat() {
  const S = me();
  if (!S.boatFixed) {
    // 209: what she opens, then each thing she needs with how many you have and where it comes from
    const need = hopeParts('boat').map((p) => `<div class="shoprow"><div><b>${p.name}: ${partText(p)}</b><span>${p.note}</span></div></div>`).join('');
    openModal(`<h2>Rook's old boat</h2><p class="role">The hull is sound, mostly. Rook pats it. "Patch her up and she'll take us to the island past the bay. Here is what I need."</p><p class="gift">Opens: ${HOPES.find((h) => h.id === 'boat').gives}</p>${need}`,
      [['Repair it', () => { if (repairBoat()) closeModal(); }], ...(aiming('boat') ? [] : [['Aim for this', () => { aimFor('boat'); boat(); }]]), ['Not now', closeModal, true]]);
    if (!canRepair()) $('#mact button').disabled = true;
    return;
  }
  openModal(`<h2>Rook's boat</h2><p class="role">"${fare() ? `The island and back, ${fmtGold(fare())}. Fuel isn't free.` : 'My father\'s log. All five pages." Rook looks at the sea for a while. "Get in. You ride free.'}" You have <b>${fmtGold(S.gold)}</b>.</p>`,
    [['Sail', () => { closeModal(); sail(); }], ['Not now', closeModal, true]]);
  if (S.gold < fare()) $('#mact button').disabled = true;
}
on('ui:boat', boat);
