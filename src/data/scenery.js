// v195: scenery, so the open ground between places reads as a real countryside rather than bare grass.
// Two kinds, both drawn only (nothing saved, nothing earned):
//   ground cover: small walkable things drawn into the map's background (flower clumps, ferns, mushrooms, pebbles,
//     shells), in patches rather than an even sprinkle, by biome and season (render/scenery.js);
//   props: solid things placed on open ground when a map is built (bushes, boulders, stumps, woodpiles, hay,
//     barrels, planters, flower pots, flower beds), by hand, where someone would have put them or where they would grow.
// The farm has neither: its grass is for the player to farm and build on.

// Biomes: which cover each map grows. Each kind is [name, weight]; rate is the share of open tiles that get
// something, patch how strongly it gathers into patches (0 even, 1 only in patches).
import { TILE } from './tiles.js';
export const BIOMES = {
  meadow:   { kinds: [['flowers', 5], ['clover', 3], ['tall', 3], ['pebbles', 1]], on: TILE.grass },
  lane:     { kinds: [['flowers', 4], ['clover', 2], ['tall', 1], ['pebbles', 2]], on: TILE.grass },
  garden:   { kinds: [['flowers', 7], ['clover', 2], ['tall', 1], ['pebbles', 1]], on: TILE.grass },   // v356: the town's tended verges
  woods:    { kinds: [['fern', 5], ['mushrooms', 2], ['leaves', 3], ['moss', 2], ['flowers', 1]], on: TILE.grass },
  highland: { kinds: [['heather', 4], ['pebbles', 4], ['tall', 2], ['flowers', 1]], on: TILE.grass },
  shore:    { kinds: [['shells', 3], ['pebbles', 3], ['driftwood', 1], ['weed', 2], ['marram', 3]], on: TILE.sand },
  dig:      { kinds: [['pebbles', 5], ['bones', 2], ['driftwood', 1]], on: TILE.sand },   // 271
  dunes:    { kinds: [['scrub', 7], ['chips', 4], ['thorn', 2], ['cactus', 1], ['bones', 1]], on: TILE.sand },
  stone:    { kinds: [['pebbles', 5], ['cracks', 3]], on: TILE.stoneFloor },
  tropic:   { kinds: [['bloom', 4], ['fern', 3], ['tall', 2]], on: TILE.grass },
};

// Per map: the biome, rate (share of open tiles with cover) and patch. keepOff: [x0, y0, x1, y1] boxes left bare
// (the island's farm plot). sand: the biome of its sand, where that is not its ground (274).
export const COVER = {
  wilds:    { biome: 'meadow', rate: 0.22, patch: 0.6 },
  village:  { biome: 'lane', rate: 0.14, patch: 0.7 },
  town:     { biome: 'garden', rate: 0.18, patch: 0.6 },   // v356: more flowers, so the town reads lived in
  mere:     { biome: 'meadow', rate: 0.22, patch: 0.6 },
  railway:  { biome: 'meadow', rate: 0.2, patch: 0.5 },
  forest:   { biome: 'woods', rate: 0.3, patch: 0.5 },
  grove:    { biome: 'woods', rate: 0.32, patch: 0.5 },
  mountain: { biome: 'highland', rate: 0.26, patch: 0.5 },
  beach:    { biome: 'shore', rate: 0.12, patch: 0.4 },
  desert:   { biome: 'dunes', rate: 0.06, patch: 0.95, keepOff: [[8, 32, 18, 32]] },   // 277: the beast's backbone
  digsite:  { biome: 'dig', rate: 0.07, patch: 0.4 },
  quarry:   { biome: 'stone', rate: 0.12, patch: 0.3 },
  gloamwood: { biome: 'woods', rate: 0.3, patch: 0.5 },   // v303
  tangle:   { biome: 'woods', rate: 0.34, patch: 0.4 },
  briarwild: { biome: 'woods', rate: 0.36, patch: 0.4 },   // 203
  mournfield: { biome: 'highland', rate: 0.14, patch: 0.6 },
  island:   { biome: 'tropic', rate: 0.25, patch: 0.5, sand: 'shore', keepOff: [[4, 3, 17, 8], [11, 2, 11, 2], [1, 11, 22, 13]] },
};

// Props, solid, each on an open tile of its map ([kind, x, y]). Tile letters are in PROP_TILES; the art is in
// render/scenery.js. Kept clear of paths' edges where people walk, doors, exits, signs and every neighbour's spots
// (tests/scenery.test.mjs). Trees are the maps' own trees (T), planted in small stands on the widest open ground.
export const PROP_TILES = { tree: TILE.tree, bush: TILE.bush, boulder: TILE.boulder, stump: TILE.stump, woodpile: TILE.woodpile, hay: TILE.hay, barrels: TILE.barrels, planter: TILE.planter, pots: TILE.pots, flowerbed: TILE.flowerbed };   // v356: pots and flower beds
export const PROPS = {
  village: [
    // shrubs along the north row's gardens and the east road's hedge end, a woodpile by Kit's, hay by Tamsin's pens
    ['bush', 4, 1], ['bush', 15, 1], ['bush', 23, 1], ['planter', 19, 6], ['bush', 35, 5], ['woodpile', 33, 6],
    ['hay', 35, 11], ['hay', 35, 12], ['barrels', 23, 12],
    // the green and the lower lane: shrubs, a planter by Rook's, a stump by the pond
    ['bush', 1, 16], ['planter', 16, 19], ['bush', 20, 17], ['bush', 27, 17], ['stump', 28, 24], ['boulder', 37, 25],
    ['bush', 2, 25], ['bush', 13, 25], ['bush', 21, 26], ['bush', 37, 16], ['boulder', 36, 1],
    // stands of trees: the north-east corner, the east lane's verge, the meadow south of the lower lane
    ['tree', 27, 2], ['tree', 31, 1], ['tree', 34, 3], ['tree', 36, 10], ['tree', 35, 15], ['tree', 19, 23], ['tree', 22, 24], ['tree', 27, 26],
    // v356: pots by the north row's and the lower lane's doors
    ['pots', 4, 3], ['pots', 19, 3], ['pots', 3, 19], ['pots', 7, 19], ['pots', 12, 19],
  ],
  town: [   // 205: set out again round the park, the back lane, the tavern's yard and the walled garden
    // the shops: barrels and crates by the store, the smithy's woodpile, planters at the clinic and the museum
    ['barrels', 2, 6], ['woodpile', 36, 5], ['barrels', 32, 6], ['planter', 14, 9], ['planter', 21, 11], ['pots', 31, 6],
    ['pots', 3, 7], ['pots', 17, 7], ['pots', 19, 7], ['pots', 6, 3], ['pots', 15, 3], ['pots', 18, 3],
    // the back lane: beds along it, the orchard trees and the swing
    ['flowerbed', 23, 6], ['flowerbed', 24, 6], ['flowerbed', 25, 6], ['planter', 26, 6], ['bush', 22, 6], ['bush', 28, 6],
    ['tree', 23, 2], ['tree', 26, 2], ['tree', 29, 2], ['tree', 32, 2], ['bush', 22, 1], ['bush', 34, 2], ['stump', 31, 3], ['hay', 34, 11],
    // the museum's lawn and the east side
    ['bush', 23, 10], ['bush', 28, 10], ['tree', 37, 13], ['bush', 37, 11], ['boulder', 33, 9], ['flowerbed', 24, 13], ['flowerbed', 25, 13],
    // the tavern's yard
    ['barrels', 8, 13], ['flowerbed', 3, 13], ['flowerbed', 4, 13], ['tree', 1, 15], ['bush', 9, 16], ['woodpile', 1, 13],
    // the walled garden
    ['flowerbed', 2, 19], ['flowerbed', 3, 19], ['flowerbed', 7, 19], ['flowerbed', 8, 19], ['planter', 4, 22],
    // Aurel and Bryn's cottage and the ground south of it
    ['flowerbed', 19, 13], ['planter', 13, 15], ['pots', 16, 16], ['woodpile', 17, 15], ['bush', 18, 18], ['tree', 17, 22], ['tree', 14, 22], ['bush', 12, 22],
    // round the water: trees on the outside, planting by the benches
    ['tree', 38, 16], ['tree', 38, 20], ['tree', 38, 18], ['tree', 18, 16], ['tree', 28, 21], ['boulder', 35, 15], ['bush', 21, 15], ['bush', 35, 21],
    ['flowerbed', 27, 15], ['flowerbed', 28, 15], ['flowerbed', 29, 15], ['planter', 24, 21], ['planter', 32, 21], ['pots', 26, 17], ['pots', 30, 17],
  ],
  beach: [   // 210: rocks on the old strand, the bank's trees and shrubs, Rook's stores, the point
    ['boulder', 2, 8], ['boulder', 15, 6], ['boulder', 20, 8], ['boulder', 19, 2], ['boulder', 32, 10], ['boulder', 31, 13], ['boulder', 37, 17],
    ['barrels', 5, 5], ['woodpile', 25, 4],
    ['bush', 5, 1], ['bush', 16, 1], ['bush', 23, 1], ['bush', 30, 3], ['bush', 34, 11], ['bush', 34, 6], ['bush', 38, 15], ['stump', 32, 5],
    ['tree', 20, 1], ['tree', 27, 1], ['tree', 31, 1], ['tree', 34, 2], ['tree', 36, 4], ['tree', 37, 6], ['tree', 38, 3], ['tree', 38, 8], ['tree', 36, 8],
  ],
  mere: [
    ['bush', 2, 6], ['boulder', 9, 2], ['bush', 16, 2], ['stump', 30, 2], ['boulder', 34, 4], ['bush', 37, 8],
    ['bush', 2, 14], ['woodpile', 8, 19], ['boulder', 11, 16], ['bush', 34, 18], ['stump', 37, 23], ['bush', 14, 24],
    ['boulder', 24, 25], ['bush', 6, 25], ['bush', 29, 25],
    ['tree', 5, 4], ['tree', 3, 9], ['tree', 12, 23], ['tree', 17, 25], ['tree', 37, 14], ['tree', 32, 1],
  ],
  grove: [
    ['stump', 3, 5], ['boulder', 15, 1], ['bush', 25, 2], ['bush', 36, 6], ['boulder', 23, 9], ['bush', 2, 15],
    ['stump', 9, 16], ['boulder', 16, 15], ['bush', 21, 14], ['stump', 34, 18], ['bush', 37, 9], ['bush', 30, 14],
    ['boulder', 3, 21], ['bush', 15, 21], ['bush', 38, 21],
    ['tree', 28, 21], ['tree', 33, 10], ['tree', 10, 7],
  ],
  island: [   // 274: off the landing, which is the farm's; its plants and old stones: data/isle.js PALMS, DECOR
    ['boulder', 30, 36], ['boulder', 19, 37], ['boulder', 55, 29], ['stump', 37, 17], ['barrels', 38, 16], ['boulder', 56, 6], ['stump', 35, 27], ['stump', 43, 27]],
  digsite: [['barrels', 8, 7]],
  wilds: [['bush', 1, 2], ['stump', 4, 7], ['bush', 2, 10], ['boulder', 6, 12], ['bush', 13, 14], ['bush', 20, 14], ['stump', 22, 10]],
  forest: [['bush', 5, 2], ['stump', 16, 3], ['bush', 21, 5], ['boulder', 5, 10], ['stump', 17, 13], ['bush', 20, 12], ['bush', 3, 4]],
  railway: [['bush', 2, 1], ['woodpile', 11, 4], ['boulder', 17, 2], ['bush', 22, 4], ['bush', 2, 10], ['boulder', 12, 12], ['bush', 19, 13]],
  mountain: [['boulder', 1, 2], ['boulder', 19, 5], ['bush', 1, 7], ['boulder', 8, 12], ['bush', 18, 11], ['boulder', 4, 14]],
};

// 205: the footbridge over the park's pond (walkable; the water runs under it).
export const FOOTBRIDGE = TILE.footbridge;

// 205: streets paved with cobbles, boxes [x0, y0, x1, y1] by map: the paths inside them get stones (render/scenery.js).
// The park's walks, the yard and the back lane stay earth and gravel.
export const PAVED = { town: [[0, 7, 39, 8], [10, 3, 10, 13], [11, 9, 13, 11], [2, 12, 30, 12], [8, 3, 9, 6]], island: [[46, 16, 52, 19], [49, 21, 49, 23]] };   // 274: the Pilots' Court
export const paved = (mapId, x, y) => (PAVED[mapId] || []).some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);

// 205: every prop in the village and the town can be looked at (systems/sights.js). PROP_NOTES says what a particular
// one is, by map and tile; the rest say one of their kind's PROP_WORDS, picked by place, or a season's own.
export const PROP_WORDS = {
  bush: {
    any: ['A round bush, clipped by somebody with more patience than skill.', 'Something small rustles in the bush, then holds very still.'],
    Spring: ['The bush is thick with white blossom. Bees come and go as if it were a shop.'],
    Summer: ['Red berries, bitter ones. The birds have left you the evidence.'],
    Autumn: ['The bush has gone copper all over. A few leaves come away when you lean in.'],
    Winter: ['Snow on top, green underneath. A robin has left its feet all over it.'],
  },
  boulder: { any: ['A boulder older than the town. The path was laid round it, not the other way about.', 'Moss on the shaded side. Children have worn the top smooth.'], Winter: ['A boulder in a cap of snow. Someone has drawn a face on it.'] },
  stump: { any: ['A broad old stump. You count sixty rings and lose your place.', 'A stump, worn to a seat by people waiting for other people.'], Autumn: ['Red-capped mushrooms ring the stump. Nobody here picks those twice.'] },
  woodpile: { any: ['Split alder, stacked bark side up to shed the rain.', 'A tidy woodpile. A wren has moved in at the back.'], Winter: ['The woodpile is down to its last rows. It will do until spring, if spring is prompt.'] },
  hay: { any: ['A bale of hay, still warm in the middle. It smells of last month.', 'The twine on this bale has been tied by someone who learnt knots at sea.'] },
  barrels: { any: ['A barrel and a crate, both empty, both waiting to go back.', 'You knock on the barrel. It is full of something that knocks back a moment later. An echo, surely.'], Autumn: ['The barrel smells of pressed apples. Wasps are taking an interest.'] },
  planter: { any: ['A plank box of flowers, watered this morning.', 'Someone has pushed a hand-written label into the soil: PLEASE DO NOT PICK. PLEASE DO SMELL.'], Winter: ['Evergreen sprigs in the plank box, tied with red wool.'] },
  pots: { any: ['Three clay pots, one glued back together with great care.', 'Flowers in clay pots. The smallest has a thumbprint baked into the rim.'], Winter: ['The pots are packed with straw for the frost, a sprig of green in each.'] },
  flowerbed: { any: ['A flower bed edged with river stones, no two alike.', 'The bed is planted in rows by height, like a school photograph.'], Winter: ['The bed is dug over and asleep. Little sticks mark where everything will be.'] },
};
export const PROP_NOTES = {
  island: {
    '38,16': 'Barrels marked ROOK AND SON, SALT PORK. Something with a beak has been at the lids, and thought better of it.',
    '55,29': 'A black boulder thrown here by the mountain, a very long time ago. You look up at the smoke, just to check.',
  },
  digsite: {
    '8,7': 'A barrel of brushes, all sizes, and a crate of labels. Every label says: PROBABLY A PLATE.',
  },
  beach: {
    '2,8': 'The rock by the water. Its seaward side is a city of limpets, and one of them has just moved.',
    '5,5': 'Rook\'s stores: tar in the barrel, nails in the crate, a sandwich on the lid from some time ago.',
    '25,4': 'Driftwood stacked to dry for the fire. It is an unwritten rule that you bring one and burn one.',
    '37,17': 'Someone has cut names into this rock, each with a year. The oldest is only a bird now, and a 4.',
  },
  town: {
    '2,6': 'Fenn\'s deliveries. The crate is stamped THIS WAY UP on all six sides.',
    '36,5': 'Corvin\'s forge wood, sorted by how angry it burns.',
    '32,6': 'Scrap for the forge: hinges, a kettle, half a gate. All of it will be something else by spring.',
    '14,9': 'The clinic\'s planter: chamomile, mint and feverfew. Maren calls it the cheap half of the pharmacy.',
    '21,11': 'The museum\'s planter. A label gives the Latin name, the common name, and Aldous\'s opinion.',
    '31,6': 'Three pots by the forge wall, where it is always warm. They flower a month early and look smug about it.',
    '18,3': 'Juno\'s pots. A spare key hides under the middle one. Everyone knows. Nobody would.',
    '6,3': 'Pell\'s pots, each with a pupil\'s name on it. Pip\'s has been overwatered with love.',
    '15,3': 'Lio talks to these. He says the left one prefers waltzes.',
    '34,11': 'A bale left out for the coach horses. There have been no coach horses for years. The deer are not complaining.',
    '31,3': 'The stump of the old meeting tree. Every quarrel in town was once settled under it, or started.',
    '33,9': 'The founder\'s stone, or a rock. The museum says rock. The tavern says founder\'s.',
    '8,13': 'Hob\'s empties, rinsed and stacked. The crate says RETURN TO MERE HOUSE, which burnt down in your grandfather\'s day.',
    '1,13': 'Wood for the Lantern\'s hearth. A slate counts the winters it has never once gone out: 41.',
    '13,15': 'Bryn\'s planter: sage, rue and one carrot, Pip\'s, not to be moved.',
    '16,16': 'A small boot has been planted up along with the pots. It is doing better than they are.',
    '17,15': 'Aurel splits wood to think. By the size of the pile there has been a good deal to think about.',
    '35,15': 'The flat rock by the pond. Still warm where somebody has just been sitting.',
    '26,17': 'Pots by the bandstand steps, set there to stop dancers going in the water. It has worked, mostly.',
  },
};

// 354: the garden beds that grow roses, by their top left tile (Hester's); every other bed is a kitchen garden (render/street.js).
export const ROSE_BEDS = { village: [[2, 22]] };
