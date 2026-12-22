#!/usr/bin/env node
// Builds the published site into dist/site: the same game with its ~500 modules joined into a few minified files,
// which is most of what a phone waits for. Only publishing uses it (.github/workflows/pages.yml): the repo itself
// still runs as it is from any static server, and nothing built is committed.
//
//   npm ci --prefix tools/build && node tools/build/build.mjs
//   node tools/build/smoke.mjs                        plays the built site in Chromium
//   node tools/release.mjs --site dist/site           the itch.io zip of it
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT, ENTRY, MODULES_FILE, PRECACHE_FILE, precacheFiles, withPreload } from '../preload.mjs';

const OUT = join(ROOT, 'dist', 'site');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const write = (f, text) => { mkdirSync(dirname(join(OUT, f)), { recursive: true }); writeFileSync(join(OUT, f), text); };
// Replaces exactly one place, so a change to index.html that this no longer fits stops the build.
function swap(text, from, to) {
  if (text.split(from).length !== 2) throw new Error(`index.html: expected "${from}" once`);
  return text.replace(from, () => to);
}

rmSync(OUT, { recursive: true, force: true });

// Joined, there is no list of modules to ask for: import('./main.js') is one file.
const noModuleList = { name: 'no-module-list', setup: (b) => b.onLoad({ filter: /[\\/]modules\.js$/ },
  ({ path }) => (path === resolve(ROOT, MODULES_FILE) ? { contents: 'export const GAME_MODULES = [];' } : undefined)) };
const { metafile } = await build({
  absWorkingDir: ROOT, entryPoints: [ENTRY], outdir: join(OUT, 'src'), entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]',
  bundle: true, splitting: true, format: 'esm', minify: true, sourcemap: 'linked', target: ['es2022', 'safari16'],
  metafile: true, plugins: [noModuleList], logLevel: 'warning',
  logOverride: { 'duplicate-object-key': 'error' },   // the later entry silently replaces the earlier: always a mistake in data
});
const outputs = Object.entries(metafile.outputs).map(([f, o]) => [relative(OUT, resolve(ROOT, f)).split('\\').join('/'), o]);
const scripts = outputs.filter(([f]) => f.endsWith('.js')).map(([f]) => f);
const [entry, boot] = outputs.find(([, o]) => o.entryPoint === ENTRY);
const early = boot.imports.filter((i) => i.kind === 'import-statement').map((i) => `src/${basename(i.path)}`);

const css = (await transform(read('styles.css'), { loader: 'css', minify: true })).code;
const cssTag = createHash('sha256').update(css).digest('hex').slice(0, 8);
let html = withPreload(read('index.html'), early);
html = swap(html, `src="${ENTRY}"`, `src="${entry}"`);
html = swap(html, 'href="styles.css"', `href="styles.css?v=${cssTag}"`);   // sw.js ignores the query

write('index.html', html);
write('styles.css', css);
for (const f of ['manifest.webmanifest', 'sw.js']) write(f, read(f));
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true, filter: (f) => !f.endsWith('.md') });
const kept = [...precacheFiles().filter((f) => !f.startsWith('src/')), ...scripts];
write(PRECACHE_FILE, `${JSON.stringify(kept, null, 1)}\n`);

const kb = (f) => Math.round(gzipSync(readFileSync(join(OUT, f))).length / 1024);
console.log(`dist/site: ${scripts.length} scripts, ${scripts.reduce((n, f) => n + kb(f), 0)} KB gzipped (${scripts.map((f) => `${basename(f)} ${kb(f)}`).join(', ')}); ${readdirSync(join(OUT, 'assets', 'sprites')).length} sprites; ${kept.length} files kept on the device`);
