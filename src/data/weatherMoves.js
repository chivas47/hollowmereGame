// 134e: moving like people in the weather (systems/weatherMoves.js; systems/npcs.js walks them). Looks only: no
// schedule changes but Pip's rain day (data/schedules.js) and the sweeping hour after a storm. Nothing saved but
// yesterday's weather (G.S.lastWeather, systems/weather.js).
//
// Pace: walking speed, as a multiple, from the weather, a fine evening, and the person. Hurrying in rain, a dash
// between doors in a storm, careful steps in snow, a stroll on a fair evening; older neighbours slower, Pip at a run.
export const PACE = {
  weather: { rain: 1.25, storm: 1.5, snow: 0.8 },
  evening: { from: 18, mult: 0.85 },   // on a sunny day
  people: { bram: 0.85, nell: 0.85, hester: 0.85, wilmot: 0.85, aldous: 0.85, pip: 1.3, kit: 1.15 },
};

// Cover: walking a round out of doors, a stop may be spent under the nearest tree (the open tile below a tree's
// canopy, within `reach`): out of the rain on a wet day, in the shade on a hot summer afternoon. chance per stop
// (seeded), for `stay` [min, max] seconds.
export const COVER = {
  rain: { chance: 0.6 },
  shade: { chance: 0.4, season: 'Summer', hours: [12, 16] },
  reach: 8, stay: [14, 26],
};

// Children in the weather: splashing on a rain day while they walk; snowballs at each other on a snow day (within
// `range` tiles, every `every` seconds or so), and once a day Pip throws one at a farmer within `range`.
export const KIDS = ['pip', 'kit'];
export const SPLASH = { every: 2.4, for: 0.35 };
export const SNOWBALL = { range: 6, every: [6, 12], flight: 0.7, arc: 8 };

// The morning after a storm, these sweep their step (beside their own door, facing it) for an hour.
// map, tile, facing; the tile is beside the doorway, never in it.
export const SWEEP = {
  from: 7, to: 8,
  who: {
    wren:   ['town', [5, 8], 'left'],      // Fenn's Provisions
    corvin: ['town', [35, 8], 'left'],     // the Anvil
    maren:  ['town', [16, 13], 'left'],    // the clinic
    tamsin: ['village', [26, 14], 'left'],
    hester: ['village', [8, 25], 'left'],
    nell:   ['village', [6, 21], 'left'],
    sabine: ['railway', [10, 6], 'left'],  // the halt
  },
};
