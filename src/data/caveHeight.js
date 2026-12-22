// Roadmap 190 (Nuno, December 2026: "the player should feel like he is immersed in a dungeon and not like a giant"):
// how tall a cave stands beside the farmer (18 x 23 px on the 24 x 32 sheet, data/person.js). Everything keeps the tiles
// it blocks; only its height is drawn, so nothing here touches collision, routes or a floor's layout.
export const ROCK_SIZE = { w: 24, h: 24, foot: 2 };   // a mined rock's canvas, centred on its tile; foot: px of its tile left below it
export const ROCK_BODY = { w: 1.42, h: 1.75 };        // how much its 16 px outline (render/caveDecor.js ROCK_SHAPES) grows
export const WALL_FACE = { tall: 29, thin: 12 };      // px of rock face over the floor below a wall; thin: a wall one tile thick
// How much each set-piece grows from its footprint (data/setPieces.js), standing on the same bottom row.
export const PIECE_GROW = {
  trunk: [1.06, 1.3], stump: [1.12, 1.35], head: [1.15, 1.45], column: [1.1, 1.8], icefall: [1.1, 1.75],
  sarcophagus: [1.06, 1.45], forge: [1.15, 1.45], geode: [1.15, 1.45], basalt: [1.12, 1.8], cairn: [1.1, 1.5],
  pillar: [1.3, 2.9], effigy: [1.06, 1.5], candles: [1, 1.7], saint: [1.15, 2.2], altar: [1, 1.5], bell: [1.1, 1.5],   // 204
};
export const SEE_THROUGH = 0.45;   // a set-piece's opacity while it hides someone, or something to use, behind it
