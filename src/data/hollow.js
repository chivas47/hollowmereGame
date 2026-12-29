// v366 (roadmap 120a): the Hollow by depth. Six bands of 20 floors and the Deep below, each a place of its own: its
// cave ground (look: render/tiles.js CAVE_COLS, tools/sprites/terrain.py), its floor shape (shape: a generator in
// systems/hollowGen.js), its size, and later its mechanic, landmark (10th floor) and guardian (last floor).
// Plan and the comparison with other games: docs/sketches/120-hollow-by-depth.md. A band with no shape yet keeps the
// one-room floor every Hollow floor had before (shape 'room').
//
// size: { w, h } in tiles (mine floors were one 24 x 16 screen until v366; the camera follows on larger ones).
// rocks: the share of open floor that holds a rock. cracks: cracked walls (the Rootways' mechanic): shortcuts, how
// many cracked walls may join two tunnels at least `far` steps apart; pockets, how many sealed ore pockets a floor may
// hide (chance each), their rocks and `hp`, the pickaxe hits a cracked wall takes.
import { LANDMARK_AT, bandIn, specialAt, deepIn } from './bands.js';
import { TILE } from './tiles.js';
export { LANDMARK_AT };
export const BAND_SIZE = 20;

export const BANDS = [
  { id: 'rootways', name: 'The Rootways', from: 1, to: 20, look: 'root', shape: 'tunnels', size: { w: 40, h: 26 }, rocks: 0.12,   // roadmap 191: larger floors, about the rocks they had
    // v384 (roadmap 122d): rocks 0.22 to 0.15, with Stardew's ladder rule (data/minerals.js LADDER_CHANCE): a first-day floor
    // no longer eats most of a day's energy (worst tenth of floors: 62 rocks to find the ladder, now about 35: tools/delve.mjs)
    caverns: { count: [2, 2], rx: [6.5, 8], ry: [5, 6] },   // roadmap 191: two great chambers the tunnels run between
    open: 0.42, cracks: { hp: 3, shortcuts: 3, far: 18, pockets: 2, pocketChance: 0.6, pocketRocks: [3, 5] },
    arrive: 'Roots thread the walls here. Cracked rock gives way to a pickaxe.',
    // v367 (roadmap 120b): floor 10, a camp the old miners left: no creatures, the ladder in sight, a campfire, a seam.
    landmark: { name: 'The Root Camp', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXcciXXX',
      'XfffffffXXXXXXXXXffffXXX',
      'XffffffffXXXXXXXffffffXX',
      'XfffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXXfffffffffffffffffffXX',
      'XXXffffffffȵfffffffffXXX',
      'XXXfffffffffffffffffXXXX',
      'XXfffffffffffffffffXXXXX',
      'XXffffffXXXffffffffffXXX',
      'XfffffXXXXXXffffffffffXX',
      'XffffXXXXXXXXfffffffLfXX',
      'XXffXXXXXXXXXXffffffffXX',
      'XXXXXXXXXXXXXXXXffffffXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'An old miners\' camp, roots grown through its tent poles. Nothing here wants to hurt you.' },
    // v367: floor 20, the Rootgnawer's lair. The ladder down shows when it falls; the first time, its hoard too.
    // 319: one wide floor with nothing standing in it but its roots, well apart (355: they come and go, data/lairs.js loose): room for its rush (tests/lair-room.test.mjs).
    guardian: { kind: 'rootgnawer', hoardLine: 'In the roots of its lair', at: { x: 16, y: 9 }, ladder: { x: 14, y: 14 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXffffffffffXXXXXXXXX',
      'XffffffffffffffffffffffXXXXX',
      'XffffffffffffffffffffffffXXX',
      'XfffffffffffffffffffffffffXX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XffffffffffffffffffffffffffX',
      'XXffffffffffffffffffffffffXX',
      'XXXffffffffffffffffffffffXXX',
      'XXXXXffffffffffffffffffXXXXX',
      'XXXXXXXXffffffffffffXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { copperbar: 5, geode: 3, chitin: 4, emberbomb: 3 },
      arrive: 'The tunnels open into a gnawed hollow. Something huge shifts in the roots.' } },
  // v368 (roadmap 120c): islands joined by plank bridges over still water you can fish (the cave fish, data/fish.js).
  // islands: how many besides the landing, their radius; water: the fish that bite here (systems/fishing.js).
  { id: 'flooded', name: 'The Flooded Galleries', from: 21, to: 40, look: 'flooded', shape: 'islands', size: { w: 40, h: 27 }, rocks: 0.18,
    islands: [6, 8], radius: [3, 4.7], water: 'cave',
    arrive: 'Still water fills the galleries here. Fish move in it, pale and blind.',
    // floor 30: a flooded shrine; its pool is the only water where the pearlgill bites
    landmark: { name: 'The Sunken Shrine', water: 'shrine', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffXXXXXXXXXXXXXXXX',
      'XffffffffffffffffffffXXX',
      'XfffffffffffffffffffffXX',
      'XXffffȶȶȶȶȶȶȶȶȶȶȶȶffffXX',
      'XXfffȶȶȶȶȶȶȶȶȶȶȶȶȶȶfffXX',
      'XXfffȶȶȶȶȶȶȶȶȶȶȶȶȶȶfffXX',
      'XXfffɕɕɕɕɕɕɕɕɕɕɕɕɕɕfffXX',
      'XXfffȶȶȶȶȶȶȶȶȶȶȶȶȶȶfffXX',
      'XXffffȶȶȶȶȶȶȶȶȶȶȶȶffffXX',
      'XXXfffffffffffffffcicXXX',
      'XXXXfffffffffffffffLfXXX',
      'XXXXXffffffffffffffffXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A shrine half sunk in a still pool. Something pale glints in the water. Nothing here wants to hurt you.' },
    // floor 40: the Mossmother's pool
    guardian: { kind: 'mossmother', hoardLine: 'In the moss of her pool', at: { x: 12, y: 8 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffȶȶȶȶȶȶȶȶȶȶȶȶȶȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffȶȶffffffffȶȶffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffȶȶffffffffȶȶffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XfffffffffffffffffffȶXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { ironbar: 4, frostgeode: 3, tidestone: 2, gel: 10 },
      arrive: 'The water stirs. A mound of moss as big as a cart heaves itself up the bank.' } },
  // v369 (roadmap 120d): long halls crossing the floor, ice sheets across them (ICE below): on ice you slide until
  // something stops you; creatures drift and chargers skid. halls: how many (each crosses one already dug), their
  // width; ice: the share of each hall's length that freezes; stoppers: rocks standing on the ice.
  { id: 'frost', name: 'The Frost Halls', from: 41, to: 60, look: 'frost', shape: 'halls', size: { w: 40, h: 27 }, rocks: 0.13,
    halls: [9, 12], width: [3, 5], rooms: [2, 4], ice: 0.3, stoppers: 0.03,
    arrive: 'Ice sheets the halls here. Step onto it and you slide until something stops you.',
    // floor 50: a frozen lake; the old miners' ice cleats hang on a peg by it (found once: they stop you sliding)
    landmark: { name: 'The Frozen Lake', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffffffffffffffffXX',
      'XfffɠɠɠɠɠɠɠXɠɠɠɠɠɠɠfffXX',
      'XfffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠfffXX',
      'XfffɠɠɠɠXɠɠɠɠɠɠɠɠɠɠfffXX',
      'XfffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠfffXX',
      'XfffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠfʄfXX',
      'XfffɠɠɠɠɠɠɠɠɠɠXɠɠɠɠfffXX',
      'XfffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠfffXX',
      'XfffɠɠɠɠɠɠɠXɠɠɠɠɠɠɠfffXX',
      'XfifffffffffffffffffLfXX',
      'XfccffffffffffffffffffXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A lake frozen hard from wall to wall, and a peg with something hanging from it. Nothing here wants to hurt you.' },
    // floor 60: the Rimehorn's rink; its rushes skid on the ice, into the pillars if you are quick
    guardian: { kind: 'rimehorn', hoardLine: 'Frozen into the rink', at: { x: 14, y: 9 }, ladder: { x: 14, y: 16 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXXXXXX',
      'XffffffffffXXXXXXXXXffffXXXX',
      'XfffffffffffffXXXXfffffffXXX',
      'XfffɠɠɠɠɠɠɠɠffXXXXffɠɠɠɠffXX',
      'XffɠɠɠɠɠɠɠɠɠɠffffffɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠɠɠXɠɠɠɠɠɠɠɠɠɠXɠɠffX',
      'XffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠɠffX',
      'XffɠɠɠXɠɠɠɠɠɠɠɠɠɠXɠɠɠɠɠɠɠffX',
      'XffɠɠɠɠɠɠfffffɠɠɠɠɠɠɠɠɠɠɠffX',
      'XXffɠɠɠɠffXXffffɠɠɠɠɠɠɠɠffXX',
      'XXXffffffXXXXffffffffffffXXX',
      'XXXXffffXXXXXfffffffffffXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { ironbar: 5, frostgeode: 4, heartstone: 1, blastbomb: 3 },
      arrive: 'Frost cracks under great feet. A beast as tall as a door lowers its one long horn across the ice.' } },
  // v370 (roadmap 120e): a grid of crypt chambers joined by doorways (a spanning tree and a few loops), pillar rows
  // in some; darkness (dark: your light's inner and outer reach, px) and braziers in half the chambers that a piece
  // of coal lights for the visit (brazier: its light's reach; Stardew's torch costs coal too).
  { id: 'crypts', name: 'The Bone Crypts', from: 61, to: 80, look: 'crypt', shape: 'crypt', size: { w: 41, h: 25 }, chamber: [9, 7], rocks: 0.13,
    cells: [4, 3], loops: [2, 3], pillars: 0.5, braziers: 0.5, bones: 0.4, dark: { inner: 10, outer: 64, brazier: 92 },
    arrive: 'The dark presses close here. Braziers stand cold in the chambers; a piece of coal would light one.',
    // floor 70: the ossuary chapel; pray at its altar for the dead's ward (+3 defense for the day, once a day)
    landmark: { name: 'The Ossuary Chapel', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffffffffffffffffXXX',
      'XXXfffffffʴfʵfʴffffffXXX',
      'XXXffffffffffffffffffXXX',
      'XXXfffXffXfffffXffXffXXX',
      'XXXffffffffffffffffffXXX',
      'XXXffffffffffffffffffXXX',
      'XXXffffffffffffffffffXXX',
      'XXXfffXffXfffffXffXffXXX',
      'XXXfʷfffffffffffffffʷXXX',
      'XXXiccfffffffffffffLfXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A chapel built of bones, its braziers somehow still burning. Nothing here wants to hurt you.' },
    // floor 80: the Bone Abbot's crypt; the Sunken Cavern's door stays in its south wall
    guardian: { kind: 'boneabbot', hoardLine: 'Among the bones of its crypt', at: { x: 12, y: 6 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffffffffffffffffXX',
      'XXfʴffffffffffffffffʴfXX',
      'XXffffXffXffffXffXffffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXffffXffXffffXffXffffXX',
      'XXfʴffffffffffffffffʴfXX',
      'XXffffffffffffffffffffXX',
      'XXXXXXXXXXXXXXXXXXXXX^XX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { goldbar: 3, frostgeode: 3, heartstone: 2, blastbomb: 4 },
      arrive: 'Bones rattle together in the dark and rise: a robed skeleton twice your height, a staff in its hand.' } },
  // v371 (roadmap 120f): basalt cut by rivers of lava (rivers, their width); each river keeps solid causeways
  // (causeways) and has crumbling bridges (crumbles) that fall a few seconds after you step on them (LAVA below).
  { id: 'magma', name: 'The Magma Rifts', from: 81, to: 100, look: 'magma', shape: 'rifts', size: { w: 36, h: 24 }, rocks: 0.22,
    rivers: [2, 3], causeways: [1, 2], crumbles: [2, 3],
    arrive: 'Lava cuts the floor into islands of black rock. The old plank bridges will not hold you long.',
    // floor 90: a forge the old miners left; its smelter still holds heat (LAVA.smelt)
    landmark: { name: 'The Forge Ruin', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'Xffffffff~~fffffffffffXX',
      'Xffffffff~~fffffffffffXX',
      'Xffffffff~~fffffɧfffffXX',
      'Xffffffff~~fffffffffffXX',
      'XfffffffffffffffffffffXX',
      'XfffffffffffffffffffffXX',
      'Xffffffff~~fffffffffffXX',
      'Xffffffff~~fffffffffffXX',
      'Xfcffffff~~ffffffffLffXX',
      'Xfi%fffff~~fffffffffffXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'An old forge by a lava channel, its smelter still warm. Nothing here wants to hurt you.' },
    // floor 100: the Ember Wyrm's rift; it flies over the lava pools that you have to go round
    guardian: { kind: 'emberwyrm', hoardLine: 'In the cooling rock of its rift', at: { x: 12, y: 6 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffffffffffffffffXX',
      'XfffffffffffffffffffffXX',
      'Xfffff~~~ffffff~~~ffffXX',
      'Xfffff~~~ffffff~~~ffffXX',
      'Xffffffffff~~fffffffffXX',
      'Xffffffffff~~fffffffffXX',
      'Xfffff~~~ffffff~~~ffffXX',
      'Xfffff~~~ffffff~~~ffffXX',
      'XfffffffffffffffffffffXX',
      'XfffffffffffffffffffffXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { goldbar: 5, magmageode: 3, heartstone: 2, blastbomb: 4 },
      arrive: 'Heat rolls off the pools. Something long and burning uncoils above the lava.' } },
  // v372 (roadmap 120g): round geode chambers joined by short tunnels, crystal pillars in them; a vault of gold rock
  // sealed behind a crystal seal on most floors (vault: the chance), opened by striking the three singing crystals
  // from the highest note to the deepest (CRYSTAL below).
  { id: 'crystal', name: 'The Crystal Hollows', from: 101, to: 120, look: 'crystal', shape: 'geodes', size: { w: 42, h: 28 }, rocks: 0.14,
    chambers: [7, 9], radius: [4, 6.5], pillars: [1, 3], vault: 0.7, vaultRocks: [4, 6],
    arrive: 'Crystal grows through the rock here. Some of it sings when struck: highest note first, deepest last.',
    // floor 110: a cathedral of crystal; its anvil cracks your geodes for nothing (CRYSTAL.crack a day)
    landmark: { name: 'The Geode Cathedral', plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffXXfffffffXXXXXXXX',
      'XfffffffffffffffffXXXXXX',
      'XXXXXXfʉfffffffffʉfXXXXX',
      'XXXXXXfffffffffffffXXXXX',
      'XXXXXfffffffffffffffXXXX',
      'XXXXXʉffffffʎffffffʉXXXX',
      'XXXXXfffffffffffffffXXXX',
      'XXXXXXfffffffffffffXXXXX',
      'XXXXXXfʉfffffffffʉfXXXXX',
      'XXXXXXXffifffffLffXXXXXX',
      'XXXXXXXXXf%%ffffXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A geode the size of a church, its crystal anvil humming. Nothing here wants to hurt you.' },
    // floor 120: the Prism Golem, the bottom of the old maps' Hollow
    guardian: { kind: 'prismgolem', hoardLine: 'Among the shards it leaves', at: { x: 13, y: 10 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffffffffXXXXXXXXXXX',
      'XfffffffffffffffXXXXXXXX',
      'XffffffffffʉffffffXXXXXX',
      'XXXfffffffffffffffʉXXXXX',
      'XXXfffffffffffffffffXXXX',
      'XXXffffffffffffʉffffXXXX',
      'XXXXfffffffffffffffffXXX',
      'XXXXfffffʉfffffffffffXXX',
      'XXXXfffffffffffffffffXXX',
      'XXXXXfʉffffffffffffffXXX',
      'XXXXXXffffffffffffffXXXX',
      'XXXXXXXXffffffffffXXXXXX',
      'XXXXXXXXXXXXfffXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { umbritebar: 2, magmageode: 4, heartstone: 3, blastbomb: 5 },
      arrive: 'The crystals dim. Something made of them pulls itself out of the wall, light moving inside it.' } },
  // v373 (roadmap 120h): below the old maps. Each floor borrows one of the bands above (borrow), its shape, look and
  // mechanic, picked by floor and day; from doubleFrom it adds darkness or ice on top (overlays, the two that suit any
  // shape: freeze, how many ice patches and their size). No landmarks or guardians (Stardew's Skull Cavern by role).
  { id: 'deep', name: 'The Deep', from: 121, to: Infinity, look: null, shape: 'room', borrow: ['rootways', 'flooded', 'frost', 'crypts', 'magma', 'crystal'],
    doubleFrom: 141, overlays: ['dark', 'ice'], freeze: { patches: [4, 7], size: [6, 16] }, overlayNote: { dark: 'and dark', ice: 'and iced over' },
    arrive: 'Below the bottom of the old maps. Every floor down here is like one of the places above, and none of them is safe.' },
];

// v367 (roadmap 120b): a band's landmark is its 10th floor; its guardian waits on its last floor until beaten.
// What a Hollow floor is: 'landmark', 'guardian' (only while that band's guardian is unbeaten) or null (a plain floor).
// v382: the rule every zone's bands share (data/bands.js).
export const specialOf = (floor, beaten = []) => specialAt(BANDS, floor, beaten);
// v367: the campfire at a band's camp: health back to full once a day, for half an hour (the hot spring's role,
// Stardew's spa: data/hidden.js SPRING).
export const CAMPFIRE = { tile: TILE.campfire, minutes: 30 };
// v368: still cave water (solid; the rod fishes it) and plank bridges over it, east-west and north-south.
export const WATER = TILE.caveWater, BRIDGE_H = TILE.caveBridgeH, BRIDGE_V = TILE.caveBridgeV;
// v369: ice (walkable, slippery; v375: its traction is in data/surfaces.js). skid: seconds a charger's rush runs on past
// its end on ice. cleats: the shoes that grip (data/clothing.js grip), on their peg by the Frozen Lake.
export const ICE = { tile: TILE.ice, skid: 0.5, cleats: 'icecleats', peg: TILE.icePeg, pegEmpty: TILE.icePegEmpty };
// v370: the Bone Crypts' braziers (the catacombs' own tiles, data/catacombs.js), bones, and the chapel's altar: the
// dead's ward, +3 defense until the day ends, once a day (Stardew's defense food buffs: +3).
// v371: the Magma Rifts. lava: the tile (solid, as the Ember Vent's); crumble: a bridge that falls `delay` seconds
// after you first step on it, burning you for `burn` of your health and throwing you back to safe ground if you are
// still on it; smelter: the Forge Ruin's, `smelt` bars a day at once on the furnace's recipe (data/crafting.js).
export const LAVA = { tile: TILE.lava, crumble: TILE.crumble, delay: 2.5, burn: 0.15, smelter: TILE.smelter, smelt: 5 };
// v372: the Crystal Hollows. pillar: a crystal pillar (solid); singing crystals small, medium, large (struck in that
// order: highest note to deepest); seal: the vault's crystal wall (only the song opens it); anvil: the Geode
// Cathedral's, cracking `crack` geodes a day for free (Bram charges, data/guild.js CRACK_COST).
export const CRYSTAL = { pillar: TILE.crystalPillar, song: [TILE.songLow, TILE.songMiddle, TILE.songHigh], seal: TILE.crystalSeal, anvil: TILE.geodeAnvil, crack: 5,
  notes: ['a high, thin note', 'a clear middle note', 'a deep, low note'] };
export const CRYPT = { brazier: TILE.brazier, lit: TILE.brazierLit, bones: TILE.bones, altar: TILE.bier, ward: { defense: 3 }, coal: 1 };

// v374 (roadmap 120i): rare floor modifiers beside busy and treasure floors (Stardew's dark and treasure floors by role),
// never on a landmark or a lair. dark: no light past a few steps, from floor `from`, where the floor is not already
// dark; rich: a seam, `share` of the floor's rocks turned to one ore, by depth (ore: [below floor, rock tile]).
export const MODIFIERS = {
  dark: { chance: 0.05, from: 21, note: 'A dark floor. Your light reaches only a few steps here.' },
  rich: { chance: 0.06, from: 1, share: 0.5, ore: [[41, TILE.copperRock], [81, TILE.ironRock], [Infinity, TILE.goldRock]], note: 'A rich seam runs through this floor!' },
};
// The modifier a floor has, from its own roll (so a floor's shape and rocks are the same either way): 'dark', 'rich' or null.
export function modifierOf(floor, roll, { special = null, dark = false } = {}) {
  if (special) return null;
  const r = roll();
  if (floor >= MODIFIERS.dark.from && !dark && r < MODIFIERS.dark.chance) return 'dark';
  if (floor >= MODIFIERS.rich.from && r >= MODIFIERS.dark.chance && r < MODIFIERS.dark.chance + MODIFIERS.rich.chance) return 'rich';
  return null;
}
export const richOre = (floor) => MODIFIERS.rich.ore.find(([below]) => floor < below)[1];

// v373: the band a Deep floor borrows, and from doubleFrom the overlay it adds: { band, overlay }. v389: the rule every
// zone's deepest band shares (data/bands.js deepIn): the Frost Halls carry ice and the Bone Crypts dark, so neither
// gets its own again.
export const deepFloor = (floor, roll) => deepIn(BANDS, floor, roll);
// The band a Hollow floor belongs to.
export const bandOf = (floor) => bandIn(BANDS, floor);
// The cracked wall tile (solid; the pickaxe breaks it).
export const CRACK = TILE.crackedWall;
