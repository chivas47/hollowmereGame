// v233: playing on itch.io. The game knows when it runs there, and the release zip holds the game and nothing else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { isItchHost, onItch } from '../src/core/host.js';
import { releaseFiles, checkRelease, zip, MAX_FILES } from '../tools/release.mjs';

test('itch.io is recognised from its player host or the page that embeds the game', () => {
  assert.equal(isItchHost('html-classic.itch.zone'), true);
  assert.equal(isItchHost('html.itch.zone'), true);
  assert.equal(isItchHost('localhost', 'https://nuno.itch.io/hollowmere-farm'), true);
  assert.equal(isItchHost('chivas47.github.io'), false);
  assert.equal(isItchHost('notitch.zone'), false);
  assert.equal(isItchHost('localhost', 'not a url'), false);
  assert.equal(onItch, false);   // no page in Node
});

// 428: the zip is of the built site, which the Site workflow builds, plays and zips against itch's limits. Here: what is
// picked from one, and what is turned away.
test('the release zip holds the built game, with index.html at the root, and not its maps, notes or anything else', () => {
  const site = mkdtempSync(join(tmpdir(), 'site-')), made = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'precache.json', 'src/boot-A1.js', 'src/main-B2.js', 'assets/sprites/a.png', 'assets/fonts/OFL.txt'];
  try {
    for (const f of [...made, 'src/main-B2.js.map', 'assets/audio/README.md', 'assets/audio/placeholders.json', 'docs/x.md']) { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), 'x'); }
    assert.deepEqual(releaseFiles(site), [...made].sort());
    assert.deepEqual(checkRelease(releaseFiles(site), 1), []);
  } finally { rmSync(site, { recursive: true }); }
});

test('a zip itch would reject, or one of the source, is not written', () => {
  assert.match(checkRelease(['src/main.js'], 1)[0], /index\.html/);
  assert.match(checkRelease(['index.html', ...Array(MAX_FILES).fill('x')], 1)[0], /over itch/);
  assert.match(checkRelease(['index.html'], 501 * 1024 * 1024)[0], /over itch/);
  assert.match(checkRelease(['index.html', 'src/modules.js'], 1)[0], /not the built site/);
});

test('the zip writer stores each file so it unpacks to the same bytes', () => {
  const data = Buffer.from('hello farm '.repeat(50));
  const z = zip([{ name: 'a/b.txt', data }]);
  assert.equal(z.readUInt32LE(0), 0x04034b50);
  const nameLen = z.readUInt16LE(26), size = z.readUInt32LE(18);
  assert.equal(z.subarray(30, 30 + nameLen).toString(), 'a/b.txt');
  assert.deepEqual(inflateRawSync(z.subarray(30 + nameLen, 30 + nameLen + size)), data);
  assert.equal(z.readUInt32LE(z.length - 22), 0x06054b50);
});
