// Atmosphere (v72): the light of the hour, waterfalls, wildlife and the ambient sound of each area.
// Nothing here is saved or touches the economy.
import { OASIS, CASINO } from './desert.js';

// The light: [minute of the day, r, g, b, alpha] keyframes, blended between. Dawn violet, clear day,
// a golden hour from 5 pm, then deepening blue to 2 am. From NIGHT_FROM the dark opens around the player.
export const LIGHT = [
  [6 * 60, 70, 50, 110, 0.2],
  [7 * 60 + 30, 0, 0, 0, 0],
  [17 * 60, 0, 0, 0, 0],
  [18 * 60 + 30, 230, 120, 50, 0.14],
  [20 * 60, 50, 36, 90, 0.32],
  [22 * 60, 18, 22, 58, 0.5],
  // Roadmap 138b: the small hours (you can stay up past 2 am now). Darker to 3 am, darkest 3 to 5 (never pitch: the
  // player's own pool stays at about half this), then dawn greys in to 6 am, where the first keyframe takes over.
  [26 * 60, 12, 15, 42, 0.64],
  [27 * 60, 8, 10, 30, 0.76],
  [29 * 60, 8, 10, 30, 0.76],
  [30 * 60, 70, 50, 110, 0.2],
];
export const NIGHT_FROM = 20 * 60;

// Wildlife, drawn only. birds peck on open grass by day and fly off when you come near (scare, tiles);
// butterflies drift on fair spring and summer days; fireflies come out on summer nights.
export const WILDLIFE = {
  birds: { n: 4, scare: 2.5 },   // v277: where and which: BIRD_PLACES below
  butterflies: { n: 4, seasons: ['Spring', 'Summer'], maps: ['farm', 'wilds', 'forest', 'grove', 'mere', 'mountain', 'village'] },
  fireflies: { n: 10, seasons: ['Summer'], from: 20 * 60, maps: ['farm', 'wilds', 'forest', 'grove', 'mere', 'mountain'] },
  // v162 (roadmap 75f): life in the water. A fish jumps every `every` seconds or so (open water, not in winter);
  // ducks paddle about the mere and the village pond (not in winter); frogs sit at the water's edge on summer evenings
  // and hop now and then.
  jumps: { every: 6, seasons: ['Spring', 'Summer', 'Autumn'], maps: ['wilds', 'forest', 'grove', 'mere', 'mountain', 'village'] },
  ducks: { n: { mere: 4, village: 2 }, speed: 1, seasons: ['Spring', 'Summer', 'Autumn'], maps: ['mere', 'village'] },
  frogs: { n: 4, seasons: ['Summer'], from: 19 * 60, to: 23 * 60, maps: ['mere', 'wilds', 'forest', 'village'] },
};

// v164 (roadmap 75f): Pudding, the grey cat from the town's lost-cat notice, who never was lost: she lives in the
// village and keeps a round of warm spots: the green's benches, the hedge on the east road, the fountain rim, the
// north row's doorsteps. A new spot every `every` minutes of game time from `from` to `to` (seeded by the day, so a
// reload shows the same day); she naps through the afternoon and keeps indoors in rain, storms and snow.
export const CAT = {
  name: 'Pudding', map: 'village', from: 7 * 60, to: 20 * 60, every: 90, nap: [13 * 60, 16 * 60], walk: 18, look: ['#9aa0a8', '#e4e6ea'],   // look: her coat and her bib, on the pets' sheet
  spots: [[4, 14], [7, 14], [7, 7], [16, 7], [26, 5], [31, 5], [12, 10], [2, 4], [17, 4]],
  pet: ['Pudding opens one eye, then closes it again. She purrs.', 'Pudding leans into your hand and purrs like a kettle.', 'Pudding allows it, this once.'],
};
// v277 (roadmap 92b, Nuno): birds by place, season and weather. Each species has a row of its own on the
// bird sheet (data/sprites.js BIRDS_SHEET, roadmap 212). shape: its build, which sets how it flies and its shadow;
// colors: body and wing, for the code art shown until the sheet loads.
export const BIRD_SPECIES = {
  sparrow:   { name: 'Sparrow', shape: 'song', colors: ['#8a6a48', '#5a3e28'] },
  robin:     { name: 'Robin', shape: 'song', colors: ['#7a6a52', '#5a4a38'] },
  bluetit:   { name: 'Blue tit', shape: 'song', colors: ['#d8c850', '#4a78c0'] },
  finch:     { name: 'Goldfinch', shape: 'song', colors: ['#e8c840', '#3a3a32'] },
  bullfinch: { name: 'Bullfinch', shape: 'song', colors: ['#8a8a92', '#2a2a30'] },
  crow:      { name: 'Crow', shape: 'crow', colors: ['#2e2a34', '#24212a'], hardy: true },
  gull:      { name: 'Gull', shape: 'gull', colors: ['#f4f4f0', '#9aa4ac'], hardy: true },
  parrot:    { name: 'Parrot', shape: 'parrot', colors: ['#4aa84a', '#d8402a'] },
  scarlet:   { name: 'Scarlet parrot', shape: 'parrot', colors: ['#d8402a', '#4a7ad8'] },   // 274: the island's trail (systems/isle.js)
  lorikeet:  { name: 'Lorikeet', shape: 'parrot', colors: ['#3a7ad8', '#e8c840'] },
  quail:     { name: 'Quail', shape: 'quail', colors: ['#b89868', '#7a5a3a'] },
};
// Who lives where: [species, the seasons it is about (null: all year), how common]. By biome: the settled farmland,
// the woods, the hills, the shore, the mere, the island and the dunes.
const ALL = null, SP = ['Spring'], SU = ['Summer'], AU = ['Autumn'], WI = ['Winter'];
const FARMLAND = [['sparrow', ALL, 3], ['robin', [...SP, ...AU], 2], ['bluetit', SU, 2], ['crow', [...AU, ...WI], 2], ['bullfinch', WI, 2]];
const WOODS = [['robin', [...SP, ...SU, ...AU], 3], ['bluetit', [...SP, ...SU], 2], ['sparrow', ALL, 1], ['crow', [...AU, ...WI], 1], ['bullfinch', WI, 3]];
const HILLS = [['finch', [...SP, ...SU, ...AU], 3], ['crow', ALL, 2], ['bullfinch', WI, 2]];
export const BIRD_PLACES = {
  farm: FARMLAND, village: FARMLAND, town: FARMLAND, railway: FARMLAND,
  wilds: WOODS, forest: WOODS, grove: WOODS, gloamwood: WOODS, tangle: WOODS, briarwild: WOODS,   // v303
  mournfield: [['crow', ALL, 3]],
  mountain: HILLS, quarry: HILLS,
  beach: [['gull', ALL, 1]],
  mere: [['gull', ALL, 2], ['bluetit', SU, 1], ['robin', [...SP, ...AU], 1], ['bullfinch', WI, 1]],
  island: [['parrot', ALL, 2], ['lorikeet', ALL, 2], ['gull', ALL, 1]],
  digsite: [['parrot', ALL, 1], ['quail', ALL, 2]],
  desert: [['quail', ALL, 1]],
};
// The birds out on a map now: [[species, weight], ...]. Storms keep every bird in; in rain and silvermist only the
// hardy ones (crows, gulls) stay out.
export function birdsFor(map, season, weather) {
  if (weather === 'storm') return [];
  const wet = weather === 'rain' || weather === 'mist';
  return (BIRD_PLACES[map] || []).filter(([k, seasons]) => (!seasons || seasons.includes(season)) && (!wet || BIRD_SPECIES[k].hardy)).map(([k, , w]) => [k, w]);
}

// Ambient sound by area: wild (birdsong by day, crickets at night), shore (surf, gulls), town (birdsong,
// a far bell), cave (drips, a low hum), wind (the Dunes, the quarry). Rain and storms add their own bed.
export const AMBIENCE = {
  farm: 'wild', wilds: 'wild', forest: 'wild', grove: 'wild', mere: 'wild', mountain: 'wild', railway: 'wild', maze: 'wild', gloamwood: 'wild', tangle: 'wild', briarwild: 'wild', mournfield: 'grave',   // v303
  beach: 'shore', island: 'shore', digsite: 'shore',
  village: 'town', town: 'town',
  desert: 'wind', quarry: 'wind',
};
export const AMBIENT_VOLUME = 0.05;

// v100: indoor light. Rooms dim with the hour (INDOOR_DARK of the outdoor light's darkness, never below the
// floor of INDOOR_MIN after 8 pm) and on wet days (INDOOR_WET by day); lights cut warm pools out of the dark.
// Light sources by shape: r is the radius in tiles, rgb the colour of the glow, flicker for open flames.
// Neighbours' rooms light their own pieces (and candles and lamps on them); the farmhouse and shed light the
// furniture the player placed.
export const INDOOR_DARK = 1.1;
export const INDOOR_MIN = 0.45;
export const INDOOR_WET = 0.2;
// The room's dark (never past max: never pitch black), each light's glow (a: times the room's dark; r: of its reach;
// wobble: a flame's size waving), and the small light round your own feet (r tiles, lifting cut).
export const INDOOR = { rgb: '16,14,34', max: 0.72, glow: { a: 0.4, r: 0.8 }, wobble: 0.04, feet: { r: 2, cut: 0.5 } };
export const LIGHTS = {
  hearth:    { r: 4.5, rgb: '255,150,60', flicker: true, fire: true },
  stove:     { r: 3, rgb: '255,150,60', flicker: true, fire: true },
  range:     { r: 3, rgb: '255,150,60', flicker: true, fire: true },
  forge:     { r: 4.5, rgb: '255,150,60', flicker: true, fire: true },   // 425: the smithy's, as wide a fire as a hearth
  floorlamp: { r: 3.5, rgb: '255,214,140' },
  tablelamp: { r: 3, rgb: '255,214,140' },
  lamp:      { r: 2.5, rgb: '255,214,140' },
  lantern:   { r: 3, rgb: '255,200,110', flicker: true },
  ember:     { r: 2, rgb: '255,150,60', flicker: true, fire: true },   // 298: a furnace, kiln or smoker at work
  candle:    { r: 1.75, rgb: '255,190,100', flicker: true },
  tv:        { r: 1.75, rgb: '140,180,255' },
};
// The farmhouse's windows on its north wall, [x, y] (the nook moves its window up a row; the kitchen has its own).
export const HOUSE_WINDOWS = { main: [[8, 2], [15, 2]], nook: [12, 1], kitchen: [20, 2] };
// The farmhouse's windows for its current rooms (systems/indoors.js draws them; 137b: nothing hangs over one).
export function houseWindowsFor(S) {
  const out = [...HOUSE_WINDOWS.main];
  if (S.house?.renos?.includes('nook')) out.push(HOUSE_WINDOWS.nook);
  if ((S.upgrades?.house || 0) >= 1) out.push(HOUSE_WINDOWS.kitchen);
  return out;
}

// v100: a hearth or stove crackles within this many tiles, loudest beside it.
export const CRACKLE_RANGE = 7;

// v102: moving water. Every open water tile ('O') gets RIPPLES light dashes that drift and fade in turn (period
// seconds per fade); on sunny days a few tiles glint (GLINTS per 100 water tiles). Rain drops rings on the water.
// People, animals and trees standing at the bank are mirrored into it at REFLECT alpha, wobbling WOBBLE pixels.
// The frozen pond (data/fish.js ICE_HOLE) stays still in winter and only mirrors.
export const WATER = {
  stream: 9,   // 335: px a second running water carries what floats on it
  ripples: 2, period: 3.2, drift: 2,
  glints: 6, glintFrom: 8 * 60, glintTo: 18 * 60,
  rings: { perSecond: 14, life: 0.6, max: 40 },
  reflect: 0.32, reflectIce: 0.22, bank: 1.5, wobble: 1,   // bank: how far (tiles) from a thing's foot the water may begin and still mirror it
  steam: { life: 4, rise: 18, alpha: 0.16 },   // 215: off the hot spring: seconds a puff lasts, px it climbs
};

// v103: wind. Outdoors (every map without a roof, the Dunes too) things lean downwind in a wave that rolls across
// the map: [strength, speed] by weather, times a breeziness rolled each day (DAILY, low to high). LENGTH is the
// wave's length in pixels, GUST how much a slow gust adds. Sprites are cut into bands top to bottom
// ([from, to] as fractions of their height, then how many pixels each band moves at full lean).
export const WIND = {
  weather: { sun: [0.55, 1], rain: [0.75, 1.3], storm: [1, 2], snow: [0.5, 0.8], mist: [0.15, 0.6] },
  daily: [0.6, 1.3], length: 60, gust: 0.25,
  grass: [[0, 0.5, 1], [0.5, 1, 0]],                  // the farm's grass patches
  tufts: 8,                                           // tufts per 100 open grass tiles (not on the farm or in winter)
};

// Walking through the farm's grass (Stardew's long grass shakes as you pass): the blades are pushed away from your
// step and spring back, a little past upright, over `time` s; bands as in WIND, in pixels at full push.
export const RUSTLE = { time: 0.7, wobbles: 1.5, bands: [[0, 0.4, 3], [0.4, 0.75, 1], [0.75, 1, 0]], tuft: 2 };   // tuft: the push in pixels on the small tufts off the farm (systems/sway.js)

// v103: clotheslines, drawn only: two posts at x and x + w on row y, the washing between ([what, its colour], what: render/street.js WASH). On the farm the line
// shows the player's own shirt and trousers, and only while both posts stand on open grass.
export const CLOTHESLINES = {
  farm: [{ x: 6, y: 2, w: 2, wash: 'player' }],
  village: [{ x: 2, y: 6, w: 3, wash: [['sheet', '#d8d0b8'], ['shirt', '#8a5a9a'], ['sock', '#c0504a'], ['trousers', '#5f8fb5']] }, { x: 17, y: 10, w: 3, wash: [['shirt', '#c0504a'], ['sheet', '#e4e4de'], ['towel', '#e9b44c'], ['sock', '#5f8fb5']] }],
  town: [{ x: 13, y: 13, w: 3, wash: [['sheet', '#e4e4de'], ['trousers', '#4a7a5a'], ['towel', '#a5432f'], ['shirt', '#d8d0b8']] }],
};

// v104: seasonal motion, drawn only. Each season something drifts down from the map's tree crowns (fluff rises
// off open grass instead): rate a second while you stand on an open-air map, fall speed [min, max] px a second,
// drift in px a second at full wind lean, how long it rests on the ground (seconds) before fading, and its colours.
// Wet days and mist halve the rate; snow days skip the winter clumps (it is snowing already).
export const SEASONAL = {
  Spring: { kind: 'petal', rate: 2.5, fall: [8, 14], drift: 18, rest: 3, colors: ['#f4c2d0', '#f8e4ea', '#ffffff'] },
  Summer: { kind: 'fluff', rate: 0.6, fall: [-3, 2], drift: 14, rest: 0, colors: ['#ffffff', '#f2f0e0'] },
  Autumn: { kind: 'leaf', rate: 4, fall: [12, 20], drift: 24, rest: 4, colors: ['#e8862a', '#c0502a', '#e0b030', '#b04020'] },
  Winter: { kind: 'clump', rate: 0.5, fall: [40, 55], drift: 6, rest: 1.5, colors: ['#ffffff', '#e6f2fa'] },
};
export const SEASONAL_MAX = 40;

// v105: outdoor night lights. From FROM the dark outside (systems/skylight.js) opens around lights, each with a warm
// glow: lit windows, lamp posts in the village and town, and placed lanterns. Windows are painted in the building's
// art (art/README.md); each building goes dark at its until (minutes from midnight, past 24 * 60 is after midnight) less up to `early` minutes, rolled per building and day.
export const NIGHT_LIGHTS = {
  from: 18 * 60 + 30,
  windows: {
    house: { until: 24 * 60 },
    cottage: { until: 24 * 60 },
    storefront: { until: 21 * 60 + 30, kinds: { tavern: 26 * 60, hall: 20 * 60, theatre: 23 * 60, oasis: OASIS.close, casino: CASINO.close }, late: ['oasis', 'casino'] },
    lodge: { until: 24 * 60 },
    boathouse: { until: 24 * 60 },   // 349: once Garrow is in
    // 347: the farm's own. late: lit to the same minute every night (351: or the kinds that are); rgb: what they shine, when it is not a lamp's
    barn: { until: 23 * 60 }, coop: { until: 22 * 60 }, stable: { until: 23 * 60 }, shed: { until: 22 * 60 }, mill: { until: 22 * 60 }, greenhouse: { until: 24 * 60 },
    helperhut: { until: 26 * 60, rgb: '168,240,120' },
    clocktower: { until: 30 * 60, late: true },
    waystone: { until: 30 * 60, late: true, rgbs: { wayhollow: '192,138,240', wayvillage: '108,184,240' } },
  },
  early: 90,
  // Each kind: r (tiles), rgb, and a flame's flicker (flick: how deep, rate: how fast; data/lighting.js flicker).
  // Every light lifts `cut` of the dark at its heart and glows `glow` (times the night's dark) out to glowR of its r.
  window: { r: 1.6, rgb: '255,200,110', flick: 0.05, rate: 2 },
  lamp: { r: 3.5, rgb: '255,214,140', flick: 0.12, rate: 7 },
  lantern: { r: 3, rgb: '255,200,110', flick: 0.18, rate: 8 },
  fire: { r: 2, rgb: '255,150,60', flick: 0.2, rate: 8 },   // 298: a furnace, kiln or smoker at work
  float: { r: 1.6, rgb: '255,190,110', flick: 0.2, rate: 6 },   // v110: the Lantern Float's lanterns on the water
  cut: 0.85, glow: 0.35, glowR: 0.8,
  // Lamp posts: [x, y] tiles, lit the whole night and solid on the map.
  lamps: { village: [[8, 5], [15, 5], [7, 10], [18, 9]], town: [[9, 9], [9, 13], [11, 13], [23, 15], [33, 15], [22, 21], [34, 21], [29, 9], [6, 22]] },
};

// v109: footsteps by surface, on the ambient bus (the Ambience slider and Sound off cover them; Steps in the menu turns
// them off alone). A step sounds every STEP_EVERY pixels walked (the horse every HOOF_EVERY). Each surface is one or two
// noise bursts: [filter, freq, dur, vol, sweep?], varied a little per step. Outdoors, winter turns grass and paths to
// snow and rain makes them wet; the beach pier and placed wood paths are wood, stone paths stone.
export const STEP_EVERY = 15;
export const HOOF_EVERY = 20;
export const STEPS = {
  grass: [['bandpass', 2600, 0.05, 0.03]],
  path:  [['lowpass', 650, 0.06, 0.05]],
  sand:  [['highpass', 3200, 0.08, 0.022]],
  stone: [['bandpass', 1900, 0.03, 0.05], ['lowpass', 400, 0.03, 0.03]],
  wood:  [['bandpass', 420, 0.06, 0.07], ['lowpass', 200, 0.04, 0.04]],
  snow:  [['lowpass', 1300, 0.09, 0.05, 500]],
  wet:   [['bandpass', 1100, 0.07, 0.04, 2200]],
  hoof:  [['bandpass', 700, 0.05, 0.08], ['lowpass', 180, 0.06, 0.06]],
};
