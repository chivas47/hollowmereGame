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
