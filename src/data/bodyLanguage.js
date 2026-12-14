// 134f: body language (systems/bodyLanguage.js draws it, render/bodyLanguage.js the poses). Looks only, nothing saved.
//
// Idles: what a neighbour does now and then while standing still (not mid-chat, not busy with a doing's prop).
//   look     glances one way, then the other
//   stretch  both arms up beside the head (mornings only, `hours`)
//   yawn     the mouth open and the eyes shut (late only, or any hour when tired)
//   watch    a glance at a pocket watch
//   scratch  a hand up to the head, thinking
//   rock     up on the toes and back down, twice
//   shiver   the shoulders shaking (`when` cold: a cold hour out of doors)
//   stamp    stamping the feet warm (`when` snow, out of doors)
//   fan      fanning the face with a hand (`when` hot: a sunny summer afternoon out of doors)
//   whistle  180h: lips pursed, a note or two drifting up
//   tap      180h: a foot tapping, waiting
// every: [min, max] seconds between idles. dur: seconds an idle lasts. hours: [from, to) clock hours it can happen.
export const IDLE = {
  every: [6, 14],
  kinds: {
    look:    { dur: 1.8 },
    stretch: { dur: 1.8, hours: [6, 10] },
    yawn:    { dur: 1.6, hours: [21, 26] },
    watch:   { dur: 1.8 },
    scratch: { dur: 1.4 },
    rock:    { dur: 1.2 },
    shiver:  { dur: 1.3, when: 'cold' },
    stamp:   { dur: 1.4, when: 'snow' },
    fan:     { dur: 1.6, when: 'hot' },
    whistle: { dur: 2.2 },
    tap:     { dur: 1.6 },
  },
};
// Everyone looks round, stretches in the morning, yawns at night, scratches their head and rocks on their heels now
// and then, and feels the weather. Weights: how often each comes up for everyone, and for some, more of one thing,
// from who they are (a clockmaker with a watch, the mail carrier on the clock, a restless child).
export const IDLE_WEIGHTS = { look: 3, stretch: 1, yawn: 1, scratch: 1, rock: 1, shiver: 3, stamp: 2, fan: 2, whistle: 1, tap: 1 };
export const IDLE_PEOPLE = {
  wilmot: { watch: 4 },   // the town hall clock is his
  juno:   { watch: 2, tap: 1 },   // the round runs to time
  sabine: { watch: 3 },   // the trains
  emmet:  { watch: 1 },
  aldous: { watch: 1, scratch: 2 },   // turning over a puzzle
  maren:  { watch: 1 },
  hob:    { yawn: 2 },    // late nights at the Lantern
  lio:    { stretch: 2, rock: 2, whistle: 3, tap: 2 },   // keeping time
  pip:    { look: 5, rock: 4 },      // never still
  kit:    { rock: 2, scratch: 2 },   // working something out
  tavi:   { look: 2, scratch: 1 },   // always taking in the lie of the land
};

// A hot afternoon for fanning the face: a sunny summer day, from `from` to `to` o'clock.
export const HOT = { from: 11, to: 17 };

// Follow-up to 134f, still but alive: between idles nobody stands like a dummy.
// Breathing: standing still, the head and shoulders (the sprite's top rows, down to the collar: PERSON.anchors.shoulders) sink a pixel on each breath out,
// for the `out` share of a breath that takes `every` [min, max] seconds (each person their own, out of step).
export const BREATH = { every: [3.4, 4.6], out: 0.42 };   // 181a: the rows that move are the sheet's (PERSON.anchors.shoulders)
// Weight shift: still for `after` seconds, the hips go over one foot (the top rows a pixel to the side), held for
// `hold` [min, max] seconds, then over the other or back to the middle. The feet stay put.
export const SHIFT = { after: 3, hold: [3, 7] };
// You (systems/player.js): the same idles, once you have stood `after` seconds with nothing on the go, `every`
// [min, max] seconds apart. Your glances (data/animation.js MOTION) stay as they were; no look idle, no watch.
export const PLAYER_IDLE = { after: 9, every: [7, 13], not: ['look', 'watch'] };

// Turning to you: a neighbour standing still turns to face a farmer within `near` tiles (not while busy at a doing).
// Waving: the first time each day a neighbour you have met sees you within `wave` tiles, they wave.
export const NOTICE = { near: 2, wave: 4 };

// Breaks on a bench: walking a round (not standing at a place) on a map with benches (data/seats.js tiles), at each
// stop they sit on a free bench within `reach` tiles with this `chance` (seeded by who, the day and the stop), for
// `sit` [min, max] seconds. Not in rain or snow.
export const BENCH = { chance: 0.35, reach: 8, sit: [18, 32] };

// Stepping aside: someone walking whose next tile is the one you stand on goes round you; with no way round they wait,
// and after `wait` seconds walk on (as before).
export const STEP_ASIDE = { cost: 40, wait: 3 };

// 180h: faces, drawn over the face (render/bodyLanguage.js drawFace) for `dur` seconds: happy (eyes creased shut, a
// smile, a blush), sad (a tear, the mouth turned down), surprised (eyes wide, the mouth an O, a hop).
export const FACES = { happy: { dur: 1.6 }, sad: { dur: 2.2 }, surprised: { dur: 1.2 } };
// A neighbour's face while an emote shows (data/emotes.js).
export const EMOTE_FACE = { love: 'happy', happy: 'happy', frown: 'sad', angry: 'sad', sigh: 'sad', surprise: 'surprised' };
// Yours (systems/faces.js), on these events: a skill level, a quest, order or challenge done (happy); a legendary
// fish or a mimic waking (surprised); fainting, or a neighbour hating your gift (sad).
export const PLAYER_FACES = { 'skill:level': 'happy', 'quest:done': 'happy', 'order:done': 'happy', 'challenge:done': 'happy',
  legendary: 'surprised', 'monster:wake': 'surprised', 'player:fainted': 'sad', hated: 'sad' };
