// 239: every system has a test that loads it by name. A new file in systems/ comes with one (CLAUDE.md, the feature loop).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const THROUGH = { 'setPieces.js': 'tests/set-pieces.test.mjs builds whole mine floors with it' };   // tested through another file, and how

test('every file in systems/ is loaded by a test of its own', () => {
  const here = new URL('.', import.meta.url), all = readdirSync(here).filter((f) => f.endsWith('.test.mjs')).map((f) => readFileSync(new URL(f, here), 'utf8')).join('\n');
  const none = readdirSync(new URL('../src/systems/', here)).filter((f) => f.endsWith('.js') && !THROUGH[f] && !new RegExp(`(from|import|import\\() ?'\\.\\./src/systems/${f.replace('.', '\\.')}'`).test(all));
  assert.deepEqual(none, []);
});
