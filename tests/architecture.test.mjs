// 371: which folder may import which, and no two files that import each other, however far round. Broken, a file can no
// longer be loaded, tested or changed on its own, and what a loop holds may not be there yet when it is first read.
// docs/ARCHITECTURE.md (Who may import whom) has the reasons and the ways out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { importsOf } from '../tools/preload.mjs';

// A folder may import itself and these. '*': the files at the top of src/ (boot.js, main.js, modules.js), which may import
// anything and which nothing else imports.
const MAY = {
  core: ['data'],
  data: [],   // and the core files named below
  render: ['core', 'data'],
  audio: ['core', 'data'],
  systems: ['core', 'data', 'render'],
  ui: ['core', 'data', 'render', 'systems', 'audio'],
  '*': ['core', 'data', 'render', 'systems', 'audio', 'ui'],
};
// The core files data may read: constants, words for keys and gold. None of them holds the game's state.
const CORE_FOR_DATA = ['src/core/constants.js', 'src/core/controls.js', 'src/core/format.js'];
// Imports that broke the rules when this test was written. Take one out when it is mended; do not add to them.
const EXCEPTIONS = [
  'src/audio/ambience.js > src/systems/ambienceDirector.js',
  'src/audio/footsteps.js > src/systems/world.js',
  'src/audio/music.js > src/render/pixel.js',
  'src/render/arcade.js > src/systems/arcade.js',
  'src/render/gearArt.js > src/systems/clothing.js',
  'src/render/gearArt.js > src/systems/gear.js',
  'src/render/renderer.js > src/systems/castshadows.js',
  'src/render/renderer.js > src/systems/elders.js',
  'src/render/renderer.js > src/systems/world.js',
  'src/render/sway.js > src/systems/wind.js',
  'src/render/weatherwear.js > src/systems/wardrobe.js',
];

const root = new URL('../', import.meta.url);
const folder = (f) => (f.split('/').length > 2 ? f.split('/')[1] : '*');
const files = readdirSync(new URL('src/', root), { recursive: true }).map((f) => `src/${f.replaceAll('\\', '/')}`).filter((f) => f.endsWith('.js'));
const graph = new Map(files.map((f) => [f, importsOf(readFileSync(new URL(f, root), 'utf8')).map((s) => posix.join(posix.dirname(f), s))]));

const allowed = (from, to) => {
  const a = folder(from), b = folder(to);
  return a === b || !!MAY[a]?.includes(b) || (a === 'data' && CORE_FOR_DATA.includes(to));
};
const breaches = (g) => [...g].flatMap(([from, list]) => list.filter((to) => !allowed(from, to)).map((to) => `${from} > ${to}`));
// The loops of a graph, each as the files round it: a > b > a.
function loops(g) {
  const done = new Set(), found = [];
  const walk = (f, path) => {
    if (path.includes(f)) { found.push([...path.slice(path.indexOf(f)), f].join(' > ')); return; }
    if (done.has(f)) return;
    for (const to of g.get(f) || []) walk(to, [...path, f]);
    done.add(f);
  };
  for (const f of g.keys()) walk(f, []);
  return found;
}

test('every folder is known, and every import is of a file that exists', () => {
  for (const f of files) assert.ok(MAY[folder(f)], `${f}: a new folder needs its rule in MAY`);
  for (const [f, list] of graph) for (const to of list) assert.ok(graph.has(to), `${f} imports ${to}`);
  assert.ok(files.length > 500 && [...graph.values()].flat().length > 2000, 'the imports were read');
});

test('a file imports only from the folders its own may use', () => {
  const now = breaches(graph);
  assert.deepEqual(now.filter((b) => !EXCEPTIONS.includes(b)), [], 'see Who may import whom in docs/ARCHITECTURE.md');
  assert.deepEqual(EXCEPTIONS.filter((e) => !now.includes(e)), [], 'mended: take these out of EXCEPTIONS');
});

test('no files import each other in a loop', () => {
  assert.deepEqual(loops(graph), [], 'see Who may import whom in docs/ARCHITECTURE.md');
});

test('the checks catch what they are for', () => {
  const g = (o) => new Map(Object.entries(o));
  assert.deepEqual(breaches(g({ 'src/core/state.js': ['src/systems/said.js', 'src/data/npcs.js'], 'src/data/maps.js': ['src/core/constants.js', 'src/core/game.js'], 'src/systems/mine.js': ['src/audio/sfx.js', 'src/ui/bag.js', 'src/main.js'] })),
    ['src/core/state.js > src/systems/said.js', 'src/data/maps.js > src/core/game.js', 'src/systems/mine.js > src/audio/sfx.js', 'src/systems/mine.js > src/ui/bag.js', 'src/systems/mine.js > src/main.js']);
  assert.deepEqual(loops(g({ a: ['b', 'd'], b: ['c'], c: ['a'], d: ['c'] })), ['a > b > c > a']);
  assert.deepEqual(loops(g({ a: ['b', 'c'], b: ['c'], c: [] })), []);
});
