// 437: fields a controller can fill in. A on a name field or a drop-down list, in any dialog or the menu, opens a sheet
// over that dialog: the letter pad (ui/letterpad.js) for words, the choices as buttons for a list. The stick and A work
// it (ui/gamepad.js takes the sheet as the place to move in while it is up); Done, B or Esc keeps what was typed and
// goes back to the field. The field gets the value with the same input and change events typing sends, so a dialog
// needs nothing of its own for this: a new field works from a controller as soon as it is there.
import { NAME_MAX } from '../data/profile.js';
import { letterPadHtml, wireLetterPad } from './letterpad.js';
import { onDialogEnd } from './modal.js';
import { esc } from './dom.js';

const TEXT = ['text', 'search'];
export const isField = (el) => !!el && (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && TEXT.includes(el.type)));
export const sheetIn = (box) => box?.querySelector(':scope > .padsheet') || null;

// What the field is called on the page: its label's own words, else its aria-label.
function labelOf(el) {
  const words = [...(el.closest('label')?.childNodes || [])].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(' ').trim();
  return words || el.getAttribute('aria-label') || 'Name';
}
// The dialog may have been drawn again since the sheet opened: the field that stands there now.
const now = (box, el) => (el.isConnected ? el : el.id ? box.querySelector(`#${CSS.escape(el.id)}`) : null);

const sheets = new WeakMap();   // a sheet -> what closes it
export function closeSheet(box) {
  const s = sheetIn(box); if (!s) return false;
  sheets.get(s)(); return true;
}

export function openField(box, el) {
  closeSheet(box);
  const s = document.createElement('div'), list = el.tagName === 'SELECT', label = labelOf(el);
  s.className = 'padsheet';
  let value = el.value;
  s.innerHTML = `<div class="card" role="dialog" aria-label="${esc(label)}"><div class="dpage">${list
    ? `<h2>${esc(label)}</h2><div class="btns padlist">${[...el.options].map((o) => `<button data-option="${esc(o.value)}" aria-pressed="${o.value === value}"${o.disabled ? ' disabled' : ''}>${esc(o.textContent)}</button>`).join('')}</div>`
    : letterPadHtml('field', value, label)}</div><div class="actions"><button class="primary" data-sheetdone>Done</button></div></div>`;
  const done = () => {
    s.remove();
    const f = now(box, el); if (!f) return;
    if (!list) value = value.trim();
    if (f.value !== value) { f.value = value; for (const type of ['input', 'change']) f.dispatchEvent(new Event(type, { bubbles: true })); }
    now(box, f)?.focus({ preventScroll: true });
  };
  sheets.set(s, done);
  box.append(s);
  if (list) s.querySelectorAll('[data-option]').forEach((b) => b.addEventListener('click', () => { value = b.dataset.option; done(); }));
  else wireLetterPad(s, 'field', () => value, (v) => { value = v; }, el.maxLength > 0 ? el.maxLength : NAME_MAX);
  s.querySelector('[data-sheetdone]').addEventListener('click', done);
  (s.querySelector('[aria-pressed="true"]') || s.querySelector('button')).focus({ preventScroll: true });
}

// A dialog that closes or gives way to another takes its sheet along, and nothing typed there is kept.
onDialogEnd((who) => sheetIn(document.getElementById(who === 'p2' ? 'modal2' : 'modal'))?.remove());
