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
  hurt: 5,                // an hour, at any hour, while health is under hurtBelow of its top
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
