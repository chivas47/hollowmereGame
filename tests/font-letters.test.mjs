// Roadmap 432: the capital B of the game's font is drawn again (tools/fonts/pixelify_letters.py); the font as it comes
// reads "Bram" as "Gram". A fresh copy of the font put in its place must go through that tool first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const LETTERS_REV = 'be3bec46eb3ec8d4db9a700ea037cf0cf75e36ec';

test('432: the font in the game is the one with its letters put right', () => {
  assert.equal(createHash('sha1').update(readFileSync('assets/fonts/pixelify-sans-latin.woff2')).digest('hex'), LETTERS_REV,
    'run tools/fonts/pixelify_letters.py on the new font, look at its B, then set LETTERS_REV');
});
