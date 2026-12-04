// 134b: talking out loud. As a neighbour's words type out, each syllable sounds a soft blip in their own voice
// (data/babble.js): a pitch, a pace, a timbre, wandering a little from syllable to syllable, rising at a question,
// pausing at commas and full stops, brighter when happy and lower when glum. The pitches come from the letters, so
// the same line always sounds the same. timeline() and babble() are pure (for the tests and the typing in
// ui/talkbox.js); speak() plays one, on the Effects bus at the Voices setting, and can be stopped mid-word.
import { audio, tone, settings } from './engine.js';
import { BABBLE_VOICES, PLAIN_VOICE, VOICE_LEVELS, BABBLE } from '../data/babble.js';

export const voiceOf = (id) => BABBLE_VOICES[id] || PLAIN_VOICE;
const moodOf = (mood) => BABBLE.mood[mood] || { up: 0, speed: 1 };

// When each letter of the text appears, in seconds from the start: the voice's pace, slower or quicker by mood,
// with a breath after punctuation.
export function timeline(text, voice, mood = null) {
  const per = 1 / (voice.speed * moodOf(mood).speed), out = [];
  let t = 0;
  for (const ch of text) { out.push(t); t += per + (BABBLE.pause[ch] || 0); }
  out.push(t);   // the end
  return out;
}

const VOWEL = /[aeiouyàáâäèéêëìíîïòóôöùúûü]/i, LETTER = /[\p{L}\p{N}]/u;
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; };

// The blips of a speech: { at (s), freq (Hz), dur, vol (0 to 1, before the setting), slide (Hz) }. One per syllable
// (a run of vowels in a word; a word without one, like "hm", is one), the first as its word begins, the rest as their
// vowel appears. The last two syllables before a question mark rise; a sentence ending in "!" is higher and louder.
export function babble(text, voice, mood = null) {
  const chars = [...text], times = timeline(text, voice, mood), m = moodOf(mood), syl = [];
  for (let i = 0; i < chars.length;) {
    if (!LETTER.test(chars[i])) { i++; continue; }
    let j = i;
    while (j < chars.length && LETTER.test(chars[j])) j++;
    const starts = [];
    for (let k = i; k < j; k++) if (VOWEL.test(chars[k]) && !(k > i && VOWEL.test(chars[k - 1]))) starts.push(k);
    if (!starts.length || starts[0] !== i) starts[0] = i;   // the word's first syllable sounds as it begins
    for (const k of starts) syl.push(k);
    i = j;
  }
  const out = syl.slice(0, BABBLE.most).map((i, n) => {
    const k = hash(chars.slice(Math.max(0, i - 2), i + 3).join('') + n) % 1000 / 1000;   // this syllable's place in the range
    return { at: times[i], i, semis: (k * 2 - 1) * voice.range + m.up, vol: 1 };
  });
  let from = -1;
  chars.forEach((ch, at) => {
    if (!/[.!?…]/.test(ch)) return;
    const sentence = out.filter((b) => b.i > from && b.i < at);
    from = at;
    if (ch === '?') sentence.slice(-2).reverse().forEach((b, j) => { b.semis = Math.max(b.semis, 0) + BABBLE.ask[1 - j]; });
    if (ch === '!') sentence.forEach((b) => { b.semis += BABBLE.exclaim.up; b.vol = BABBLE.exclaim.louder; });
  });
  return out.map((b, n) => {
    const freq = voice.pitch * 2 ** (b.semis / 12);
    return { at: b.at, freq, dur: BABBLE.blip, vol: b.vol, slide: voice.vibrato ? freq * (n % 2 ? 0.96 : 1.04) : freq * 0.92 };
  });
}

// Plays a speech in a neighbour's voice. Returns { stop() }: stopping fades out every blip not yet played.
export function speak(id, text, mood = null) {
  const level = VOICE_LEVELS[settings.voices] ?? 0, a = audio();
  if (!a || !level) return { stop() {} };
  const out = a.ctx.createGain(); out.gain.value = 1; out.connect(a.sfx);
  const voice = voiceOf(id);
  for (const b of babble(text, voice, mood)) {
    tone({ freq: b.freq, slide: b.slide, dur: b.dur, type: voice.wave, vol: BABBLE.vol * level * b.vol, at: b.at, to: out });
  }
  return {
    stop() {
      try { out.gain.setTargetAtTime(0, a.ctx.currentTime, 0.02); setTimeout(() => out.disconnect(), 200); } catch (e) { /* already gone */ }
    },
  };
}
