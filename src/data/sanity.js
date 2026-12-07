// Roadmap 138a: sanity and the night (docs/sketches/138-sanity.md). Sanity has no Stardew counterpart: every number
// here is Nuno's (December 2026) or proposed to him in the sketch. The rule that keeps it cozy: a normal day never
// touches it. Nothing drains before 2 am unless you are badly hurt; sleep before 2 am gives all of it back.
import { END } from '../core/constants.js';

export const SANITY = {
  max: 100,
  from: END,              // 2 am: the night's drain starts where the old faint was
  dawn: 30 * 60,          // 6 am of the next day: still up, the new day starts around you
  dark: 15,               // an hour, awake after 2 am in the dark (Nuno)
  light: 10,              // an hour, in light: indoors, or the village and town once the street lamps are up
  sleepless: 2,           // the night's drain is doubled on a second night without sleep
  hurt: 2,                // an hour, at any hour, while health is under hurtBelow of its top (Nuno: was 5, too harsh)
  hurtBelow: 0.5,
  lateSleep: 70,          // asleep in bed after 2 am: you wake with at least this
  sleeplessCap: 50,       // while sleepless, nothing but sleep raises sanity past this
  collapse: { energy: 0.5, sanity: 60 },   // at zero you wake at home with these (Nuno: no gold lost)
};

// Stages, highest first: what you notice (138b and 138c draw them).
export const STAGES = [
  { id: 'steady', from: 60, name: 'Steady' },
  { id: 'uneasy', from: 35, name: 'Uneasy' },
  { id: 'shaken', from: 15, name: 'Shaken' },
  { id: 'breaking', from: 0, name: 'Breaking' },
];

// Lit places at night (the drain is SANITY.light there).
export const LIT_BASES = ['house', 'greenhouse'];
export const LAMP_MAPS = ['village', 'town'];   // with the street lamps project (data/projects.js lamps)

// Roadmap 138b: what a falling mind shows (systems/visions.js, render/visions.js). Seconds are real seconds. None of
// it is saved and none of it touches the farm: it is there to unsettle. Stages by id (STAGES above).
export const VISIONS = {
  // The edges of the screen darken, by stage, breathing slowly (still with reduced motion).
  vignette: { uneasy: 0.35, shaken: 0.55, breaking: 0.72, breathe: 0.12, period: 6, colour: [18, 10, 32] },
  // While sanity is falling (badly hurt, or up after 2 am), at any stage: the edges pulse, slow as a heartbeat, adding
  // up to `pulse` to the darkness, so you see it go and not only the meter.
  draining: { pulse: 0.5, period: 2.4 },
  // The colour goes out of the world as sanity falls: none at full, `most` (0 to 1, towards grey) at zero. Shows how
  // low it is on the screen itself, not only on the meter.
  fade: { most: 0.75 },
  // Uneasy and worse: a shape at the edge of sight, gone when you come near or after a few seconds.
  glimpse: { every: [18, 36], lasts: 4, near: 72, fade: 0.6 },
  // Whispers in the ambience, louder as it falls.
  whisper: { every: { uneasy: [16, 30], shaken: [9, 18], breaking: [5, 11] }, vol: { uneasy: 0.45, shaken: 0.7, breaking: 1 } },
  // Shaken and worse: things that are not there. At most `most` at once, a new one every `every` seconds.
  phantoms: {
    every: { shaken: [14, 26], breaking: [8, 16] },
    most: { shaken: 1, breaking: 2 },
    lasts: 40,                       // seconds before one fades on its own
    from: 4, to: 9,                  // tiles from you, where one appears (on screen, never next to you)
    kinds: {
      forage: { near: 18, outdoors: true, weight: 2 },    // forage of the season, gone as you reach for it
      figure: { near: 52, weight: 1 },                    // someone standing in the field, gone as you come close
    },
  },
  // Shaken and worse: footsteps behind you when you stop, that stop too.
  footsteps: { chance: 0.3, steps: [2, 4], gap: 0.32, after: 0.25 },
};

// Roadmap 138d: farm life restores it (systems/restore.js). The sketch's numbers. Every gain goes through mind(), so
// while sleepless none of these lift sanity past 50 (SANITY.sleeplessCap). Only one dish counts (Nuno, December 2026:
// a very specific one): the Lamplighter's broth.
export const RESTORE = {
  broth: { dish: 'lampbroth', mind: 15 },   // each bowl eaten
  friend: { hearts: 4, mind: 5 },           // the day's first hello to a neighbour at 4 hearts or more, once a day each
  pet: 5,                                   // patting the pet, once a day
  festival: { maps: ['village', 'maze'] },  // at a festival while it is open: all of it, once a day
};

// Roadmap 138c: shadows (systems/shadows.js, render/shadows.js). The sketch's numbers (docs/sketches/138-sanity.md);
// no Stardew counterpart. They come only where it is dark (not at home, in the greenhouse or under the street lamps),
// only while Shaken or worse, and fade when you recover or reach light. Seconds are real seconds; speeds px a second.
// HP is in sword blows of the old blade (3): a creeper takes two, a lunger three. They drop nothing.
export const SHADOWS = {
  kinds: {
    // Shaken and worse: stands at the edge of sight and stares. Harmless; walk at it and it is gone.
    watcher: { stage: 'shaken', near: 44, lasts: 30 },
    // Breaking: slow, drifts toward you through anything (it is smoke); a touch takes 8 HP and 5 sanity.
    creeper: { stage: 'breaking', hp: 6, speed: 14, dmg: 8, mind: 5, touch: 10 },
    // Breaking, under 8 sanity: waits, shivers (the tell), then lunges; a hit takes 15 HP.
    lunger: { stage: 'breaking', below: 8, hp: 9, speed: 10, dmg: 15, mind: 0, touch: 11, wait: [2, 3.5], tell: 0.6, lunge: 150, lungeFor: 0.35, range: 72 },
  },
  every: { shaken: [20, 40], breaking: [10, 20] },   // a new one every so many seconds
  most: { shaken: 1, breaking: 2 },                  // at most this many at once
  lunger: 0.4,                                        // under 8 sanity, the share of new ones that are lungers
  from: 6, to: 9,                                     // tiles from you, where one appears (on screen)
  faced: 10,                                          // sanity back for each one you strike down
  fade: 0.6,                                          // seconds to fade out
  // The Shadows setting (the menu's Farms page). Gentle is the default: Breaking shadows half as often, half the harm.
  settings: {
    gentle: { name: 'Gentle', often: 0.5, harm: 0.5, desc: 'Shadows come half as often and do half the harm.' },
    full:   { name: 'Full',   often: 1,   harm: 1,   desc: 'Shadows as the night intends.' },
    off:    { name: 'Off',    often: 0,   harm: 0,   desc: 'No shadows. Sanity, its visions and collapse still work.' },
  },
  setting: 'gentle',
};
