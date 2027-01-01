// 437 to 440: words name what this player presses (keys, a finger, a controller), a waiting tip is asked again, and the
// tip card keeps clear of the farmer.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { on } from '../src/core/events.js';
import { setPad, onPad, keyLabel, keyHint, pressKey, PressKey } from '../src/core/controls.js';
import { PAD_BUTTONS, PAD_LABELS } from '../src/data/gamepad.js';
import { TIPS } from '../src/data/tips.js';
import { HINTS, TOOL_TIPS, KIT_AGAIN } from '../src/data/hints.js';
import { tipFacts, stillDue } from '../src/systems/tips.js';
import { tipLow } from '../src/ui/fieldnotes.js';
import { typeName } from '../src/data/profile.js';

import { announceKit } from '../src/systems/placeables.js';
import { switchSlot } from '../src/systems/slots.js';
import { KIT_SLOT, SEED_SLOT } from '../src/data/hotbar.js';

afterEach(() => setPad(false));
const fresh = () => { const S = newState(); S.firstWeek.arrived = true; G.S = S; return S; };

test('438: with a controller in hand, words name its buttons; a key or a tap brings the others back', () => {
  let told = 0; on('pad:changed', () => { told++; });
  setPad(true); setPad(true);
  assert.ok(onPad()); assert.equal(told, 1, 'told once, not every frame');
  assert.equal(keyHint('bag'), ' (X)');
  assert.equal(PressKey('seeds'), 'Press LT');
  assert.equal(pressKey('use', true), 'press A', 'also on a phone with a controller');
  assert.equal(keyHint('slot2'), ' (LB or RB)', 'it steps to a slot');
  assert.equal(keyLabel('back'), 'B');
  assert.equal(keyHint('undo'), '', 'nothing where it has no button');
  setPad(false);
  assert.equal(keyHint('bag'), ' (I)'); assert.equal(pressKey('back'), 'press Esc'); assert.equal(pressKey('use', true), 'tap Use');
});

test('441: LT switches what the kit places while you hold it with a choice; otherwise it goes to the seeds', () => {
  const S = fresh(), said = []; on('toast', (m) => said.push(m)); setPad(true);
  for (const k of Object.keys(S.kit)) S.kit[k] = 0;
  S.slot = KIT_SLOT; assert.equal(switchSlot(), SEED_SLOT, 'an empty kit');
  S.kit.sprinkler = 1; S.kitSel = 'sprinkler'; assert.equal(switchSlot(), SEED_SLOT, 'one kind: nothing to switch');
  announceKit(); assert.doesNotMatch(said.at(-1), /switch/, 'and it does not say so');
  S.kit.chest = 1; assert.equal(switchSlot(), KIT_SLOT);
  announceKit(); assert.match(said.at(-1), /Press LT to switch/);
  S.slot = 0; assert.equal(switchSlot(), SEED_SLOT, 'with a tool in hand');
});

test('438: every controller button has a name to show', () => {
  for (const a of Object.values(PAD_BUTTONS)) if (!['up', 'down', 'left', 'right'].includes(a)) assert.ok(PAD_LABELS[a], a);
});

test('438: no tip or hint names a keyboard key to a controller', () => {
  const S = fresh(); S.bag.turnip = 1;
  const f = { ...tipFacts(S, {}), dryAt: ['on the farm'], ripeAt: ['on the farm'] };
  const all = () => [...TIPS.map((t) => t.text(S, f)), ...HINTS.map((h) => (h.say ? h.say(f) : h.text)), ...Object.values(TOOL_TIPS), KIT_AGAIN()];
  const bare = all().filter((t) => /\((?:I|C|J|F|\d)\)|[Pp]ress (?:\d|I|C|J|Q|Space|Esc)\b/.test(t));
  assert.ok(bare.length > 5, 'on a keyboard they do');
  setPad(true);
  assert.deepEqual(all().filter((t) => /\((?:I|C|J|F|\d)\)|[Pp]ress (?:\d|I|C|J|Q|Space|Esc)\b/.test(t)), []);
});

test('438: messages never spell out a key themselves', async () => {
  for (const dir of ['systems', 'data']) for (const file of await readdir(new URL(`../src/${dir}/`, import.meta.url))) {
    if (!file.endsWith('.js') || ['controls.js', 'theatre.js'].includes(file)) continue;   // the keys themselves, and the arcade's, which are its own
    const src = (await readFile(new URL(`../src/${dir}/${file}`, import.meta.url), 'utf8')).replace(/\/\/.*$/gm, '');
    assert.ok(!/[Pp]ress (?:\d|[A-Z]|Escape|Space)\b(?! )/.test(src) && !/[Pp]ress (?:\d+|Q|Escape|Space) /.test(src), `${dir}/${file}: use pressKey() (core/controls.js)`);
  }
});

test('440: a tip that waited is left out once it is no longer news', () => {
  const S = fresh(), before = { ...S.bag }; S.bag.turnip = 2;
  const waiting = (id) => ({ tip: TIPS.find((t) => t.id === id), f: tipFacts(S, before) }), ship = waiting('ship'), food = waiting('food');
  const now = () => tipFacts(S, { ...S.bag });
  assert.ok(stillDue(S, ship, now()) && stillDue(S, food, now()), 'still in the bag');
  S.bin = 80; assert.ok(!stillDue(S, ship, now()), 'already selling');
  S.bin = 0; S.earned = 80; assert.ok(!stillDue(S, ship, now()), 'nor the morning after');
  S.bag.turnip = 0; S.bag.radish = 1; assert.ok(!stillDue(S, food, now()), 'the turnip it names is gone');
  S.time = 22 * 60; const late = waiting('late'); S.time = 360; assert.ok(!stillDue(S, late, now()), 'without a rule of its own, its moment is asked again');
});

test('440: every tip about something just picked up says when it is still worth saying', () => {
  for (const t of TIPS) if (/f\.got/.test(String(t.when))) assert.ok(t.still, t.id);
});

test('440: the tip card steps aside once, and comes back only when the foot is worse', () => {
  assert.equal(tipLow(false, false, false), false); assert.equal(tipLow(false, true, false), true);
  assert.equal(tipLow(true, false, false), true, 'it stays where it went');
  assert.equal(tipLow(true, false, true), false); assert.equal(tipLow(false, true, true), false, 'nowhere better: no move');
});

test('437: a field\'s letters stop at its own length', () => {
  assert.equal(typeName('Ab', 'C', 2), 'Ab'); assert.equal(typeName('Ab', 'C', 24), 'Abc');
});
