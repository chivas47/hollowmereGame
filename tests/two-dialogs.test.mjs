// Roadmap 443 to 446: two farmers, two dialogs. Each has their own place in theirs and their own memory of what it shows,
// farmer two joins only a farm that is being played, and a notice about what you hold takes the last one's place.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';

const attrs = (el) => ({ setAttribute: (k, v) => { el.at[k] = v; }, removeAttribute: (k) => { delete el.at[k]; } });
function button(name) {
  const el = { name, at: {}, heard: 0, isConnected: true, closest: () => null, focus() { doc.activeElement = el; }, blur() { doc.activeElement = doc.body; }, dispatchEvent() { el.heard++; } };
  return Object.assign(el, attrs(el));
}
const doc = { body: { name: 'body', blur() {} }, getElementById: () => null };
doc.activeElement = doc.body;
globalThis.document = doc;
globalThis.FocusEvent ??= class { constructor(type) { this.type = type; } };

const { G } = await import('../src/core/game.js');
const { on, emit } = await import('../src/core/events.js');
const { join, leave, asThem, mayJoin } = await import('../src/systems/partner.js');
const { own, focused, focusOn, unfocus, cameByHand } = await import('../src/ui/dom.js');
const { merge, newState } = await import('../src/core/state.js');
const { PAD2_LABELS } = await import('../src/data/gamepad.js');

beforeEach(() => { freshFarm(); G.P2 = null; G.title = G.credits = false; G.cut = null; G.S.partner.picked = true; G.S.firstWeek.arrived = true; G.S.profile ??= { name: 'Rowan' }; doc.activeElement = doc.body; });

test('each farmer keeps their own place: a press of one never moves the other', () => {
  join(); const mine = button('mine'), hers = button('theirs'), next = button('next');
  focusOn(mine); asThem(() => focusOn(hers));
  assert.equal(focused(), mine); asThem(() => assert.equal(focused(), hers));
  asThem(() => focusOn(next));
  assert.equal(focused(), mine); assert.ok('p2at' in next.at); assert.ok(!('p2at' in hers.at)); assert.equal(next.heard, 1, 'a card that follows the focus hears it');
  unfocus('p2'); assert.equal(focused(), mine); asThem(() => assert.equal(focused(), null));
});

test('a place that a redraw took away is no place', () => {
  join(); const el = button('gone'); asThem(() => { focusOn(el); el.isConnected = false; assert.equal(focused(), null); });
});

test('typing in their dialog with a keyboard keeps its focus over a redraw, but never takes it from your dialog', () => {
  join(); const box = button('search'), again = button('search again'), third = button('third'), mine = button('mine');
  asThem(() => cameByHand(box)); doc.activeElement = doc.body;   // the redraw took the old one
  asThem(() => focusOn(again)); assert.equal(doc.activeElement, again);
  doc.activeElement = mine; asThem(() => focusOn(third)); assert.equal(doc.activeElement, mine);
});

test('what a dialog remembers is each farmer\'s own', () => {
  join(); const D = own(() => ({ at: null, list: [] }));
  D.at = 'your chest'; asThem(() => { assert.equal(D.at, null); D.at = 'their chest'; D.list.push(1); });
  assert.equal(D.at, 'your chest'); assert.equal(D.list.length, 0); asThem(() => assert.equal(D.at, 'their chest'));
});

test('farmer two can join only a farm that is being played', () => {
  assert.ok(mayJoin());
  for (const [set, undo] of [[() => { G.title = true; }, () => { G.title = false; }], [() => { G.cut = {}; }, () => { G.cut = null; }], [() => { G.S.firstWeek.arrived = false; }, () => { G.S.firstWeek.arrived = true; }]]) { set(); assert.equal(mayJoin(), false); undo(); }
  G.S.profile = null; assert.equal(mayJoin(), false);
});

test('their look is asked for at each joining until they have chosen it, and they have a bed from the first', () => {
  G.S.partner.picked = false; let asked = 0; const off = on('ui:partnerLook', () => { asked++; });
  join(); leave(); join(); assert.equal(asked, 2); assert.ok(G.S.partner.played);
  leave(); G.S.partner.picked = true; join(); assert.equal(asked, 2); if (typeof off === 'function') off();
  const old = newState(); delete old.partner.played; old.partner.picked = true;
  assert.equal(merge(old).partner.played, true, 'an older farm they played on keeps their bed');
});

test('another farm opened with them in sends them home', () => {
  join(); let left = 0; on('partner:left', () => { left++; }); emit('game:reset'); assert.equal(G.P2, null); assert.equal(left, 1);
});

test('no two of their buttons are the same', () => assert.equal(new Set(Object.values(PAD2_LABELS)).size, Object.keys(PAD2_LABELS).length));
