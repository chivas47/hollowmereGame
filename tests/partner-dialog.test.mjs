// Roadmap 422: when farmer two leaves (their B, or their controller drops out), the dialog they had open goes with
// them, and one of yours is one player's again. The page is a stand-in: ui/modal.js needs only its two dialog boxes.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';

function element(id) {
  const kids = {}, el = { id, hidden: true, style: { setProperty() {}, removeProperty() {} }, classes: new Set(), innerHTML: '' };
  el.classList = { toggle: (c, on) => (on ? el.classes.add(c) : el.classes.delete(c)) };
  el.querySelector = (s) => (/^#mbody .|button|primary/.test(s) ? null : kids[s] ??= element(`${id} ${s}`));
  el.contains = (x) => x === el || Object.values(kids).includes(x);
  Object.assign(el, { addEventListener() {}, append() {}, focus() { doc.activeElement = el; }, blur() { doc.activeElement = null; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  return el;
}
const boxes = { modal: element('modal'), modal2: element('modal2'), menu: element('menu'), screen: element('screen') };
const doc = { activeElement: null, getElementById: (id) => boxes[id], querySelectorAll: (s) => [boxes[s.slice(1)]].filter(Boolean), createElement: () => element('new') };
globalThis.document = doc;

const { G } = await import('../src/core/game.js');
const { join, leave, asThem } = await import('../src/systems/partner.js');
const { sleep } = await import('../src/systems/days.js');
const { on } = await import('../src/core/events.js');
const { openModal, onDialogClose, dialogOf } = await import('../src/ui/modal.js');
const closed = [];
onDialogClose((who) => closed.push(who));

beforeEach(() => {
  freshFarm(); G.P2 = null; G.keys = {}; G.fishing = null; G.paused = false; G.S.partner.picked = true;   // no look to pick first
  boxes.modal.hidden = boxes.modal2.hidden = true; G.dialog = { you: false, p2: false }; closed.length = 0;
});

test('their dialog closes when they leave, and whoever held something for it hears so', () => {
  join(); asThem(() => openModal('their bag', []));
  assert.ok(dialogOf('p2')); assert.ok(boxes.modal2.classes.has('half'));
  leave();
  assert.equal(dialogOf('p2'), false); assert.equal(G.dialog.p2, false); assert.deepEqual(closed, ['p2']);
  assert.equal(G.paused, false, 'you play on');
});

test('your own dialog stays when they leave: the whole window, paused, as when playing alone', () => {
  join(); openModal('your bag', []); asThem(() => openModal('their bag', []));
  assert.ok(boxes.modal.classes.has('half')); assert.equal(G.paused, false);
  leave();
  assert.ok(dialogOf('you')); assert.equal(dialogOf('p2'), false); assert.deepEqual(closed, ['p2']);
  assert.equal(boxes.modal.classes.has('half'), false); assert.equal(G.paused, true);
});

test('451: their dialog closes with the day, before the morning opens anything of theirs', () => {
  join(); asThem(() => openModal('their bag', []));
  let open = null; on('day:start', () => { open ??= dialogOf('p2'); });
  sleep(true);
  assert.equal(open, false); assert.deepEqual(closed, ['p2']);
});
