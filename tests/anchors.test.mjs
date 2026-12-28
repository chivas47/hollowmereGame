// 181a: whatever draws on a person reads the sheet's anchors (tools/sprites/person.py ANCHORS), not fixed rows, so a
// person sheet of another size (181b: 16 x 32) needs only its art and anchors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws

test('the person sheet carries its anchors, the left view the right one mirrored and no face from behind', () => {
  const A = PERSON.anchors;
  for (const k of ['eye', 'mouth', 'hem', 'shoulders', 'hips', 'seat']) assert.equal(typeof A[k], 'number', k);
  assert.ok(A.eye < A.mouth && A.mouth < 0, 'the mouth below the eyes, both above the feet');
  assert.ok(A.shoulders < A.hips && A.hips < PERSON.h, 'the shoulders above the hips, inside the frame');
  // 183f: person3's left view is drawn, not mirrored (183a): it may sit one column off the mirror, the same for every anchor
  const shift = A.eyes.left[0] - Math.min(...A.eyes.right.map((x) => -1 - x));
  assert.ok(Math.abs(shift) <= 1, `the left view within a column of the mirror (${shift})`);
  for (const k of ['eyes', 'mouths']) {
    assert.deepEqual([...A[k].left].sort((a, b) => a - b), A[k].right.map((x) => -1 - x + shift).sort((a, b) => a - b), k);
    assert.deepEqual(A[k].up, [], k);
    assert.ok(A[k].down.length >= 1, k);
  }
});

test('no drawing code on a person holds a face row of its own', () => {
  for (const f of ['src/render/bodyLanguage.js', 'src/render/weatherwear.js']) {
    const code = readFileSync(f, 'utf8').split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.doesNotMatch(code, /\bY - \d+\b/, `${f}: a row from the feet: use render/anchors.js`);
  }
  const sprites = readFileSync('src/render/sprites.js', 'utf8');
  for (const fn of ['drawBlink', 'drawEmote', 'drawBubble', 'sheetPerson']) {
    const body = sprites.slice(sprites.indexOf(`function ${fn}(`), sprites.indexOf('\n}', sprites.indexOf(`function ${fn}(`)));
    const sheetPart = body.replace(/: dir === 'down' \? \[x - 2, x \+ 1\].*$/m, '').split('\n').filter((l) => !l.includes('!ready(PERSON.sheet)')).join('\n');   // the code art's own, before the sheet loads
    assert.doesNotMatch(sheetPart, /\by - 1\d\b|\by - 2\d\b|py\) - (11|25|27)\b/, `${fn}: a fixed row: use the anchors`);
  }
});

// 183f: the talk box's portrait shows the whole head in any hair, under the collar, square.
test('the portrait crop holds every hair style, down to the collar', async () => {
  const { PORTRAIT } = await import('../src/render/anchors.js');
  const C = PERSON.anchors.crowns || {};
  assert.equal(PORTRAIT.w, PORTRAIT.h, 'square');
  for (const [k, top] of Object.entries(C)) if (k.startsWith('hair:')) assert.ok(top >= PORTRAIT.y, `${k} fits (${top} < ${PORTRAIT.y})`);
  assert.ok(PORTRAIT.y + PORTRAIT.h >= PERSON.anchors.shoulders - PERSON.h, 'down to the collar');
});
