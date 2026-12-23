// 236: the arcade explains itself for what you hold: no keys on a touch screen, both kinds of buttons off it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCADE, howToPlay } from '../src/data/theatre.js';

test('a cabinet tells a touch screen to tap, and a keyboard or controller what to press', () => {
  for (const a of Object.values(ARCADE)) {
    const touch = howToPlay(a, true), keys = howToPlay(a, false);
    assert.match(touch, /Tap/); assert.doesNotMatch(touch, /Space|arrow|controller/i);
    assert.match(keys, /Space/); assert.match(keys, /controller/); assert.doesNotMatch(keys, /Tap/);
    assert.ok(touch.startsWith(a.text) && keys.startsWith(a.text));
  }
});
