// Roadmap 464: what the music player (audio/music.js) lets sound, on a stand-in for the browser's audio: one tune at a
// time however slowly the files come, a generated tune only when its file failed, and no pile-up while asleep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emit } from '../src/core/events.js';
import { TRACKS } from '../src/data/musicTracks.js';

let clock = 0, notes = 0;
const playing = new Set();   // the buffers sounding
const param = () => ({ value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
const node = (more) => ({ gain: param(), frequency: param(), playbackRate: param(), Q: param(), connect() {}, disconnect() {}, start() {}, stop() {}, ...more });
class FakeContext {
  state = 'running'; sampleRate = 8; destination = {};
  get currentTime() { return clock; }
  createGain() { return node(); }
  createBiquadFilter() { return node(); }
  createOscillator() { return node({ start() { notes++; } }); }
  createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
  createBufferSource() { const n = node({ start() { if (n.buffer.file) playing.add(n.buffer.file); }, stop() { playing.delete(n.buffer.file); } }); return n; }
  async decodeAudioData(file) { return { file, duration: 10, length: 10, numberOfChannels: 1 }; }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
}
globalThis.window = { AudioContext: FakeContext };
const asked = {};   // file -> lets it arrive (true) or fail (false)
globalThis.fetch = (url) => new Promise((done, fail) => { const file = url.replace(/^.*assets\/audio\//, ''); asked[file] = (ok = true) => (ok ? done({ ok: true, arrayBuffer: async () => file }) : fail(new Error('offline'))); });
console.warn = () => {};

const { unlock, sleep, audio } = await import('../src/audio/engine.js');
const { tick, nowPlaying, level } = await import('../src/audio/music.js');
const track = (id) => TRACKS.find((t) => t.id === id);
const later = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const want = (id) => emit('music:play', { track: id && track(id), fade: 0 });
const arrives = async (id, ok) => { await later(); asked[track(id).file](ok); await later(5); tick(); };

test('while a file loads nothing stands in for it; it alone plays once it is here', async () => {
  want('farm_spring_01'); unlock(); tick();
  assert.equal(nowPlaying(), null); assert.equal(notes, 0, 'no generated tune');
  await arrives('farm_spring_01');
  assert.deepEqual(nowPlaying(), { id: 'farm_spring_01', kind: 'file' }); assert.equal(notes, 0);
});

test('a change leaves one tune, also when the file wanted comes after the next change', async () => {
  want('beach_01'); await later(400);
  assert.equal(playing.size, 0, 'the old one has gone');
  want('forest_01'); await arrives('beach_01');
  assert.equal(nowPlaying(), null, 'too late: not wanted any more');
  await arrives('forest_01'); await later(400);
  assert.deepEqual([...playing], [track('forest_01').file]); assert.equal(notes, 0);
});

test('a file that failed: its generated tune, which it keeps', async () => {
  want('desert_01'); await arrives('desert_01', false);
  assert.deepEqual(nowPlaying(), { id: 'desert_01', kind: 'gen' }); assert.ok(notes > 0);
});

test('loops are counted by the audio clock', async () => {
  const { on } = await import('../src/core/events.js'); const looped = []; on('music:looped', (id) => looped.push(id));
  want('forest_01'); tick(); clock += 9; tick(); assert.deepEqual(looped, []);
  clock += 2; tick(); tick(); assert.deepEqual(looped, ['forest_01']);
});

test('asleep, nothing is asked of the audio; awake, it catches up with what is wanted', async () => {
  sleep(true); assert.equal(audio(), null);
  want('beach_01'); tick(); assert.equal(nowPlaying().id, 'forest_01');
  sleep(false); tick(); assert.equal(nowPlaying().id, 'beach_01');
});

test('a stinger still loading is left out; one whose file failed is heard; a second takes the place of the first', async () => {
  const n = notes; emit('music:sting', { track: track('sting_victory') }); assert.equal(notes, n);
  await arrives('sting_victory', false); await arrives('sting_discovery');
  emit('music:sting', { track: track('sting_victory') }); assert.ok(notes > n);
  emit('music:sting', { track: track('sting_discovery') }); tick();
  assert.ok(playing.has(track('sting_discovery').file)); assert.equal(nowPlaying().id, 'beach_01');
});

test('a scene\'s music is fetched as audio opens, once, and plays when the scene begins', async () => {
  asked[track('story_01').file](); await later(5); delete asked[track('story_01').file];
  want('story_01'); await later(5); tick();
  assert.equal(nowPlaying().id, 'story_01'); assert.equal(asked[track('story_01').file], undefined, 'not asked for again');
});

// Roadmap 465
test('rain and night hush a place\'s music out of doors, and nothing else', () => {
  const S = (o) => ({ map: 'farm', weather: 'sun', time: 600, ...o }), k = (id, o, title = false) => level(track(id), S(o), title), day = k('farm_spring_01', {});
  assert.ok(k('farm_spring_01', { weather: 'storm' }) < day); assert.ok(k('farm_spring_01', { time: 22 * 60 }) < day);
  const wild = { weather: 'storm', time: 22 * 60 };
  assert.equal(k('menu_01', wild, true), k('menu_01', {}, true), 'the title');
  for (const [id, map] of [['story_01', 'farm'], ['combat_01', 'farm'], ['festival_01', 'village'], ['hollow_upper_01', 'mine'], ['house_01', 'house']]) assert.equal(k(id, { ...wild, map }), k(id, { map }), id);
  assert.equal(k('farm_rain_01', { weather: 'rain' }), day, 'made for the rain'); assert.equal(k('farm_night_01', { time: 22 * 60 }), day, 'made for the night');
});

test('one sound asked for twice in a moment plays once', async () => {
  const { stats } = await import('../src/audio/engine.js'); await import('../src/audio/sfx.js');
  clock += 1; const n = stats.sfx; emit('sfx', 'door'); emit('sfx', 'door'); emit('sfx', 'coin'); assert.equal(stats.sfx, n + 2);
  clock += 0.1; emit('sfx', 'door'); assert.equal(stats.sfx, n + 3);
});
