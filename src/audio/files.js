// v317 (roadmap 109): the game's sound files (data/audio.js, data/musicTracks.js, assets/audio/). Each file is fetched
// and decoded once, after the first key press or tap opens audio (browsers block it before). Until a file is ready,
// or if it is missing or cannot be decoded, the caller plays its generated sound instead, so the game never goes silent.
// v342 (roadmap 119): an entry can list several files (a pool); each play draws a loaded one at random, never the one
// it played last time while there is another.
// 464: music is not swapped halfway: it waits for its file (fileState), and its generated tune plays only if the file
// failed. A file that failed is asked for again RETRY seconds later, so one bad moment of signal does not last the day.
import { AUDIO_DIR, ALL_AUDIO, filesOf } from '../data/audio.js';
import { audio, playBuffer, stats } from './engine.js';

const buffers = {};   // file -> AudioBuffer, or false when it failed
const loading = {};
const failedAt = {};
const RETRY = 30;   // seconds
// 312: a decoded sound is held uncompressed, about 20 MB a minute: a year of farm music alone came to 200 MB and none of
// it was ever let go, which is how a phone comes to stutter and then reload the page. Past KEEP bytes the sounds unplayed
// longest go; one that is playing keeps its own buffer until it stops, and one wanted again is fetched again (from the
// device: sw.js). KEEP holds a farm's longest day and night tunes with its rain, so a day never drops what it needs.
// Only music and beds are counted: every short sound together is a few MB and stays, so a press never waits for one.
export const KEEP = 130e6;
const LONG = 1e6;
const held = new Map();   // file -> bytes, played longest ago first
const bytesOf = (b) => b.length * b.numberOfChannels * 4;
// The files to let go of to come back under most bytes (pure, for tests): never the newest, however big.
export function surplus(sizes, most = KEEP) {
  let sum = 0; for (const n of sizes.values()) sum += n;
  const out = [];
  for (const [file, n] of sizes) { if (sum <= most || out.length === sizes.size - 1) break; sum -= n; out.push(file); }
  return out;
}
function touch(file) {
  if (held.has(file)) { const n = held.get(file); held.delete(file); held.set(file, n); }
}
function hold(file, buffer) {
  buffers[file] = buffer;
  if (bytesOf(buffer) < LONG) return;
  held.set(file, bytesOf(buffer));
  for (const f of surplus(held)) { held.delete(f); delete buffers[f]; delete loading[f]; }
}
const last = new WeakMap();   // entry -> the file it played last
stats.files = 0;      // sounds played from files, for tests
stats.fileFails = 0;

async function bytes(file) {
  const res = await fetch(AUDIO_DIR + file);
  if (!res.ok) throw new Error(res.status);
  return res.arrayBuffer();
}

async function load(file) {
  const a = audio();
  if (!a || loading[file]) return;
  loading[file] = true;
  try {
    const early = await warmed[file]; delete warmed[file];
    hold(file, await a.ctx.decodeAudioData(early || await bytes(file)));
  } catch (e) {
    buffers[file] = false; failedAt[file] = Date.now(); stats.fileFails++;
    console.warn(`Sound file ${file} could not load; using its generated sound.`);   // a warning, not an error
  }
}

// The file to play from a pool (pure, for tests): any of the ready ones, avoiding the last when there is a choice.
export function drawFile(files, ready, lastFile, rand = Math.random) {
  const ok = files.filter(ready);
  if (!ok.length) return null;
  const pool = ok.length > 1 ? ok.filter((f) => f !== lastFile) : ok;
  return pool[Math.floor(rand() * pool.length) % pool.length];
}

// Starts loading an entry's files; returns whether at least one is ready.
export function ready(entry) {
  const files = filesOf(entry);
  for (const f of files) {
    if (buffers[f] === false && Date.now() - failedAt[f] > RETRY * 1000) { failedAt[f] = Infinity; delete loading[f]; }   // still 'failed' until it is here
    if (!buffers[f]) load(f);
  }
  return files.some((f) => buffers[f]);
}

// 464: 'ready' (a file can play now), 'loading' (one is on its way) or 'failed' (none will come: use the generator).
export function fileState(entry) {
  if (ready(entry)) return 'ready';
  return filesOf(entry).some((f) => buffers[f] === undefined) ? 'loading' : 'failed';
}

// 464: fetches an entry's files without decoding them, so music that must start on the moment, a scene's or a fight's,
// does not wait for the network, and takes only its file's size in memory until it plays.
const warmed = {};   // file -> its bytes, on their way; null when that failed (load then asks itself)
export function warm(entry) {
  for (const f of filesOf(entry)) if (buffers[f] === undefined && !loading[f]) warmed[f] ??= bytes(f).catch(() => null);
}

// The decoded buffer of an entry: one drawn from its pool (null while none has loaded, or all failed).
export function bufferOf(entry) {
  if (!ready(entry)) return null;
  const file = drawFile(filesOf(entry), (f) => !!buffers[f], last.get(entry));
  last.set(entry, file); touch(file);
  return buffers[file];
}

// Plays an entry's file. vol multiplies its gain; vary shifts the pitch a little. Returns { src, gain, buffer } or
// null when there is no file to play (the caller then plays the generated sound).
export function playFile(entry, { bus = entry?.bus || 'sfx', vol = 1, at = 0, loop = entry?.loop || false, to = null } = {}) {
  const b = bufferOf(entry);
  if (!b) return null;
  const rate = entry.vary ? 1 + (Math.random() * 2 - 1) * entry.vary : 1;
  stats.files++;
  const p = playBuffer(b, { bus, vol: (entry.gain ?? 1) * vol, rate, loop, at, to, loopStart: entry.loopStart, loopEnd: entry.loopEnd });
  return p && { ...p, buffer: b };
}

// Once audio is open: load the short sounds at once, so the first press already plays its file. Music and beds load
// when first needed (they are the big files).
let started = false;
const timer = setInterval(() => {
  if (started || !audio()) return;
  started = true; clearInterval(timer);
  for (const group of [ALL_AUDIO.sfx, ALL_AUDIO.calls, ALL_AUDIO.footsteps]) for (const e of Object.values(group)) ready(e);
}, 250);
timer.unref?.();   // in Node (the tests) the timer must not keep the process alive
