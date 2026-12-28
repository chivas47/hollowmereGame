// 340: what each festival puts up in the village square, so what its words promise is there to see (data/festivals.js).
// table: the picture that stands where the festival table is (systems/festivals.js opens the festival from it); pieces:
// what else stands about, solid, on the green south of the square ([picture, x, y], its first tile; render/festivalSet.js
// draws them and says how wide they are); lanterns: hung along the bunting, lit after dark. A new festival needs an entry.
export const FESTIVAL_SETS = {
  blossom: { table: 'flowersteps', pieces: [['flowercart', 12, 15], ['flowerarch', 15, 15]] },
  egghunt: { table: 'eggbasket', pieces: [['greategg', 12, 15], ['eggstand', 15, 15]] },
  ribbondance: { table: 'cakes', pieces: [['flowerarch', 12, 15], ['flowercart', 15, 15]] },
  potluck: { table: 'cauldron', pieces: [['longtable', 12, 15], ['longtable', 15, 15]] },
  catch: { table: 'fishrack', pieces: [['fishtubs', 12, 15], ['rowboat', 15, 15]] },
  grangefair: { table: 'grange', pieces: [['grangegold', 12, 15], ['grangered', 15, 15]] },
  weighin: { table: 'scales', pieces: [['harvestcart', 12, 15], ['pumpkins', 15, 15]] },
  mazenight: { table: 'gourds', pieces: [['pumpkins', 12, 15], ['ghostarch', 15, 15]], lanterns: true },
  frostlight: { table: 'froststall', pieces: [['icedeer', 12, 15], ['firtree', 15, 15]], lanterns: true },
  longnight: { table: 'gifts', pieces: [['candletable', 12, 15], ['candletable', 15, 15]], lanterns: true },
};
export const SET_TABLE = { x: 13, y: 11 };   // where the festival table stands (data/maps.js)

// The hedge maze on its night: a lantern on a post by about one in `every` of the hedges you see the front of, and
// a carved pumpkin on a log at the end of a blind way.
export const MAZE_SET = { every: 4 };

// What a piece on the green says when looked at.
export const PIECE_WORDS = {
  flowercart: 'A cart so full of flowers that nobody has worked out how to move it.',
  flowerarch: 'An arch of roses and willow. Everyone walks through it twice.',
  greategg: 'The great egg, repainted every spring. Nobody remembers what is under the paint.',
  eggstand: 'Last year\'s best eggs, on show. These ones are not part of the hunt.',
  longtable: 'Benches are for later. For now it is bowls, bread and a jug of flowers.',
  fishtubs: 'Tubs of ice, tails up. One of them is still arguing.',
  rowboat: 'A rowing boat with a net in it, hauled up for the day and scrubbed for the visitors.',
  grangegold: 'Preserves in rows, pumpkins polished to a shine. The blue rosette is last year\'s.',
  grangered: 'A neighbour\'s display. The jars are turned so every label faces front.',
  harvestcart: 'A cart of the season\'s biggest. The wheels have opinions about it.',
  pumpkins: 'Pumpkins on a bale, too heavy to steal and too good to leave out.',
  ghostarch: 'Two bedsheets and a lantern. They only look at you when you look away.',
  icedeer: 'A deer cut from one block of mere ice. Its breath is only the cold coming off it.',
  firtree: 'A fir from the forest\'s edge, hung with glass and a star that leans a little.',
  candletable: 'The long table, laid for everyone. Someone relights the candles whenever the wind wins.',
};
