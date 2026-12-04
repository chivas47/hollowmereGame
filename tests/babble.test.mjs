// 134b: talking out loud. Every neighbour has a babble voice of their own; a line sounds one soft blip a syllable as
// it types, rising at a question, pausing at commas and full stops, brighter when happy and lower when glum, and the
// same line always sounds the same. The Voices setting is soft unless chosen otherwise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NPCS } from '../src/data/npcs.js';
import { BABBLE_VOICES as VOICES, VOICE_LEVELS, BABBLE } from '../src/data/babble.js';
import { timeline, babble, voiceOf, speak } from '../src/audio/babble.js';
import { readSettings } from '../src/audio/mixer.js';

const freqs = (text, id, mood) => babble(text, voiceOf(id), mood).map((b) => b.freq);
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

test('every neighbour has a voice, and no two sound alike', () => {
  for (const def of NPCS) assert.ok(VOICES[def.id], `${def.id} has a voice`);
  const ids = Object.keys(VOICES);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = VOICES[ids[i]], b = VOICES[ids[j]];
    const apart = a.wave !== b.wave || Math.max(a.pitch, b.pitch) / Math.min(a.pitch, b.pitch) >= 1.06 || Math.max(a.speed, b.speed) / Math.min(a.speed, b.speed) >= 1.1;
    assert.ok(apart, `${ids[i]} and ${ids[j]} sound the same`);
  }
  const child = NPCS.find((d) => d.pal.small);
  assert.ok(Object.values(VOICES).every((v) => v === VOICES[child.id] || v.pitch < VOICES[child.id].pitch), 'the child is the highest voice');
});

test('a blip for each syllable, as its word begins or its vowel appears', () => {
  const v = voiceOf('juno');
  assert.equal(babble('Hello there.', v).length, 4, 'hel-lo the-re: one blip a vowel group');
  assert.equal(babble('Hm.', v).length, 1, 'a word with no vowel still sounds');
  assert.equal(babble('', v).length, 0);
  const t = timeline('Hello there.', v), b = babble('Hello there.', v);
  assert.equal(b[0].at, 0, 'the first word sounds as it begins');
  assert.equal(b[2].at, t[6], '"there" sounds as its first letter appears');
  const long = 'la '.repeat(200);
  assert.equal(babble(long, v).length, BABBLE.most, 'a long speech types on in silence after a while');
});

test('the words keep the voice\'s pace, with a breath after commas and full stops', () => {
  const v = voiceOf('hester');
  const plain = timeline('ab cd', v), comma = timeline('ab, cd', v);
  assert.equal(plain.length, 6, 'a time for every letter, and the end');
  for (let i = 1; i < plain.length; i++) assert.ok(plain[i] > plain[i - 1]);
  assert.ok(Math.abs(plain[1] - 1 / v.speed) < 1e-9);
  assert.ok(comma[3] - comma[2] > plain[2] - plain[1] + 0.1, 'a pause after the comma');
  assert.ok(timeline('Hi.', voiceOf('juno')).at(-1) < timeline('Hi.', voiceOf('thorne')).at(-1), 'Juno talks faster than Thorne');
});

test('a question rises at its end; a glad line is higher than a glum one', () => {
  const asked = freqs('Are you well?', 'wren'), told = freqs('Are you well.', 'wren');
  assert.ok(asked.at(-1) > told.at(-1) * 1.3, 'the last syllable of a question goes up');
  assert.ok(asked.at(-1) > asked[0], 'and ends above where it began');
  assert.ok(avg(freqs('Thank you, that is kind.', 'bram', 'happy')) > avg(freqs('Thank you, that is kind.', 'bram', 'glum')));
  assert.ok(timeline('Thank you.', voiceOf('bram'), 'glum').at(-1) > timeline('Thank you.', voiceOf('bram')).at(-1), 'glum is slower');
  assert.ok(avg(freqs('What a day.', 'pip')) > avg(freqs('What a day.', 'garrow')) * 2, 'a child is high, Garrow deep');
});

test('the same line always sounds the same', () => {
  assert.deepEqual(babble('Morning! Fine weather for it.', voiceOf('kit')), babble('Morning! Fine weather for it.', voiceOf('kit')));
  assert.notDeepEqual(freqs('Morning.', 'kit'), freqs('Evening.', 'kit'), 'different words, a different tune');
});

test('the Voices setting: soft by default, full and off kept, anything else soft', () => {
  assert.equal(readSettings({}).voices, 'soft');
  assert.equal(readSettings({ voices: 'full' }).voices, 'full');
  assert.equal(readSettings({ voices: 'off' }).voices, 'off');
  assert.equal(readSettings({ voices: 'loud' }).voices, 'soft');
  assert.ok(VOICE_LEVELS.full > VOICE_LEVELS.soft && VOICE_LEVELS.soft > VOICE_LEVELS.off && VOICE_LEVELS.off === 0);
});

test('speaking with no sound open is quiet, and can still be stopped', () => {
  const s = speak('juno', 'Post!');
  assert.doesNotThrow(() => s.stop());
});
