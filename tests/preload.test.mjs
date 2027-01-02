// The module preload lists (tools/preload.mjs): index.html preloads the title's modules and src/modules.js lists
// the game's, so a first visit fetches them all at once. A stale list loads slower or misses a module, so it fails
// here; run node tools/preload.mjs after adding, removing or renaming a module or changing its imports.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, MODULES_FILE, importsOf, moduleGraph, PRECACHE_FILE, titleModules, gameModules, withPreload, modulesFile, precacheFile } from '../tools/preload.mjs';

test('index.html preloads the title modules as they are now (run node tools/preload.mjs)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.equal(withPreload(html), html);
});

test('src/modules.js lists the game modules as they are now (run node tools/preload.mjs)', () => {
  assert.ok(readFileSync(join(ROOT, MODULES_FILE), 'utf8') === modulesFile(), 'src/modules.js is out of date: run node tools/preload.mjs');   // 466: not assert.equal, which takes minutes to print the difference
});

test('precache.json lists the files to keep on the device as they are now (run node tools/preload.mjs)', () => {
  assert.ok(readFileSync(join(ROOT, PRECACHE_FILE), 'utf8') === precacheFile(), 'precache.json is out of date: run node tools/preload.mjs');
  const list = JSON.parse(precacheFile());
  for (const f of ['index.html', 'styles.css', 'src/boot.js', 'src/main.js', 'assets/sprites/monsters.png']) assert.ok(list.includes(f), f);
  assert.ok(!list.some((f) => f.startsWith('assets/audio/')), 'sounds are kept once played, not fetched ahead');
});

test('the title loads before the game from a handful of light modules', () => {
  const title = titleModules();
  // The title shows before the game has loaded only while ui/titleScreen.js imports light modules. An import of a
  // screen, the menu or game data pulls in hundreds of modules and the bare page shows again while they load.
  assert.ok(title.length <= 20, `boot.js loads ${title.length} modules before the title: ${title.join(', ')}`);
  assert.ok(!title.includes('src/main.js'), 'the game must load behind the title (import() in boot.js), not before it');
  assert.ok(gameModules().includes('src/main.js'));
});

test('every module the game loads is in one of the two lists, once', () => {
  const all = moduleGraph(), listed = [...titleModules(), ...gameModules()];
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual([...listed].sort(), [...all].sort());
});

test('imports are found in every form the code uses, and not in comments', () => {
  const src = `import { a,
    b } from './multi.js';
  import './side.js';
  export { c } from '../re.js';
  import * as d from "./star.js";
  // import { x } from './commented.js';
  /* import './blocked.js'; */
  const e = 'url: http://x.com/a.js';
  import('./later.js').then(() => {});
  import { f } from 'node:fs';`;
  assert.deepEqual(importsOf(src), ['./multi.js', '../re.js', './star.js', './side.js', './later.js']);
  assert.deepEqual(importsOf(src, { dynamic: false }), ['./multi.js', '../re.js', './star.js', './side.js']);
});
