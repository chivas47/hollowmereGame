// Roadmap 304b: the farm's rooms as pictures (assets/sprites/room-*.png, painted by hand: art/README.md, "The farm's
// rooms"). Each map here is one screen, 24 x 16 tiles, and its picture is the whole of it, 384 x 256: floor, walls and what
// lies along them. Paint what you like, but the map's grid (data/maps.js) says where you can walk. Until its picture loads
// a room is drawn from its tiles as before.
//   stands   what stands in it, sorted with everyone: [cell (STANDS_SHEET.order), x, y in tiles], its foot low in that tile.
//            Its tile is solid in the grid.
//   sun      its row of room-sun.png: where daylight falls in it, laid over the floor by day (DAYLIGHT)
//   windows  [x, y] in tiles: panes that show the hour and the weather outside (render/interiors.js); curtains: [cloth, frame]
//   outside  where its light and its weather come from, for a room no door leads out of
//   air      dust and the like, and the floor's own colour of light (as data/caveMood.js motes, wash), kept within [x0, y0, x1, y1] px; steps: underfoot
//   dark     a cave's own dark, by night and day; lights: what lifts it, [x, y in px, a light of ROOM_LIGHTS]
export const ROOM_SIZE = { w: 384, h: 256 };
export const STANDS_SHEET = {
  sheet: 'room-stands', w: 32, h: 56, foot: [16, 52], columns: 12,
  order: ['farming', 'foraging', 'fishing', 'mining', 'combat', 'ranching', 'pillar', 'brazier', 'brazier2', 'crate', 'crateFull', 'log',
    'farmingLit', 'foragingLit', 'fishingLit', 'miningLit', 'combatLit', 'ranchingLit', 'logFull', 'bat', 'bat2', 'lemon', 'orange', 'fern', 'crateCaps'],
};
export const SUN_SHEET = { sheet: 'room-sun', rows: ['greenhouse', 'cave', 'shrine', 'attic', 'shed'] };

const dust = (n, colors) => ({ kind: 'drift', n, colors, speed: [2, -2], life: [6, 11], glow: false });
export const ROOM_PICTURES = {
  greenhouse: { sheet: 'room-greenhouse', steps: 'stone', stands: [['lemon', 1, 2], ['fern', 22, 2], ['fern', 1, 14], ['orange', 22, 14]] },
  cave: {
    sheet: 'room-cave', steps: 'path', stands: [],   // its crate, logs and bats follow what you chose: systems/roomPictures.js
    air: { within: [100, 64, 280, 188], motes: dust(14, ['#d8c898', '#b8a878', '#e8dcb0']), wash: { rgb: '150,150,80', a: 0.03, pulse: 0 } },
    dark: { rgb: '10,8,4', alpha: 0.36 }, lights: [[184, 190, 'mouth']],
  },
  shrine: {
    sheet: 'room-shrine', steps: 'stone',   // its pedestals: SHRINE (data/books.js)
    stands: [['pillar', 4, 3], ['pillar', 19, 3], ['pillar', 4, 11], ['pillar', 19, 11], ['brazier', 6, 9], ['brazier', 17, 9]],
    air: { within: [66, 50, 318, 188], motes: dust(18, ['#c8d4e8', '#e8dcb0', '#a8b8d0']) },
    dark: { rgb: '8,10,24', alpha: 0.5 }, lights: [[192, 141, 'roof'], [104, 134, 'fire'], [280, 134, 'fire']],
  },
  attic: { sheet: 'room-attic', stands: [], windows: [[7.5, 1], [15.5, 1]], curtains: ['#dcc89c', '#84593a'], outside: 'farm', air: { within: [66, 50, 318, 156], motes: dust(12, ['#e8d8b0', '#c8b48c']) } },
  shed: { sheet: 'room-shed', stands: [], windows: [[7.5, 1], [15.5, 1]], curtains: ['#5f8fb5', '#84593a'] },
};
// The farm cave's square floor with its corners taken off: rock.
export const CAVE_CORNERS = [[6, 4], [17, 4], [7, 4], [6, 5], [6, 11], [7, 11], [17, 11], [16, 11], [17, 10]];
// Where its bats hang, feet up, in px: the root each holds.
export const CAVE_BATS = [[122, 41], [147, 36], [214, 37], [238, 35], [262, 42]];

// What lights a dark room: r px, cut (how much of the dark it lifts), glow; day: only while it is light outside.
export const ROOM_LIGHTS = {
  fire: { r: 96, cut: 0.95, flick: 0.14, rate: 5, glow: { rgb: '255,160,70', a: 0.2, r: 70 } },
  mouth: { r: 128, cut: 0.95, day: true, glow: { rgb: '255,236,180', a: 0.1, r: 90 } },
  roof: { r: 100, cut: 0.9, day: true, glow: { rgb: '255,240,200', a: 0.1, r: 60 } },
  mastered: { r: 40, cut: 0.7, flick: 0.1, rate: 1.2, glow: { a: 0.28, r: 26 } },   // its colour: the skill's
  you: { r: 76, cut: 0.6 },
};

// How strong the daylight is, 0 to 1: rising and setting over the minutes given, the sky dulling it.
export const DAYLIGHT = { rise: [360, 480], set: [1020, 1140], sky: { sun: 1, wind: 0.9, snow: 0.45 }, dull: 0.25 };
export function daylightAt(minute, weather) {
  const { rise, set, sky, dull } = DAYLIGHT, k = (minute - rise[0]) / (rise[1] - rise[0]), e = (set[1] - minute) / (set[1] - set[0]);
  return Math.max(0, Math.min(1, k, e)) * (sky[weather] ?? dull);
}
