// Save export and import: download the farm as a file, or load one back (after a confirmation).
import { G, me } from '../core/game.js';
import { emit, changed, notify } from '../core/events.js';
import { today, dateParts } from '../core/time.js';
import { exportSave, importSave, save, restoreMorning, earlierCopies, restoreCopy, keepReplaced } from '../core/state.js';
import { openModal, closeModal } from './modal.js';
import { fileSaved } from './keepSaves.js';
import { $, esc } from './dom.js';
import { fmtGold } from '../core/format.js';

// 195: on the Home Screen of an iPhone or iPad a download has nowhere to go, so the share sheet offers Save to Files.
export async function downloadSave() {
  save();
  const d = today(), blob = new Blob([exportSave(me())], { type: 'application/json' });
  const file = `hollowmere-${d.season.toLowerCase()}-${d.d}-year-${d.year}.json`;
  if (navigator.standalone && navigator.canShare) {
    const files = [new File([blob], file, { type: blob.type })];
    if (navigator.canShare({ files })) {
      try { await navigator.share({ files }); } catch (e) { return; }   // the player closed it
      fileSaved();
      return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  fileSaved();
  notify('Save file downloaded.');
}

// what: 'The file holds' or 'This morning was'; v118: also used for going back to this morning.
function confirmLoad(S, what = 'The file holds') {
  const d = dateParts(S.day);
  openModal(`<h2>Load this save?</h2><p>${what} a farm on ${d.season} ${d.d}, Year ${d.year} with ${fmtGold(S.gold)}. Your current farm will be replaced, and kept for a while under Earlier copies.</p>`, [
    ['Keep playing', closeModal, true],
    ['Load save', () => {
      closeModal();   // v270 (89a): first, so a dialog the load opens (the new game screen) stays open
      save(); keepReplaced();
      G.S = S;
      emit('game:reset'); emit('game:loaded');
      save({ night: true }); changed();
      notify('Save loaded.');
    }],
  ]);
}

// v118: back to the save made when you last went to bed.
function confirmMorning() {
  const S = restoreMorning();
  if (S) confirmLoad(S, 'This morning was');
  else emit('ui:message', { title: 'No morning save yet', text: 'One is made each night when you go to bed.' });
}

// 195: the mornings before this one, and farms that were replaced.
function openCopies() {
  const rows = earlierCopies().map((c) => {
    const d = dateParts(c.day);
    return `<div class="slotrow"><p><b>${d.season} ${d.d}, Year ${d.year}</b> ${esc(c.farm ? `${c.farm} Farm` : 'Your farm')}, ${fmtGold(c.gold)}${c.kind === 'replaced' ? ' (replaced)' : ''}</p><button data-copy="${c.id}">Load</button></div>`;
  }).join('');
  openModal(`<h2>Earlier copies</h2><p class="role">The last few mornings of this farm, and farms you replaced here. They are kept in this browser, so save a file too.</p>${rows || '<p>None yet. The first is made on your second morning.</p>'}`, [['Close', closeModal, true]]);
}
function loadCopy(id) {
  const S = restoreCopy(id);
  if (S) confirmLoad(S, 'This copy holds');
  else emit('ui:message', { title: 'Could not load the copy', text: 'It is damaged. The others are not affected.' });
}

export async function loadFile(file) {
  try { confirmLoad(importSave(await file.text())); }
  catch (e) { emit('ui:message', { title: 'Could not load the file', text: e.message }); }
}

export function initSaveFile() {
  const input = $('#importFile');
  $('#exportSave').addEventListener('click', (e) => { downloadSave(); e.currentTarget.blur(); });
  $('#importSave').addEventListener('click', (e) => { input.value = ''; input.click(); e.currentTarget.blur(); });
  $('#morningSave').addEventListener('click', (e) => { confirmMorning(); e.currentTarget.blur(); });
  $('#copiesSave').addEventListener('click', (e) => { openCopies(); e.currentTarget.blur(); });
  $('#mbody').addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) loadCopy(+b.dataset.copy); });
  input.addEventListener('change', () => { if (input.files[0]) loadFile(input.files[0]); });
}
