// Roadmap 273: the Dunes' land as pictures (assets/sprites/dunes-*.png, painted by hand: art/README.md, "The Dunes'
// land"): where each part stands on its picture, and how the ridges are built from them (render/dunesLand.js).
export const LAND = {
  sand: { sheet: 'dunes-sand', size: 256 },        // the open sand, joining itself on every side
  rock: {
    sheet: 'dunes-rock', size: 256, h: 304,        // its top joins itself too; under it, the cliff faces and the edges' colours
    cliff: { at: 256, h: 28 }, low: { at: 284, h: 12 },
    inks: { at: 296, step: 8, names: ['outline', 'rim', 'rim2', 'side', 'side2', 'shade', 'cast', 'drift'] },
  },
  palms: { sheet: 'dunes-palms', w: 56, h: 64, count: 3 },
  bits: { sheet: 'dunes-bits', size: 16, names: ['scrub', 'scrub2', 'chips', 'cactus', 'bones', 'thorn', 'boulders', 'slab', 'crack', 'hollow'],
    rock: [['boulders', 3], ['slab', 2], ['crack', 3], ['hollow', 2], ['thorn', 1]] },   // what lies on the rock, by weight
};
// How a ridge is cut from its tiles, px. round: how far its corners are smoothed; wander: how far its edge strays (of 1).
// storey: a second one stands back this far from the edge, where the ground of it rises (over: of 1, higher is
// rarer), and nowhere narrow (wide: of 1, higher keeps only broader ones).
export const RIDGE = { round: 4, wander: 0.075, storey: { back: 11, round: 6, wide: 0.62, over: 0.47, across: 46, down: 30 }, litter: 0.16 };
// Roadmap 277: the landmarks. A cell is w x h px, its first at (x, y); foot is the point of it that stands on the ground,
// over the middle of what stops you.
export const MARKS = {
  gate: { sheet: 'dunes-gate', w: 208, h: 128, foot: [104, 122], sockets: [[-15, -29], [0, -29], [15, -29]] },   // shut, open; the sockets from its foot
  discs: { sheet: 'dunes-gate', y: 128, w: 12, h: 12, foot: [6, 6], order: ['court', 'ribs', 'sisters'] },
  ruins: { sheet: 'dunes-ruins', w: 24, h: 48, foot: [12, 45], open: [0, 1, 2, 3], roofed: [4, 4, 5] },
  ribs: { sheet: 'dunes-ribs', w: 48, h: 80, foot: [14, 75], each: 5 },   // the far row, then the near one
  skull: { sheet: 'dunes-ribs', y: 80, w: 112, h: 96, foot: [69, 90] },   // the disc in its eye, then gone
  spine: { sheet: 'dunes-ribs', x: 224, y: 80, w: 24, h: 16, foot: [12, 13], count: 3 },
  sisters: { sheet: 'dunes-sisters', w: 40, h: 72, foot: [18, 67] },   // eldest, middle, youngest
  rest: { sheet: 'dunes-sisters', x: 120, y: 40, w: 40, h: 32, foot: [20, 27] },
  wagon: { sheet: 'dunes-wagon', w: 72, h: 64, foot: [34, 59] },   // laden, laden with its rags blown, searched, searched and blown
  // 278: what the sun is sent by, and the vault's own things; which cell a tile takes: systems/sunPieces.js
  mirror: { sheet: 'dunes-sun', w: 32, h: 40, foot: [16, 34] },   // set as /, set as \, then both with the sun in them
  eye: { sheet: 'dunes-sun', x: 128, w: 32, h: 40, foot: [16, 35] },   // shut, open
  glass: { sheet: 'dunes-sun', x: 192, w: 32, h: 40, foot: [16, 34] },   // dark, lit
  well: { sheet: 'dunes-sun', x: 256, w: 32, h: 40, foot: [16, 35] },   // dark, the sun coming in
  door: { sheet: 'dunes-sun', y: 40, w: 16, h: 40, foot: [8, 35] },   // a wide one's left half, its right half, a narrow one
  chest: { sheet: 'dunes-sun', x: 48, y: 40, w: 32, h: 40, foot: [16, 35] },   // shut, open
  stair: { sheet: 'dunes-sun', x: 112, y: 40, w: 32, h: 40, foot: [16, 35] },
  plaque: { sheet: 'dunes-sun', x: 144, y: 40, w: 32, h: 40, foot: [16, 35] },
  hoard: { sheet: 'dunes-sun', y: 80, w: 128, h: 40, foot: [64, 36] },   // all of it; what is left
};
// Roadmap 278: a cave whose floor and wall faces are pictures, by its map's `theme` (render/sunVault.js). floor and wall
// join themselves; tall, thin: a face's rows (data/caveHeight.js WALL_FACE); edge: 16 px pieces laid beside a wall to the
// N S W E, then where one only touches a corner, NW NE SW SE; lap: how far in a side's piece ends at another. medals: by
// map, the middle of each in tiles.
export const ROOMS = {
  sun: {
    sheet: 'dunes-vault', floor: { size: 128 }, medal: { x: 128, y: 0, size: 80 }, edge: { x: 128, y: 96, lap: 3 },
    wall: { w: 128, tall: { y: 128, h: 29 }, thin: { y: 160, h: 12 } },
    medals: { sunvault: [[18, 16], [18, 5.5]], sunstair: [[12, 8.5]] },
  },
};
