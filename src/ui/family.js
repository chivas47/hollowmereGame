// Family dialogs (v53): naming a newborn, and the town hall (divorce, or ending a roommate's stay).
import { G, me } from '../core/game.js';
import { on, emit } from '../core/events.js';
import { NPCS } from '../data/npcs.js';
import { DIVORCE, HALL } from '../data/family.js';
import { nameChild, divorce } from '../systems/family.js';
import { openModal, closeModal } from './modal.js';
import { $, esc, own, focusOn } from './dom.js';
import { fmtGold } from '../core/format.js';

on('ui:birth', (i) => {
  const c = G.S.children[i];
  openModal(`<h2>A new arrival</h2><p>Your family has grown. What will you call the baby?</p><p><input id="childName" maxlength="16" value="${esc(c.name)}" aria-label="Baby's name"></p>`,
    [['Name the baby', () => { nameChild(i, $('#childName').value); closeModal(); }, true]]);
});

const D = own(() => ({ sure: false }));   // 463: Sign has been pressed once
function hall() {
  const S = me(), who = NPCS.find((n) => n.id === S.spouse)?.name;
  const body = !S.spouse
    ? '<p class="role">The clerk looks up from the ledgers. "Births, deaths and weddings, all written here. Nothing for you today, I think."</p>'
    : `<p class="role">The clerk turns to a page with your name and ${esc(who)}'s on it. "${S.roommate ? 'Ending the arrangement' : 'A divorce'} is ${fmtGold(DIVORCE.cost)}. ${esc(who)} would move out and you would be strangers again.${S.children.length ? ' The children stay with you.' : ''}"</p>
      <div class="shoprow"><div><b>${S.roommate ? 'End the roommate arrangement' : 'File for divorce'}</b><span>${fmtGold(DIVORCE.cost)}. You have ${fmtGold(S.gold)}. This cannot be undone.</span></div><div class="btns"><button data-divorce ${S.gold < DIVORCE.cost ? 'disabled' : ''}>${D.sure ? `Sign? ${esc(who)} moves out` : 'Sign'}</button></div></div>`;
  // v60: the old wing behind the clerk's desk (ui/restoration.js).
  openModal(`<h2>${HALL.name}</h2>${body}`, [['The old wing', () => emit('ui:restore')], ['Lost and found', () => emit('ui:lostfound')], ['Leave', closeModal, true]]);
}
on('ui:hall', () => { D.sure = false; hall(); });
$('#mbody').addEventListener('click', (e) => { const b = e.target.closest('[data-divorce]'); 
  if (!b || b.disabled) return;
  if (!D.sure) { D.sure = true; hall(); focusOn($('#mbody [data-divorce]')); return; }   // 463: two presses, as with salvaging: it cannot be undone
  if (divorce()) closeModal();
});
