// Roadmap 167 (Nuno, December 2026: picked fourth of Claude's mine ambience batches): no plain mine floor had anything
// bigger than one tile, so the floors of a band looked alike. Now one to three pieces several tiles big stand on each
// plain floor of a band, its own: fallen trunks and stumps in the Rootways, toppled heads and broken columns in the
// flooded caves, frozen falls in the Frost Halls, sarcophagi in the Crypts... Placed after the rocks with their own
// seed (systems/mine.js genFloor), each tile through standOn, so nothing is ever cut off from the landing; solid, an
// object to the route checks (data/mineTiles.js). Never on a landmark or a lair (they are hand-built). Drawn by
// render/setPieces.js; nothing is saved (floors are rebuilt every visit).
import { TILE } from './tiles.js';
export const PIECE = TILE.setPiece;   // a tile of a set-piece
// Each kind's size in tiles [w, h].
export const PIECE_SIZE = {
  trunk: [3, 2], stump: [2, 2], head: [2, 2], column: [1, 2], icefall: [2, 2], sarcophagus: [2, 1],
  forge: [2, 2], geode: [2, 2], basalt: [1, 2], cairn: [1, 2],
  pillar: [1, 1], effigy: [2, 1], candles: [1, 1], saint: [1, 1], altar: [3, 1], bell: [2, 2],   // 204: the catacombs', placed by hand (data/catacombs.js)
};
// By look: n, how many a floor has [least, most]; kinds, picked in turn; stone, the colour its stone is worked from;
// onRocks, a piece may stand where rocks lay (a floor mostly rock: the rocks under it are gone).
export const SET_PIECES = {
  root: { n: [1, 3], kinds: ['trunk', 'stump', 'stump'], stone: '#7e6a52' },
  flooded: { n: [1, 3], kinds: ['head', 'column', 'column'], stone: '#6a8a84' },
  frost: { n: [1, 3], kinds: ['icefall', 'icefall', 'column'], stone: '#a8c4dc' },
  crypt: { n: [1, 3], kinds: ['sarcophagus', 'sarcophagus', 'column'], stone: '#a8a294' },
  catacomb: { n: [0, 0], kinds: ['pillar', 'effigy', 'candles', 'saint', 'altar', 'bell'], stone: '#a39a88' },   // 204
  magma: { n: [1, 3], kinds: ['forge', 'basalt', 'basalt'], stone: '#4e3a36' },
  crystal: { n: [1, 3], kinds: ['geode', 'geode', 'column'], stone: '#8a76c4' },
  sand: { n: [1, 2], kinds: ['head', 'cairn', 'column'], stone: '#c49a62' },
  tomb: { n: [1, 3], kinds: ['sarcophagus', 'column', 'head'], stone: '#b8955e' },
  sun: { n: [1, 3], kinds: ['sarcophagus', 'column', 'head'], stone: '#b98852' },   // 278
  veins: { n: [1, 2], kinds: ['geode', 'basalt'], stone: '#5a4c78' },
  necropolis: { n: [1, 3], kinds: ['head', 'sarcophagus', 'column'], stone: '#6a7e72' },
  ember: { n: [1, 2], kinds: ['basalt', 'forge'], stone: '#5a4038' },
  slag: { n: [1, 2], kinds: ['forge', 'basalt'], stone: '#4a3a36' },
  bellows: { n: [1, 3], kinds: ['forge', 'forge', 'basalt'], stone: '#7a5a48', onRocks: true },
  peak: { n: [1, 2], kinds: ['cairn', 'basalt'], stone: '#857066' },
  ash: { n: [1, 2], kinds: ['cairn', 'cairn'], stone: '#9a968e', onRocks: true },
  crown: { n: [1, 2], kinds: ['basalt', 'cairn'], stone: '#58504a' },
};
