// 134f: body language (systems/bodyLanguage.js draws it, render/bodyLanguage.js the poses). Looks only, nothing saved.
//
// Idles: what a neighbour does now and then while standing still (not mid-chat, not busy with a doing's prop).
//   look     glances one way, then the other
//   shift    shifts their weight, a pixel to the side
//   stretch  both arms up (mornings only, `hours`)
//   yawn     a hand to the mouth (late only)
//   watch    a glance at a pocket watch
// every: [min, max] seconds between idles. dur: seconds an idle lasts. hours: [from, to) clock hours it can happen.
export const IDLE = {
  every: [6, 14],
  kinds: {
    look:    { dur: 1.8 },
    shift:   { dur: 1.4 },
    stretch: { dur: 1.8, hours: [6, 10] },
    yawn:    { dur: 1.6, hours: [21, 26] },
    watch:   { dur: 1.8 },
  },
};
// Everyone looks round and shifts their weight, stretches in the morning and yawns at night. Weights: how often each
// comes up for everyone, and for some, more of one thing, from who they are (a clockmaker with a watch, the mail carrier
// on the clock, a restless child).
export const IDLE_WEIGHTS = { look: 3, shift: 2, stretch: 1, yawn: 1 };
export const IDLE_PEOPLE = {
  wilmot: { watch: 4 },   // the town hall clock is his
  juno:   { watch: 2 },   // the round runs to time
  sabine: { watch: 3 },   // the trains
  emmet:  { watch: 1 },
  aldous: { watch: 1 },
  maren:  { watch: 1 },
  hob:    { yawn: 2 },    // late nights at the Lantern
  lio:    { stretch: 2 },
  pip:    { look: 3, shift: 2 },   // never still
  tavi:   { look: 2 },    // always taking in the lie of the land
};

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
