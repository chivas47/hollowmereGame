// 134b: every neighbour's babble voice, the soft blip under each syllable as their words type out (audio/babble.js);
// what they say is data/voices.js.
// Our own sound, made live from these numbers: never samples from another game (PROJECT_INSTRUCTIONS rule 1).
//   pitch    the voice's middle, in Hz (the children high, the deep voices low)
//   speed    letters typed a second (and so syllables: chatty Juno and Kit fast, Thorne and the Lamplighter slow)
//   wave     the timbre: sine soft and round, triangle clear, square reedy, sawtooth buzzy
//   range    how far a syllable wanders from the middle, in semitones (lively voices more, steady ones less)
//   vibrato  a little waver, for the old voices
// Each is distinct from every other (tests/babble.test.mjs): another wave, or a pitch or speed a step apart.
export const BABBLE_VOICES = {
  ines:   { pitch: 330, speed: 32, wave: 'triangle', range: 4 },
  bram:   { pitch: 180, speed: 28, wave: 'sawtooth', range: 3, vibrato: true },
  odile:  { pitch: 300, speed: 30, wave: 'square', range: 3 },
  tavi:   { pitch: 420, speed: 40, wave: 'triangle', range: 6 },
  wren:   { pitch: 360, speed: 38, wave: 'sine', range: 4 },
  corvin: { pitch: 150, speed: 30, wave: 'square', range: 2 },
  hob:    { pitch: 200, speed: 34, wave: 'sawtooth', range: 5 },
  maren:  { pitch: 340, speed: 36, wave: 'triangle', range: 3 },
  hale:   { pitch: 170, speed: 30, wave: 'sine', range: 3 },
  lio:    { pitch: 480, speed: 42, wave: 'square', range: 6 },
  pell:   { pitch: 380, speed: 34, wave: 'sine', range: 5 },
  juno:   { pitch: 440, speed: 44, wave: 'triangle', range: 5 },
  nell:   { pitch: 260, speed: 27, wave: 'triangle', range: 3, vibrato: true },
  rook:   { pitch: 190, speed: 30, wave: 'triangle', range: 4 },
  esme:   { pitch: 410, speed: 32, wave: 'sine', range: 6 },
  kit:    { pitch: 500, speed: 44, wave: 'sawtooth', range: 7 },
  garrow: { pitch: 160, speed: 26, wave: 'triangle', range: 2, vibrato: true },
  ysolde: { pitch: 350, speed: 33, wave: 'square', range: 4 },
  ferran: { pitch: 210, speed: 34, wave: 'sine', range: 3 },
  tamsin: { pitch: 320, speed: 38, wave: 'sawtooth', range: 4 },
  aurel:  { pitch: 175, speed: 32, wave: 'triangle', range: 3 },
  bryn:   { pitch: 390, speed: 38, wave: 'triangle', range: 4 },
  pip:    { pitch: 720, speed: 46, wave: 'triangle', range: 7 },
  aldous: { pitch: 230, speed: 28, wave: 'sine', range: 3, vibrato: true },
  hester: { pitch: 310, speed: 26, wave: 'sine', range: 4, vibrato: true },
  wilmot: { pitch: 195, speed: 27, wave: 'square', range: 2, vibrato: true },
  thorne: { pitch: 140, speed: 25, wave: 'sawtooth', range: 2 },
  sabine: { pitch: 300, speed: 33, wave: 'sine', range: 3 },
  emmet:  { pitch: 220, speed: 36, wave: 'square', range: 4 },
  lamp:   { pitch: 250, speed: 24, wave: 'sine', range: 5, vibrato: true },
};
// A voice for anyone without one (a visitor): middling in everything.
export const PLAIN_VOICE = { pitch: 280, speed: 34, wave: 'triangle', range: 4 };

// The Voices setting (the Sound menu): how loud the babble plays under the Effects volume. Soft by default (Nuno,
// December 2026): it plays at every talk, so full would tire.
export const VOICE_LEVELS = { full: 1, soft: 0.4, off: 0 };
export const VOICE_DEFAULT = 'soft';

export const BABBLE = {
  vol: 0.07,          // a blip at full
  blip: 0.06,         // seconds a syllable sounds
  pause: { ',': 0.14, ';': 0.16, ':': 0.16, '.': 0.3, '!': 0.3, '?': 0.32, '…': 0.36 },   // extra seconds after these
  ask: [3, 6],        // semitones the last two syllables before a question mark rise
  exclaim: { up: 2, louder: 1.25 },
  mood: { happy: { up: 2, speed: 1.08 }, glum: { up: -3, speed: 0.88 }, tired: { up: -2, speed: 0.8 } },   // 134i: tired, a mood for the day
  most: 80,           // syllables voiced at most; a longer speech types on in silence
};
