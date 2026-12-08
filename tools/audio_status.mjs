// Which sound files are still the game's generated placeholders (tools/render_audio.mjs) and which are someone's
// finished work. assets/audio/placeholders.json holds a fingerprint (SHA-1) of every file the recorder wrote; a file
// that no longer matches its fingerprint has been replaced. Used by tools/audio_list.mjs and render_audio.mjs.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DIR = join(ROOT, 'assets/audio');
export const MANIFEST = join(DIR, 'placeholders.json');

export const hashOf = (path) => createHash('sha1').update(readFileSync(path)).digest('hex');
export const readManifest = () => (existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {});
export function writeManifest(m) {
  const sorted = Object.fromEntries(Object.keys(m).sort().map((k) => [k, m[k]]));
  writeFileSync(MANIFEST, JSON.stringify(sorted, null, 1) + '\n');
}

// 'missing' (no file), 'placeholder' (the file the recorder wrote) or 'replaced' (anything else: finished work).
export function classify(exists, hash, placeholderHash) {
  if (!exists) return 'missing';
  return hash && hash === placeholderHash ? 'placeholder' : 'replaced';
}
export function statusOf(file, manifest = readManifest()) {
  const path = join(DIR, file), exists = existsSync(path);
  return classify(exists, exists && manifest[file] ? hashOf(path) : null, manifest[file]);
}
