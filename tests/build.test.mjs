// Publishing (tools/build/): the repo must keep running without it. The built site itself is played in CI
// (tools/build/smoke.mjs, .github/workflows/pages.yml).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, withPreload } from '../tools/preload.mjs';

test('the game imports only its own files, so it runs unbuilt from any static server', () => {
  for (const f of readdirSync(join(ROOT, 'src'), { recursive: true }).filter((n) => n.endsWith('.js'))) {
    const bare = readFileSync(join(ROOT, 'src', f), 'utf8').match(/^\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?['"](?!\.{1,2}\/)[^'"]+['"]/m);
    assert.equal(bare, null, `${f}: ${bare?.[0]}`);
  }
});

test('the published page preloads the joined files it is given', () => {
  const html = withPreload(readFileSync(join(ROOT, 'index.html'), 'utf8'), ['src/chunk-1.js']);
  assert.deepEqual(html.match(/rel="modulepreload" href="[^"]+"/g), ['rel="modulepreload" href="src/chunk-1.js"']);
});
