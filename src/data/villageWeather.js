// 134j: the village in the weather (systems/villageWeather.js). Drawn only and worked out from the date, the weather
// (today's and yesterday's) and the hour: nothing is saved and nothing earned.

// Washing on the lines (data/atmosphere.js CLOTHESLINES) is out on a dry day from `from` to `to` o'clock and in
// (an empty line, its pegs) in rain, storms and snow, and at night.
export const WASHING = { dry: ['sun', 'mist'], from: 8, to: 19 };

// Chimney smoke (systems/lively.js): a cottage smokes only while its owner is home (systems/npcs.js homeNow), and on a
// cold hour (winter or snow all day, spring and autumn before `morning` and from `evening` o'clock) the fire is banked
// up: `puffs` instead of 4, and a darker smoke that reads against snow.
export const SMOKE = { morning: 10, evening: 17, puffs: 7, cold: '128,126,124' };

// Shutters closed over cottage windows in a storm (where the building's art lights up at night: art/README.md).
export const SHUTTERS = { weathers: ['storm'], arts: ['cottage', 'lodge'] };

// Puddles on the paths while it rains and until `dry` o'clock the morning after, `per` in 100 path tiles, on these maps.
export const PUDDLES = { per: 4, dry: 12, maps: ['village', 'town', 'farm', 'beach'], rings: 1.4 };

// Watering the garden on a dry morning (sun, not after rain, not in winter), before `until` o'clock: who, and on which
// map's blocks. Their `does` there becomes the watering can.
export const WATERING = { until: 10, who: { nell: 'village', hester: 'village' } };

// The Lantern on a wet afternoon: in rain or a storm, these neighbours, who otherwise sit out the rain at home, spend
// `from` to `to` o'clock at the Lantern, at these spots, when nothing else fills those hours.
export const WET_AFTERNOON = { from: 14, to: 17, who: { bram: [4, 9], rook: [5, 11], tavi: [6, 8], hester: [13, 5], wilmot: [12, 5] } };
