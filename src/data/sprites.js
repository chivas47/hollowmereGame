// v77: the layout of each PNG sprite sheet in assets/sprites/ (render/sheets.js loads them). See assets/sprites/README.md.
// person3.png (183f): the farmer and every neighbour, part by part. Its layout is generated with the sheet by
// tools/sprites/person_full.py into data/personSheet3.js; data/people.js turns a look into the bands to draw.
export { PERSON } from './person.js';
import { MONSTER_LAYERS } from './monsterSheet.js';

// v297: every PNG in assets/sprites/, preloaded at boot (render/sheets.js preloadSheets) so no sheet arrives mid-play and
// sends cached backgrounds back to be redrawn. tests/sheets.test.mjs keeps this list in step with the folder.
import { PERSON as PERSON_DRAWN } from './person.js';
export const SHEETS_IDLE = [];   // 183f: one person sheet, the one drawn
export const SHEET_FILES = ['films', 'bones', 'quarry-floor', 'alders', 'animals', 'beams', 'birds', 'buildings', 'buildings-night', 'buildings-winter', 'bunting', 'cover', 'mounds', 'wayside', 'lights', 'cave-ember', 'cave-peak', 'cave-root', 'cave-flooded', 'cave-frost', 'cave-crypt', 'cave-catacomb', 'cave-magma', 'cave-crystal', 'cave-tomb', 'cave-veins', 'cave-necropolis', 'cave-slag', 'cave-bellows', 'cave-ash', 'cave-crown', 'cave-rock', 'cave-sand', 'cave-sun', 'cave-sewer', 'children', 'crops', 'debris', 'ducks', 'dunes-bits', 'dunes-gate', 'dunes-palms', 'dunes-ribs', 'dunes-rock', 'dunes-ruins', 'dunes-sand', 'dunes-sisters', 'dunes-sun', 'dunes-vault', 'dunes-wagon', 'fences', 'fixtures', 'floors', 'forage', 'furniture', 'gear', 'goods', 'graveyard', 'items', 'lair', 'lair-fx', 'falls-rock', 'falls-water', 'room-attic', 'room-cave', 'room-greenhouse', 'room-shed', 'room-shrine', 'room-stands', 'room-sun', 'thicket', 'giants', 'glow', 'greenhouse', 'guardians', 'isle', 'monsters', 'packet', 'pens', PERSON_DRAWN.sheet, 'pets', 'placed', 'props', 'ranch-fence', 'soil', 'statues', 'terrain-autumn', 'terrain-spring', 'terrain-summer', 'terrain-winter', 'tools', 'trees', 'variants', 'wallpapers', 'woods', 'weapons', 'weapons-held', 'dusk', 'scenery', 'pieces'];   // 97b: dusk; scenery: render/scenery.js props
export const SHEETS_LATE = ['guardians'];   // 307: loaded after the rest: over 40% of all the art's download, and seen only in the guardians' rooms

// v80 monsters.png: 24x24 frames, 4 columns (v265, 87c1: the animation frames; the slime's resting, landing, taking
// off, mid-hop); one band per shape and layer, tinted like the person sheet: body to the monster's colour (white while
// hurt), glow to the kind's glow colour, line (the outline) to a dark shade of the body, or to rim: a lighter outline
// so a dark kind reads on a dark floor; ink as is. Flyers are drawn at rest height. Per kind: shadow [dx, width,
// alpha], its footprint for the lighting engine's shadow (data/casters.js creatureCaster, roadmap 179), bob: the speed of the 2 px rise and fall (0: none), sway: the speed of a 1 px
// side to side.
// 301 crops.png: a row a crop, in this order (seeds that only ever turn into another crop have none: mixed). Frames are
// 16 x 32, the lower half over the tile, the upper one rising behind it. item: what you pick, as the Bag and the shops
// show it, in the lower half of its frame (none for seeds that grow something else). Everything is drawn in full
// colour, so any frame can be painted by hand. A new crop goes at the end of the order, with its row (tools/sprites/crops.py).
export const CROPS_SHEET = {
  sheet: 'crops', w: 16, h: 32, cols: { seed: 0, sprout: 1, young: 2, grown: 3, ripe: 4, dead: 5, item: 6 },
  order: [
    'turnip', 'radish', 'carrot', 'beet', 'celeriac', 'onion', 'garlic', 'potato', 'sweetpotato', 'melon', 'pumpkin',
    'squash', 'gleamfruit', 'cardoon', 'lettuce', 'redcabbage', 'kale', 'frostkale', 'broccoli', 'pakchoi', 'rubystalk', 'wheat',
    'corn', 'buckwheat', 'fiberseed', 'fava', 'snappea', 'tomato', 'cucumber', 'pepper', 'aubergine', 'lingon', 'blackcurrant',
    'strawberry', 'blackgrape', 'bluebell', 'primrose', 'cornflower', 'marigold', 'dahlia', 'wildspring', 'wildsummer', 'wildautumn', 'wildwinter',
  ],
};

// 302 items.png: the picture of each item that has no sheet of its own, 16 x 16, ten a row, in this order. Drawn in full
// colour, so any frame can be painted by hand. A new item goes at the end, with its drawing (tools/sprites/items.py).
export const ITEMS_SHEET = {
  sheet: 'items', size: 16, per: 10, rev: '430',   // rev: a new one whenever the order changes (render/sheets.js CHECK)
  order: [
    'minnow', 'gudgeon', 'loach', 'dace', 'perch', 'rudd', 'trout', 'char', 'pike', 'grayling',
    'carp', 'koi', 'snoweel', 'whitefish', 'sprat', 'pilchard', 'snapper', 'flatfish', 'bluefin', 'inkfish',
    'blowfish', 'octopus', 'firefin', 'lanternray', 'dunedarter', 'stingcarp', 'redfin', 'riverbass', 'shad', 'runsalmon',
    'stripetrout', 'goldfin', 'mudcat', 'lakecarp', 'bullhead', 'chub', 'lakebass', 'mooncarp', 'sturgeon', 'reedperch',
    'mereel', 'frostpike', 'glideskip', 'gutterpike', 'crookcarp', 'blindfin', 'stonescale', 'pearlgill', 'crayfish', 'snail',
    'winkle', 'mossjaw', 'sunfin', 'duskangler', 'frostcrown', 'plum', 'loquat', 'fig', 'nectarine', 'pear',
    'persimmon', 'egg', 'duckegg', 'bigegg', 'mossegg', 'cowmilk', 'goatmilk', 'feather', 'wool', 'luckypaw',
    'truffle', 'stone', 'copper', 'iron', 'gold', 'umbrite', 'copperbar', 'ironbar', 'goldbar', 'umbritebar',
    'coal', 'cinder', 'wood', 'hardwood', 'fiber', 'cloth', 'prizeticket', 'mysterybox', 'chitin', 'leatherwing',
    'boneshard', 'wispsilk', 'sunmote', 'gloommote', 'gel', 'quartz', 'violet', 'ambergem', 'frosttear', 'emberquartz',
    'tidestone', 'heartstone', 'starstone', 'geode', 'frostgeode', 'magmageode', 'tinspoon', 'seaglass', 'claysherd', 'flintpoint',
    'marshcoin', 'strawdoll', 'coilfossil', 'fernfossil', 'bonewhistle', 'hornedskull', 'oldanchor', 'bronzebell', 'runetablet', 'elderegg',
    'sunmask', 'stormcell', 'bouquet', 'pendant', 'shadowlantern', 'gildedgourd', 'driftwood', 'wetpaper', 'glass', 'oldboot',
    'bait', 'wildbait', 'butter', 'cheese', 'mayo', 'oil', 'honey', 'syrup', 'flour', 'sugar',
    'duckmayo', 'mossmayo', 'truffleoil', 'slimeegg',
    // 430: kit things that never stand on a tile as themselves (what goes on soil, a pot for the water, a charm), as kit_<key>
    'kit_booster', 'kit_booster2', 'kit_booster3', 'kit_tonic', 'kit_tonic2', 'kit_mulch', 'kit_mulch2', 'kit_crabpot', 'kit_homecharm',
  ],
};

// 302c goods.png: what artisan goods come in, a row a kind (data/bag.js MADE_FROM, without its _), 16 x 16 columns back,
// fill (greys, tinted to the ingredient's colour), front. render/madeArt.js puts the ingredient's own picture at each of
// holds.at (x, y, w, h), between fill and front, or on the front when it is a label. half: at half its size; cure: browned.
export const GOODS_SHEET = {
  sheet: 'goods', size: 16,
  order: ['jar', 'wine', 'juice', 'dried', 'smoked', 'roe', 'aged', 'honey', 'packet'],
  holds: {
    jar: { at: [[2, 5, 12, 9]] },
    wine: { at: [[4, 8, 8, 6]], half: true, label: true },
    juice: { at: [[4, 7, 8, 6]], half: true, label: true },
    dried: { at: [[0, 4, 8, 8], [8, 4, 8, 8], [4, 7, 8, 8]], half: true, cure: { colour: '#8a5a34', much: 0.3, dark: 0.85 } },
    smoked: { at: [[0, 0, 16, 16]], marks: true, cure: { colour: '#c07a3c', much: 0.5, dark: 0.9 } },
    roe: { at: [[4, 9, 8, 5]], half: true, label: true },
    aged: { at: [[4, 7, 8, 6]], half: true, label: true },
    honey: { at: [[4, 7, 8, 6]], half: true, label: true },
    packet: { at: [[3, 5, 10, 8]], half: true, label: true },   // a seed packet: its crop, or the first of a wild mix
  },
};

// v82 forage.png: 16x16 frames over the tile, 8 a row, in this order (forage not listed is drawn in code).
export const FORAGE_SHEET = {
  sheet: 'forage', size: 16, per: 8,
  order: ['leek', 'sorrel', 'berry', 'thyme', 'mushroom', 'rosehip', 'frostroot', 'icemoss', 'clam', 'cockle', 'coral', 'urchin',
    'spiralshell', 'morel', 'fiddlehead', 'chanterelle', 'hazelnut', 'holly', 'narcissus', 'vetch', 'frostberry', 'dandelion',
    'fireberry', 'wildplum', 'snowyam', 'crocus', 'cragleek', 'hillgrape', 'bramble', 'woodear', 'glademint', 'trackpoppy',
    'cinderberry', 'mistlily', 'oyster', 'mussel', 'moonshell', 'milkhusk', 'firewort', 'moonorchid', 'pricklefruit', 'dunedate'],
};
// v82 trees.png: fruit trees, 24x32 frames (columns: stages 0 to 4, then bare in winter); origin: the frame's top-left
// from the tile's. Bands: leaf (tinted to the fruit's leaf colour), ink (trunk, snow). Fruit is drawn in code.
// 304: drawn again as 48 x 64 cells placed as WOODS_SHEET's: a row per tree (data/trees.js TREES), stages 0 to 4 for each season in
// turn, then one fruit (its middle at `middle`), hung at the tree's spots (px in the cell).
export const TREES_SHEET = { sheet: 'trees', w: 48, h: 64, dx: 16, dy: 48, stages: 5, fruit: 20, middle: [24, 32],
  rows: ['plumtree', 'loquattree', 'figtree', 'nectarinetree', 'peartree', 'persimmontree'],
  spots: { plumtree: [[17, 31], [30, 28], [24, 37]], loquattree: [[15, 33], [32, 32], [24, 38]], figtree: [[16, 39], [32, 38], [24, 45]],
    nectarinetree: [[14, 31], [34, 31], [24, 27]], peartree: [[20, 30], [28, 34], [24, 23]], persimmontree: [[14, 32], [34, 31], [24, 35]] } };

// v83 debris.png: 16x16 frames over the tile, a column per kind in this order (colours drawn in). 334: under each kind
// its looks, from the top row (looks: how many, one if not listed); the same again under snow from row `winter`.
export const DEBRIS_SHEET = { sheet: 'debris', rev: 418, size: 16, rows: 8, winter: 4,
  order: ['grass', 'weeds', 'stone', 'twig', 'stump', 'copperrock', 'ironrock', 'crate', 'alderstump', 'meteorite'],
  looks: { grass: 2, weeds: 3, stone: 4, twig: 4, stump: 2, copperrock: 2, ironrock: 2, alderstump: 2 } };
// 418 cover.png: the open country's ground cover (render/scenery.js), 16x16 cells: a row per kind, then its rows for a
// season or for snow where it has them ('fern-Autumn', 'moss-snow'; the plain row for the rest), `looks` across.
export const COVER_SHEET = { sheet: 'cover', rev: 418, size: 16, looks: 4,
  rows: ['flowers', 'flowers-Summer', 'flowers-Autumn', 'clover', 'tall', 'tall-Summer', 'tall-Autumn', 'pebbles', 'pebbles-snow', 'fern', 'fern-Autumn',
    'mushrooms', 'mushrooms-Autumn', 'leaves', 'leaves-Autumn', 'moss', 'moss-snow', 'heather', 'heather-Spring', 'heather-Autumn', 'twigs', 'shells', 'weed',
    'driftwood', 'marram', 'marram-snow', 'cracks', 'bloom'] };
// 419 mounds.png: what shows of a creature under the ground (render/sprites.js drawMound), a row a look: its kind's own if
// it has one, else its data's `mound` (earth, lava). y, w, h: its first cell; the ground is under row h - 3. Across, in
// frames: go (travelling, looped), up (coming up, in step with the tell) and in (closing over one that digs down).
export const MOUNDS_SHEET = { sheet: 'mounds', rev: 419, w: 720, h: 128, foot: 3, frames: { go: [0, 4], up: [4, 4], in: [8, 2] },
  rows: { earth: { y: 0, w: 24, h: 20 }, lava: { y: 20, w: 24, h: 20 }, mole: { y: 40, w: 24, h: 20 }, beetle: { y: 60, w: 24, h: 20 }, rootgnawer: { y: 80, w: 72, h: 48, wide: 48, tall: 24 } } };
// 419 wayside.png: small things that stand by the ways (render/wayside.js), 24x40 cells with the tile at their foot, a
// column each; the second row is winter's. stands: how wide it meets the ground and how tall it is, for its shadow.
export const WAYSIDE_SHEET = { sheet: 'wayside', rev: 419, w: 24, h: 40,
  order: ['sign-right', 'sign-left', 'sign-up', 'sign-down', 'notice', 'trunk', 'gocart', 'barrow', 'bucket', 'saucer', 'barrel', 'slates', 'campfire', 'skep', 'easel',
    'stake', 'stake2', 'stool', 'orecart', 'suitcase', 'cairn', 'cross', 'trough', 'blessing', 'blessing-warm', 'rubble', 'herbs', 'crates', 'plaque', 'minecart'],
  stands: { 'sign-right': [6, 20], 'sign-left': [6, 20], 'sign-up': [6, 24], 'sign-down': [6, 24], notice: [18, 24], trunk: [22, 12], gocart: [20, 14], barrow: [18, 16], bucket: [10, 14],
    saucer: [20, 3], barrel: [13, 15], slates: [18, 14], campfire: [18, 6], skep: [14, 20], easel: [14, 20], stake: [4, 18], stool: [18, 10], orecart: [18, 16], suitcase: [18, 12], cairn: [18, 14],
    rubble: [20, 12], herbs: [20, 14], crates: [20, 18], plaque: [8, 20], minecart: [18, 14] } };
// 424 lights.png: what gives light (render/lights.js, tools/sprites/lights.py). Three bands of h rows, the first two tinted
// to a piece's colours by ramps; a fixture stands on the last row of its band. at: a fixture's first column, how wide it is,
// and the px from its tile to that column. tall: how high it stands, for its icon. lit: the flames in it, [kind, x, y] from its corner. Under the bands the
// flames: [first row, w, h], `frames` across, `beat` of them a second. furniture: which fixture a shape you can buy is.
export const LIGHTS_SHEET = { sheet: 'lights', rev: 424, w: 334, height: 213, h: 48, layers: ['main', 'second', 'ink'], frames: 4, beat: { fire: 8, wick: 5 },
  at: { hearth: [0, 36, -2], smallhearth: [36, 18], stove: [54, 18], range: [72, 34], pot: [106, 10, 0], forge: [116, 52, -2], floorlamp: [168, 18], tablelamp: [186, 18],
    oillamp: [204, 12, -6], walllantern: [216, 20], standlantern: [236, 18], candle: [254, 13, -5], candelabrum: [267, 18], candlestand: [285, 18], stubs: [303, 13, 0], gravelamp: [316, 18] },
  tiles: { sconce: ['torch', 4, -1], brazier: ['pit', 1, -6], gravelamp: ['lamp', 5, 0], campfire: ['pit', 1, -3] },   // the flame over a tile that burns, from its corner
  tall: { smallhearth: 30, stove: 31, floorlamp: 31, tablelamp: 28, standlantern: 31, candelabrum: 28 },
  lit: { hearth: [['log', 9, 30]], smallhearth: [['small', 4, 33]], stove: [['grate', 5, 38]], range: [['grate', 23, 38]], forge: [['coals', 11, 33]],
    walllantern: [['wick', 10, 37]], standlantern: [['wick', 10, 28]], candle: [['wick', 3, 33]], candelabrum: [['wick', 1, 20], ['wick', 7, 18], ['wick', 13, 20]],
    candlestand: [['wick', 0, 24], ['wick', 3, 22], ['wick', 7, 20], ['wick', 11, 23], ['wick', 14, 25]], stubs: [['wick', 4, 34]] },
  flames: { log: [144, 18, 12], pit: [156, 14, 14], small: [170, 10, 9], grate: [179, 7, 4], coals: [183, 30, 6], torch: [189, 8, 11], wick: [200, 3, 5], lamp: [205, 6, 8] },
  furniture: { hearth: 'smallhearth', stove: 'stove', floorlamp: 'floorlamp', tablelamp: 'tablelamp', candles: 'candelabrum', lantern: 'standlantern' },
  things: { candle: 'candle', lamp: 'oillamp' } };   // what stands on a table (render/decor/things.js)
// 316: two sheets to paint on (art/README.md, "The films and the great skeleton"), first drawn by render/showArt.js.
// films.png: a row a film in the order of FILMS (data/theatre.js), its shots left to right, each shot's frames side by
// side. w, h: one frame; ms: how long a frame and a shot stay on the screen.
export const FILM_SHEET = { sheet: 'films', w: 132, h: 25, shots: 3, frames: 2, ms: { frame: 450, shot: 4500 } };
// The column of the frame showing at a time in ms.
export const filmFrame = (t, F = FILM_SHEET) => (Math.floor(t / F.ms.shot) % F.shots) * F.frames + (Math.floor(t / F.ms.frame) % F.frames);
// bones.png: the museum's great skeleton on its plinth, whole. It stands on the bottom of its 4 x 2 tiles, in their middle.
export const BONES_SHEET = { sheet: 'bones', w: 80, h: 60 };
// v83 giants.png: giant crops, 48x48 frames over their 3x3 tiles, a column per shape. Bands: fruit (tinted to the
// crop's colour), line (its line colour), ink (stems, leaves). No sheet draws a ground shadow: the lighting engine casts them (roadmap 179).
export const GIANTS_SHEET = { sheet: 'giants', size: 48, layers: ['fruit', 'line', 'ink'], cols: { pod: 0, round: 1, leafy: 2 } };

// v84 placed.png: crafted objects; furniture.png: furniture by shape. 16x32 frames, the tile at the bottom
// (origin: the frame's top-left from the tile's), one row in this order (kinds not listed are drawn in code).
// placed.png colours are drawn in; furniture.png bands: main (tinted to its first colour), second (its second), ink.
export const PLACED_SHEET = {
  sheet: 'placed', w: 16, h: 48, origin: [0, -32], rev: '300',   // rev: a new one whenever the order changes (render/sheets.js CHECK)
  order: ['emberbomb', 'blastbomb', 'greatbomb', 'slimepress', 'chest', 'bigchest', 'sign', 'farmcomputer', 'minibin', 'sprinkler',
    'sprinkler2', 'sprinkler3', 'crock', 'churn', 'vat', 'brewbarrel', 'eggpress', 'loom', 'oilpress', 'beebox', 'gemcopier', 'dryer',
    'mushroomlog', 'incubator', 'silo', 'smoker', 'furnace', 'kiln', 'lightningrod', 'lantern', 'seedmaker', 'gardenpot', 'stoneowl', 'oddfigure',
    'paperlantern', 'skep', 'bench', 'weathervane', 'surveymap', 'stilllife', 'modelboat',   // 137c, 145: the lantern and order keepsakes
    'recycler',   // the recycler had no art (drawn as a crock)
    'lantern.lit', 'paperlantern.lit', 'furnace.lit', 'kiln.lit', 'smoker.lit'],   // 298: alight; the kind itself is out
};
export const FURN_SHEET = {
  sheet: 'furniture', rev: 424, w: 16, h: 32, origin: [0, -16], layers: ['main', 'second', 'ink'],
  order: ['tv', 'chair', 'armchair', 'sofa', 'stool', 'table', 'roundtable', 'desk', 'endtable', 'plant',
    'cactus', 'flowers', 'tallplant', 'rug', 'roundrug', 'bookcase', 'dresser', 'clock', 'globe', 'barrel', 'easel', 'sewing',
    'dyepots', 'mannequin', 'chest',
    'chair.side', 'chair.back', 'armchair.side', 'armchair.back', 'sofa.side', 'sofa.back', 'rocker.side', 'rocker.back',   // v209: seats turned (data/furniture.js TURNS)
    'bed', 'wardrobe', 'hutch', 'crates', 'bench', 'shelf', 'vase', 'rocker', 'piano', 'fishbowl',   // v331 (roadmap 114): the room sets' shapes, after the rest
    'painting', 'portrait', 'wallclock', 'wallshelf', 'wallmap', 'herbs', 'wallmirror', 'flowerframe'],   // 137b: on the walls
};

// v85 terrain-<season>.png: outdoor ground as Wang 2-corner ("dual grid") tile sets, full colour, one sheet per season.
// One 4x5 block of 16px tiles per terrain in order. Rows 0-3: tile i has the terrain in its corners NW*1 + NE*2 + SW*4
// + SE*8, at column i % 4, row i / 4; drawn centred on the corners between four world tiles. Row 4: four more full
// tiles. A map's base terrain (grass, or its ground) fills every tile; the others are laid over it in the order of over.
export const TERRAIN_SHEET = {
  sheet: (season) => `terrain-${season.toLowerCase()}`, size: 16,
  order: ['grass', 'path', 'sand', 'quarry', 'water'], over: ['grass', 'sand', 'quarry', 'path', 'water'],
};

// v87 cave-<theme>.png: cave ground per theme (CAVE_COLS in render/tiles.js; rock when none) in the terrain layout:
// the floor (base, full tiles only) and walls ('X' tiles) laid over it.
export const CAVE_SHEET = { sheet: (theme) => `cave-${theme || 'rock'}`, size: 16, order: ['floor', 'wall'], over: ['wall'] };
// v87, 332: wallpapers.png and floors.png: one swatch per WALLPAPERS and FLOORS entry (data/furniture.js), in order, 64 px
// before it repeats. A wallpaper is a wall two tiles high, then (row 32) one a tile high. rev: raise it when the layout changes.
export const DECOR_SHEETS = { walls: 'wallpapers', floors: 'floors', size: 64, wallH: 48, low: 32, rev: 332 };
// 332 beams.png: the timber of a room's walls (render/roomShell.js). [x, y, w, h] each. across and along: the grain, 64 px
// before it repeats; edge and corner: laid over it on half a tile that ends there.
export const BEAMS_SHEET = { sheet: 'beams', rev: 332, w: 128, h: 64, across: [0, 0, 64, 16], along: [64, 0, 16, 64],
  edge: { left: [80, 0, 8, 8], right: [80, 8, 8, 8], foot: [80, 16, 8, 8], head: [80, 24, 8, 8] },
  corner: { headLeft: [80, 32, 8, 8], headRight: [80, 40, 8, 8], footLeft: [80, 48, 8, 8], footRight: [80, 56, 8, 8] },
  end: [96, 0, 16, 16], postLeft: [96, 16, 3, 16], postRight: [100, 16, 3, 16], stripUp: [104, 16, 3, 16], stripAcross: [96, 36, 16, 3], out: [112, 48, 16, 16] };

// v88, 271: every building at full size, as it is in summer, in snow, and its windows lit; the same layout in all three.
// Built with data/buildings.js from art/buildings/ (tools/sprites/building_sheet.py).
export const BUILDING_SHEETS = { summer: 'buildings', winter: 'buildings-winter', night: 'buildings-night' };

// v89 props.png: things on cave and special tiles (render/tiles.js PROP_ART) without their ground, 16x16 over the tile,
// one row in this order ('{' is drawn in code since 215, render/banks.js, and '~' since 234, render/caveSheets.js; '¢' and '§' since 338, render/visitors.js: they keep their columns; props not listed, the ones that change with the place or season, are drawn in code).
// greenhouse.png: the greenhouse floor: its soil bed, then the boards on even and odd columns.
export const PROPS_SHEET = {
  sheet: 'props', size: 16,
  order: ['~', '>', '=', 'r', 'c', 'i', '%', '*', '#', 'U', '^', '!', 'L', 't', '$', '|', '}', ';', '{', '?', '¢', '§', '¤'],
};
// scenery.png (tools/sprites/scenery.py): the scenery props of render/scenery.js, 16x16 over the grass with no ground,
// a column per prop in this order and a row per season (rows: data/seasons.js names; winter is the snowy one).
export const SCENERY_SHEET = { sheet: 'scenery', size: 16, order: ['ƃ', 'ǫ', 'ƫ', 'ǥ', 'ȟ', 'ȸ', 'ƥ', 'ǒ', 'ǚ', 'ƿ'], rows: ['Spring', 'Summer', 'Autumn', 'Winter'] };
// pieces.png (tools/sprites/pieces.py, from tools/sprites/dump_pieces.mjs): the rest of the props of render/tiles.js
// PROP_ART, 16x16 over the tile, one row. A prop that never changes has one frame under its own tile character. The
// surfaces that join and vary per tile are drawn from frames named here and picked in render/tiles.js PIECE_PICK: a
// few variants of each, picked by place, with their edges laid over them where they meet other ground.
const four = (k, end = '') => [0, 1, 2, 3].map((v) => `${k}${v}${end}`);
export const PIECES_SHEET = { sheet: 'pieces', size: 16, names: [
  'ǩ', 'ȵ', 'ɧ', 'ʉ', 'ʏ', 'ʐ', 'ʒ', 'ʑ', 'ʎ', 'ʓ', 'ʔ', 'ɩ', 'ɪ', 'ɬ', 'ɫ', 'ʙ', 'ʄ', 'ɦ', 'Ɋ', 'Ɍ', 'Ʉ', 'Ʌ', 'ȿ', 'ɀ',
  'ǧ', 'ƀ', 'ɓ', 'ɗ', ...['Spring', 'Summer', 'Autumn', 'Winter'].flatMap((s) => [0, 1, 2].map((n) => `reeds${n}${s}`)), 'ʂ', 'ʩ', 'ʪ', 'ʫ', 'ʬ', 'ʭ', 'ʮ', 'ʯ', 'ʰ', 'ʳ', 'ʴ', 'ʵ', 'ʶ',
  'bridgeH', 'bridgeV', 'bubbles',   // over still water, which is drawn whole (314: render/caveSheets.js)
  ...four('sand'), 'sandUp', 'sandDown', 'sandLeft', 'sandRight', 'giving', 'sinkhole',
  'ᚦ', 'ᚱ', 'ᚲ', 'ᚹ', 'ᚨ', 'ᚴ', 'ᛏ',    // 203
  ...['', 's'].flatMap((s) => [0, 1, 2, 3, 4, 5].map((n) => `tussock${n}${s}`)),   // 314: render/briarwild.js HUMPS, s: under snow
  'ᛇ', 'ᛉ', 'ᚺ', 'ᛊ', 'ᚾ', 'ᛟ', 'ᛁ', 'ᛃ', 'ᛚ', 'ᛞ', 'ᚷ', ...four('mound'), ...four('flags'), 'ᛖ', 'ᚢ', 'ᛈ', 'ᛋ', 'ᚠ',   // 204
  ...four('slag'), ...four('crumble'), ...four('bones'), ...four('ledge'),
  'ɤ', 'flagsEdge1', 'flagsEdge2', 'flagsEdge3', 'flagsEdge4', 'flagsEdge5', 'flagsEdge6', 'flagsEdge7', 'flagsEdge8', 'flagsEdge9', 'flagsEdge10', 'flagsEdge11', 'flagsEdge12', 'flagsEdge13', 'flagsEdge14', 'flagsEdge15', 'railUp', 'railDown', 'railLeft', 'railRight', 'railPost', 'ψ', 'ʇ',   // 272
] };
// 97b dusk.png: the Duskmarch's tiles (tools/sprites/dusk.py), 16x16 over the tile, no ground; row 0 as drawn, row 1
// winter. names: the columns in order. Its weeds, headstones, railing and dead trees are idle since 272; crypt roofs
// and fronts a piece by their place along the crypt (data/duskmarch.js cryptPart).
export const DUSK_SHEET = { sheet: 'dusk', size: 16, names: ['weeds0', 'weeds1', 'weeds2', 'stone0', 'stone1', 'stone2', 'stone3', 'stone4',
  'roofL', 'roofM', 'roofC', 'roofR', 'frontL', 'frontM', 'frontC', 'frontR', 'door', 'doorOpen', 'railing', 'tree0', 'tree1', 'tree2',
  'chest', 'chestOpen', 'coffin', 'sarcophagus', 'sarcophagusOpen'] };
// 272 graveyard.png: what stands in Mournfield (tools/sprites/graveyard.py; render/graveyard.js): 32 x 64 cells, the thing's own
// tile at (dx, dy) in each; row 0 as drawn, row 1 winter. names: the columns in order.
export const GRAVE_SHEET = { sheet: 'graveyard', w: 32, h: 64, dx: 8, dy: 48, names: [
  'slab', 'slabCross', 'slabSkull', 'slabTwin', 'slabBroken', 'slabLean', 'crossStone', 'crossCeltic', 'crossWood', 'crossWoodLean', 'fieldstone', 'obelisk', 'urn', 'angel', 'named',
  'soldierS', 'soldierN', 'soldierE', 'motherS', 'motherN', 'motherE', 'childS', 'childN', 'childE', 'monkS', 'monkN', 'monkE', 'lamp', 'lampLit', 'tomb', 'tombOpen', 'gateL', 'gateR',
  'gateOpenL', 'gateOpenR', 'wallA0', 'wallA1', 'wallA2', 'wallV0', 'wallV1', 'ruinA0', 'ruinA1', 'ruinA2', 'ruinA3', 'ruinA4', 'ruinA5', 'ruinV0', 'ruinV1', 'ruinV2', 'ruinV3', 'pillar0',
  'pillar1', 'pillar2', 'cryptL', 'cryptM', 'cryptC', 'cryptR', 'cryptDoor', 'cryptDoorOpen', 'yew0', 'yew1', 'yew2', 'yew3'] };
// 272 thicket.png: the Duskmarch's dead trees and thick weeds (tools/sprites/thicket.py; render/thicket.js), laid out as graveyard.png.
export const THICKET_SHEET = { sheet: 'thicket', w: 48, h: 64, dx: 16, dy: 48, names: [
  'dead0', 'dead1', 'dead2', 'dead3', 'dead4', 'dead5', 'weeds0', 'weeds1', 'weeds2', 'weeds3', 'weeds4', 'weeds5'] };
// 281 woods.png: the trees and undergrowth of every other wood (tools/sprites/woods.py; render/woods.js), laid out the same way;
// rows: spring, summer, autumn, winter.
export const WOODS_SHEET = { sheet: 'woods', w: 48, h: 64, dx: 16, dy: 48, names: [
  'oak', 'beech', 'fir', 'fir2', 'pine', 'gnarl', 'yew', 'birch', 'maple', 'thorn', 'spruce', 'hazel', 'holly', 'elder', 'bracken', 'sapling', 'gorse', 'briar', 'fern', 'bilberry', 'dogrose'] };
// 272 lair.png: what stands in a guardian's room to help you (tools/sprites/lairs.py; render/lairArt.js): a row per guardian, feet at
// (x, y) in each cell; columns: just used (two, turn about), coming back, ready (two, turn about). lair-fx.png: what blows
// leave: a row per effect, four pictures moving and the four again a little changed; a chain link in eighths of a half turn.
export const LAIR_SHEET = { sheet: 'lair', w: 48, h: 64, x: 24, y: 60, used: [0, 1], half: 2, ready: [3, 4], rows: [
  'rootgnawer', 'mossmother', 'rimehorn', 'boneabbot', 'emberwyrm', 'prismgolem', 'tombking', 'drownedregent', 'thornback', 'gravewarden'] };
export const LAIR_FX = { sheet: 'lair-fx', size: 32, x: 16, y: 28, columns: 8, rows: [
  'flame', 'steam', 'crest', 'tide', 'bone', 'spear', 'thorn', 'grave', 'moss', 'wasps', 'light', 'bones', 'icicle', 'boulder', 'linkFlat', 'linkEdge', 'shackle', 'dark'] };
export const GREENHOUSE_SHEET = { sheet: 'greenhouse', size: 16 };

// v90 tools.png: hotbar tools and the extra weapons held in hand, 16x16, one row in this order, colours drawn in.
// packet.png: the seed packet in bands like the furniture: main (tinted to the crop's colour), second (its top colour,
// or its colour), ink.
export const TOOLS_SHEET = { sheet: 'tools', size: 16, tiers: 5, order: ['hoe', 'rod', 'pick', 'sword', 'axe', 'pan', 'can', 'dagger', 'club', 'pickEnd', 'axeEnd'] };   // v426: pickEnd, axeEnd: seen end on (SWINGS endOn)
// weapons.png (tools/sprites/weapons.py): 32 px pictures (drawIcon fits them to its canvas), a column per weapon in the order of data/weapons.js WEAPONS and
// a row per temper tier (as forged, then data/guild.js WEAPON_TIERS); the hotbar's weapon slot shows the one you use at
// its tier (tools.png's sword, dagger and club until it loads). weaponArt names one. weapons-held.png (HELD_SHEET, same
// script): the weapon in your hand, at its true length, lying flat and pointing right, w x h px with the hand's pixel at
// `hand`; a row per weapon (WEAPONS_SHEET.order), a column per tier. render/heldArt.js turns it.
export const weaponArt = (key, tier = 0) => `${key}:${tier}`;
// v411: a tool's row on the tool sheet: its upgrade tier (data/upgrades.js), so a copper axe looks copper. 0 for the rest.
export const toolTier = (S, kind) => (TOOLS_SHEET.order.includes(kind) ? S.upgrades?.[kind] || 0 : 0);
export const WEAPONS_SHEET = { sheet: 'weapons', size: 32, tiers: 4, order: ['oldblade', 'shortsword', 'saber', 'cutlass', 'greatsword', 'duneblade', 'knife', 'dirk', 'shank', 'mitefang', 'club', 'mallet', 'ashstaff', 'thornstaff', 'crystalstaff', 'gravewarden', 'sunbrand'] };   // 97a: gravewarden; v402: staffs
export const HELD_SHEET = { sheet: 'weapons-held', w: 40, h: 19, hand: [13, 9] };
// Roadmap 254, gear.png (tools/sprites/gear.py): a 32 px picture for every piece of gear that is not a weapon
// (data/gear.js GEAR_BASES), per to a row. tests/gear-art.test.mjs keeps the list whole.
export const GEAR_SHEET = { sheet: 'gear', size: 32, per: 9, order: [
  'emberring', 'stonering', 'tidering', 'mossring', 'leechring', 'slimeward', 'thiefring', 'glowring', 'blastring',
  'savagering', 'bracering', 'shellring', 'mournring', 'guardring', 'umbriteband', 'lanternmoth', 'magpie', 'frostrod',
  'toad', 'sandals', 'boots', 'fieldboots', 'ironboots', 'tunnelboots', 'emberboots', 'deepboots', 'icecleats',
  'leathercap', 'ironhelm', 'deephelm', 'jerkin', 'leathervest', 'chainmail', 'ironplate', 'umbriteplate', 'workgloves',
  'grippers', 'ironfists', 'deftgloves', 'shellcharm', 'ambertooth', 'serpentfang', 'emberlocket', 'moonpendant', 'woodshield',
  'ironshield', 'towershield', 'fieldguide', 'scholarstome', 'venomgland', 'embercore', 'frostshard', 'stormglass', 'parryingdirk',
  'noonring',   // 279
] };
export const PACKET_SHEET = { sheet: 'packet', size: 16, layers: ['main', 'second', 'ink'] };

// v86 soil.png: tilled soil in the terrain layout (one 4x5 block each): dry, then watered. Drawn every frame: dry
// on the corners of every tilled tile, watered over it on the corners of watered ones.
export const SOIL_SHEET = { sheet: 'soil', size: 16 };

// Roadmap 212 birds.png (tools/sprites/birds.py): 24x24 frames facing right (mirrored in code), feet at (12, 23); a row
// per species (data/atmosphere.js BIRD_SPECIES), colours drawn in. Frames: stand, look up, peck, hop, take off, wings
// up, level, down, bending (on the way to a peck and back), preen. rev: raise it when the layout changes.
export const BIRDS_SHEET = { sheet: 'birds', size: 24, columns: 10, rev: 3, origin: [-12, -23], rows: ['sparrow', 'robin', 'bluetit', 'finch', 'bullfinch', 'crow', 'gull', 'parrot', 'lorikeet', 'quail', 'scarlet'] };
// 215 ducks.png (tools/sprites/ducks.py): 24x24 frames facing right, the last row of a duck (row 16) on the waterline; a
// row each for the drake, the hen and the duckling, colours drawn in. Frames: two of swimming, tail up to feed, preen.
export const DUCKS_SHEET = { sheet: 'ducks', size: 24, columns: 4, origin: [-12, -15], rows: ['drake', 'hen', 'duckling'] };

// 266: guardians.png, the bosses at their own size, one game pixel each (art/guardians/, tools/sprites/guardian_sheet.py,
// render/guardianArt.js): frames of w x h with the feet at (w / 2, foot), facing right. A kind has `rows` rows: its body,
// its glow, and both again as it is in its last stage. Where each kind's rows start is in data/guardianSheet.js.
// frames: the four of a step (a hopper's: resting, breathing, crouched, springing), gathering itself (or crying out),
// the strike's two halves (a charger's gallop), thrown open. land: a strike is drawn for this many of its last seconds
// standing at an attack. flash: a blow's white and a wind-up's red, and how much of each;
// secs: how long the white lasts (a creature is hurt for 0.25: this big, and struck that often, it would stay white).
export const GUARDIANS = {
  sheet: 'guardians', w: 96, h: 80, foot: 76, columns: 8, rows: 4,
  frames: { step: [0, 1, 2, 3], gather: 4, strike: [5, 7], open: 6 }, land: 0.3, pushOff: 0.12,
  flash: { hit: ['#ffffff', 0.45], warn: ['#e2584a', 0.5], secs: 0.1 },
};

// 266: the guardians' entries here only say what each is drawn as until its own sheet has loaded, and its shadow.
export const MONSTERS = {
  sheet: 'monsters', size: 24, origin: [-12, -24],
  wash: 0.72,   // 360: how much of a blow's white or a wind-up's red goes over a creature drawn in its own colours (MONSTER_PAINTED)
  layers: MONSTER_LAYERS,   // generated with the sheet by tools/sprites/monsters.py from art/monsters/
  // stride (242): px of ground one walk cycle of the kind's art covers, if not data/gaits.js STRIDE; only a kind with a gait uses it.
  // tell (382): the frame (from 0) a kind holds while it is about to strike, left out of its cycle otherwise (the spitter's open mouth).
  // v349: code: the drawing in code (render/sprites.js CODE_ART) a kind shows until this sheet loads, or if it never
  // does: its own, or one it grew from (the sand bull a boar's). Every creature names one (tests/creature-sprites.test.mjs).
  kinds: {
    mite: { code: 'mite', shadow: [-5, 10, 0.35], rim: '#a8845a' }, bat: { code: 'bat', shadow: [-3, 6, 0.25], bob: 6, rim: '#8f7aa8' }, skeleton: { code: 'skeleton', shadow: [-4, 8, 0.35] },
    wraith: { code: 'wraith', shadow: [-4, 8, 0.35] }, rex: { code: 'rex', shadow: [-4, 8, 0.25], bob: 5 },
    sprite: { code: 'sprite', shadow: [-3, 6, 0.25], bob: 7, glow: '#ffd98a' }, golem: { code: 'golem', stride: 18, shadow: [-6, 12, 0.35], glow: '#e9862a', rim: '#a8786a' },
    serpent: { code: 'serpent', shadow: [-4, 8, 0.25], bob: 3 }, slime: { code: 'slime', shadow: [-4, 9, 0.35] },
    // v228: the chargers, four shapes drawn once (shape) and tinted per kind; they face the way they go.
    beetle: { code: 'charger', shape: 'beetle', shadow: [-6, 12, 0.35], rim: '#9a88b0' }, scuttler: { code: 'charger', shadow: [-6, 12, 0.35] },
    boar: { code: 'charger', shape: 'boar', shadow: [-8, 16, 0.35] }, bull: { code: 'charger', shadow: [-8, 16, 0.35] },
    ram: { code: 'charger', shape: 'ram', shadow: [-8, 16, 0.35], glow: '#6f6862' }, magmaram: { code: 'charger', shadow: [-8, 16, 0.35], glow: '#e9862a', rim: '#94786e' },
    gloomhound: { code: 'charger', shape: 'hound', shadow: [-8, 16, 0.3], glow: '#8a6ad0', rim: '#7f76a8' }, hound: { code: 'charger', shape: 'cinder', shadow: [-8, 16, 0.3], glow: '#e9862a', rim: '#a8665a' },
    // v253 (85d1): the pebble crab awake and asleep (a rock), the burrow mole up, the soot puff.
    crab: { code: 'crab', shadow: [-6, 12, 0.35] }, crabrock: { code: 'crabrock', shadow: [-6, 12, 0.35] }, mole: { code: 'mole', shadow: [-6, 12, 0.35] }, puff: { code: 'puff', shadow: [-2, 4, 0.25], bob: 7, rim: '#8a8070' },
    // v254 (85d2): the lava lurker up out of its pool; dust devils and the ash swarm are the soot puff's shape, tinted.
    lurker: { code: 'lurker', shadow: [-6, 12, 0.3] }, dustdevil: { code: 'puff', shadow: [-2, 4, 0.25], bob: 7, rim: '#2e2014' }, ashswarm: { code: 'puff', shadow: [-2, 4, 0.25], bob: 7, rim: '#a89490' },
    // v255 (85e1): the spitters, one shape tinted per kind; the glow (its mouth) is the colour of its globs.
    spitter: { code: 'spitter', shape: 'spitter', shadow: [-6, 12, 0.35], glow: '#b07ae0', rim: '#9a88b0', tell: 2 }, sandspitter: { code: 'spitter', shadow: [-6, 12, 0.35], glow: '#e9c46a', rim: '#2e2014', tell: 2 },
    cragspitter: { code: 'spitter', shadow: [-6, 12, 0.35], glow: '#e9862a', rim: '#9a827a', tell: 2 },
    // v256 (85e2): splitting slimes are the slime's bands in their own colours (drawn bigger while whole); v265: the moss
    // slime has its own (a moss cap). rim (v265): the Hollow's dark kinds get a lighter outline (the deep ones in 87c2).
    mossslime: { code: 'slime', shadow: [-4, 9, 0.35] }, emberslime: { code: 'slime', shadow: [-4, 9, 0.35], glow: '#ffd98a' },
    // v257 (85f): the phasers (a wisp with a glowing heart), the armored (a heavy shell), the storm wing (a bat, tinted).
    wisp: { code: 'wisp', shape: 'wisp', shadow: [-3, 6, 0.2], bob: 3, glow: '#ffe08a' }, shade: { code: 'wisp', shadow: [-3, 6, 0.2], bob: 3, glow: '#b07ae0', rim: '#9a90b8' },
    shellback: { code: 'shell', shape: 'shell', shadow: [-7, 14, 0.35] }, cragshell: { code: 'shell', shadow: [-7, 14, 0.35], rim: '#9a8a82' },
    stormwing: { code: 'bat', shadow: [-3, 6, 0.25], bob: 6, glow: '#9fd8f0', rim: '#7a8ab0' },
    // v268 (87c2): every deep kind has its own shape now (the cinder hound's is 'cinder'; the gloom hound keeps
    // 'hound'), the dark ones a lighter rim and the two sand-coloured ones (dust devils, sand spitter) a darker one
    // so they stand off the Cavern's sand.
    // v261 (85j): the seasonal creatures.
    // v269 (87c3): each its own shape. halo: a soft light drawn round it (the firefly moth); sleep: the shape a mimic
    // shows while asleep, tinted to its disguise colour (the gourd lurker's pumpkin; others the pebble crab's rock).
    bramble: { code: 'puff', shadow: [-2, 4, 0.25], bob: 7 }, moth: { code: 'bat', shadow: [-3, 6, 0.2], bob: 6, glow: '#fff3a0', halo: '#fff3a0' },
    gourd: { code: 'crab', shadow: [-6, 12, 0.35], sleep: 'gourdsleep' }, gourdsleep: { code: 'crabrock', shadow: [-6, 12, 0.35] },
    frostwisp: { code: 'wisp', shadow: [-3, 6, 0.2], bob: 3, glow: '#9fd8f0' },
    // v303: the Duskmarch's creatures; the stump lurker sleeps as a plain stump.
    bristle: { code: 'charger', shadow: [-8, 16, 0.35] }, wasp: { code: 'puff', shadow: [-2, 4, 0.25], bob: 7 },
    stump: { code: 'crab', shadow: [-6, 12, 0.35], sleep: 'stumpsleep' }, stumpsleep: { code: 'crabrock', shadow: [-6, 12, 0.35] },
    rattler: { code: 'skeleton', shadow: [-4, 8, 0.35] }, gravewarden: { code: 'skeleton', shadow: [-4, 8, 0.35], shape: 'rattler' }, mossmother: { code: 'slime', shape: 'mossslime', shadow: [-4, 9, 0.35] },
    drownedregent: { code: 'wisp', shape: 'shade', shadow: [-4, 8, 0.25], bob: 3, glow: '#8ae0d0', rim: '#a8e8e0' },
    sunlessking: { code: 'wraith', shape: 'wraith', shadow: [-4, 8, 0.35], rim: '#0a0614' },   // 279
    tombking: { code: 'wraith', shape: 'wraith', shadow: [-4, 8, 0.35], rim: '#5a3412' },
    prismgolem: { code: 'golem', stride: 18, shape: 'golem', shadow: [-6, 12, 0.35], glow: '#f0e8ff' },
    emberwyrm: { code: 'serpent', shape: 'serpent', shadow: [-4, 8, 0.25], bob: 3, rim: '#ffb070' },
    boneabbot: { code: 'skeleton', shadow: [-4, 8, 0.35], shape: 'skeleton' },
    rimehorn: { code: 'charger', shape: 'ram', shadow: [-8, 16, 0.35], glow: '#d8e8f0', rim: '#e8f0f8' },
    rootgnawer: { code: 'charger', shape: 'beetle', shadow: [-6, 12, 0.35], rim: '#d8b88a' },
    thornback: { code: 'charger', shape: 'bristle', shadow: [-8, 16, 0.35], rim: '#c05a5a' },
    shambler: { code: 'skeleton', shadow: [-5, 10, 0.35] }, haunt: { code: 'wisp', shadow: [-3, 6, 0.2], bob: 3, glow: '#8ae0d0' },
  },
};

// 304: 48 x 64 cells placed as WOODS_SHEET's: stages 0 to 4, then the tap; a row per season.
export const ALDERS_SHEET = { sheet: 'alders', w: 48, h: 64, dx: 16, dy: 48, tap: 5 };
export const SEASON_ROWS = { Spring: 0, Summer: 1, Autumn: 2, Winter: 3 };   // of alders.png, trees.png and woods.png
// v181: the farm's wild plants follow the season: green pixels of a sheet frame are shifted to `to` keeping their
// brightness, `mix` of the way (render/sheets.js recoloured). light: the code art's highlight, before sheets load.
const MOSS_AUTUMN = { to: '#6e6a48', light: '#8a855c', mix: 1 };   // 334: duller, on the tan ground
export const SEASON_WASH = {
  grass: { Autumn: { to: '#a8842e', light: '#cfa94a', mix: 0.85 } },
  weeds: { Autumn: { to: '#8a5f2a', light: '#b5853c', mix: 0.85 } },
  twig: { Autumn: { to: '#b0762c', light: '#cf9a48', mix: 0.85 } },   // 334: its leaf
  stone: { Autumn: MOSS_AUTUMN }, stump: { Autumn: MOSS_AUTUMN }, alderstump: { Autumn: MOSS_AUTUMN },
};
// v91 fences.png: 16x18 frames (the tile's top 2 px above), a column per neighbour mask (up 1, right 2, down 4,
// left 8). Bands: main (tinted to the fence's colour), ink (see-through light). fixtures.png: 16x16 over the tile,
// colours drawn in, one row in this order (gate: across or along, closed or open; paths by kind).
export const FENCES_SHEET = { sheet: 'fences', w: 16, h: 18, origin: [0, -2], layers: ['main', 'ink'] };
export const FIXTURES_SHEET = { sheet: 'fixtures', size: 16, order: ['gate-across', 'gate-across-open', 'gate-along', 'gate-along-open', 'woodpath', 'stonepath'] };
// Original, full-colour tiles for the village ranch pen's perimeter (render/tiles.js).
export const RANCH_FENCE_SHEET = { sheet: 'ranch-fence', size: 16, order: ['top-left', 'top-a', 'top-b', 'top-right', 'left', 'right', 'bottom-left', 'bottom-a', 'bottom-b', 'bottom-right'] };

// v92 children.png: the farm's children, 16x16 frames, the child's feet at x 8, y 14 (origin: the frame's top-left
// from the feet). Columns: baby, crawler, toddler (CHILDREN_SHEET.stages); a row per child's colours (KIDS in
// render/sprites.js), drawn in.
export const CHILDREN_SHEET = { sheet: 'children', size: 16, origin: [-8, -14], stages: ['baby', 'crawler', 'toddler'],
  head: 11, lids: [[5, 7, 2, 3], [9, 7, 2, 3]] };   // 463: of the toddler, for one asleep in bed: the rows its head takes, and each eye's box (x, y, w, h)

// v93 glow.png: the lantern glow at full strength, 56x52 (origin: from the lantern tile's top-left), drawn see-through
// by the glow's strength. bunting.png: one festival flag, 8x8 (origin: from the flag's spot on the rope), band main
// tinted to the flag's colour. Lit bombs use the placed sheet's bomb frames; their spark, the blast and the swing's
// water and seed are drawn in code.
export const GLOW_SHEET = { sheet: 'glow', w: 56, h: 52, origin: [-20, -22] };
export const BUNTING_SHEET = { sheet: 'bunting', size: 8, origin: [-3, -1], layers: ['main'] };

// v94 pens.png: pond fish, the slime pen (slime0 and slime1, unused since 339, render/penSlimes.js, keep their columns; slime balls, the trough's water) and the farm
// cave's bats, mushroom logs and crate goods. 32x16 frames, one column per piece in this order; the piece's own spot
// is at x 4, y 2 of its frame (anchor). Bands: main (the fish, tinted to its colour), ink (every other piece, as is).
export const PENS_SHEET = { sheet: 'pens', w: 32, h: 16, anchor: [4, 2], layers: ['main', 'ink'], order: ['fish', 'roe', 'slime0', 'slime1', 'ball', 'water', 'bat', 'log', 'crate'] };

// v95 variants.png: props that change with the place or the season (render/tiles.js PROP_VARIANT), one 16x16 frame
// per variant over the tile, one row in this order. Key: the map character, then ':' and the variant if it has one
// (snow; the pedestal's skill; the shell's size, small 0 to large 2; the Smoke Peak summit's altar).
export const VARIANTS_SHEET = {
  sheet: 'variants', size: 16,
  order: ['@', '@:snow', '+:farming', '+:foraging', '+:fishing', '+:mining', '+:combat', '+:ranching', 'y', 'y:snow', '<:peak'],
};

// 274: isle.png, the island's own pictures (render/isle.js: the parrot's perch, the tide stones, the Pilots' Court, the
// stone birds, the great fig, the camp), colours drawn in: each one's top left; its size is ISLE_FRAMES'.
export const ISLE_SHEET = { sheet: 'isle', frames: { fig: [0, 0], totem: [149, 0], stall: [174, 0], cliff: [0, 101], plot: [129, 101], hut: [0, 160], beachpalm1: [73, 160], drypalm1: [120, 160], oldbones: [167, 160], stonehead: [0, 217], banana1: [41, 217], compass: [80, 217], landing_side: [161, 217], landing_south: [188, 217], landing_north: [215, 217], pool_side: [0, 266], pool_south: [27, 266], pool_north: [54, 266], strand_side: [81, 266], strand_south: [108, 266], strand_north: [135, 266], islet_side: [162, 266], islet_south: [189, 266], islet_north: [216, 266], pillar: [0, 311], drypillar: [25, 311], digtent: [50, 311], beachpalm2: [107, 311], drypalm2: [152, 311], banana2: [197, 311], lantern: [0, 356], lanternlit: [25, 356], outcrop: [50, 356], chest: [91, 356], chestopen: [132, 356], trench: [173, 356], trenchpots: [0, 395], trenchbone: [57, 395], torch: [114, 395], gate: [143, 395], crag: [164, 395], orchids: [0, 432], wall0: [41, 432], wall0r: [60, 432], wall0l: [79, 432], wall0lr: [98, 432], wall1: [117, 432], wall1r: [136, 432], wall1l: [155, 432], wall1lr: [174, 432], wall2: [193, 432], wall2r: [212, 432], wall2l: [231, 432], wall2lr: [0, 467], wall3: [19, 467], wall3r: [38, 467], wall3l: [57, 467], wall3lr: [76, 467], fan: [95, 467], altar: [128, 467], stub: [155, 467], drystub: [180, 467], fern2: [205, 467], ears: [0, 500], thicket: [33, 500], monstera: [64, 500], spoil: [97, 500], turtle: [138, 500], perch: [179, 500], bloom: [200, 500], urns: [231, 500], sandstone: [0, 529], fern1: [25, 529], fallen: [60, 529], blocks: [101, 529], dryfallen: [142, 529], dryblocks: [183, 529], scrub: [224, 529], wtop0: [0, 554], wtop0r: [19, 554], wtop0l: [38, 554], wtop0lr: [57, 554], wtop1: [76, 554], wtop1r: [95, 554], wtop1l: [114, 554], wtop1lr: [133, 554], wtop2: [152, 554], wtop2r: [171, 554], wtop2l: [190, 554], wtop2lr: [209, 554], basin: [228, 554], basinfull: [0, 575], shell0: [23, 575], shell1: [42, 575], shell2: [61, 575], fern3: [80, 575], seagrape: [111, 575], stone0: [140, 575], stone1: [159, 575], stone2: [178, 575], stonewet: [197, 575], bed_plain: [216, 575], bed_sprouts: [233, 575], bed_vine: [0, 596], bed_clover: [17, 596], bed_weeds: [34, 596], bed_blooms: [51, 596], edgev0: [68, 596], step0: [75, 596], edgev1: [92, 596], step1: [99, 596], edgev2: [116, 596], step2: [123, 596], logtin: [140, 596], edgepost: [165, 596], gatelamp: [175, 596], edgeh0: [182, 596], edgeh1: [199, 596], edgeh2: [216, 596] } };
