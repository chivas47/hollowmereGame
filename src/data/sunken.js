// v382 (roadmap 122a), v383 (122b: the Ember Gate camp), v386 (122f: the Buried Streets), v387 (122g: the Umbrite Veins), v388 (122h: the Drowned Necropolis): the Sunken Cavern by depth (docs/sketches/122-cavern-by-depth.md). The Cavern is the daily
// descent (Stardew's Skull Cavern by role: no lift, every visit from floor 1, harder than the Hollow's bottom), so its
// bands are 10 floors, each with a camp or a guardian on its 10th, and every mechanic trades speed for greed. A band
// with no shape yet keeps the one-room floor the Cavern had (shape 'room', no look: the Cavern's own name and sand).
// Band fields as the Hollow's (data/hollow.js, data/bands.js); kinds: the creatures that live there (data/monsters.js
// keys; all the Cavern's when not given).
//
// The Drifts: open sand fields broken by ridges of rock (shape 'dunes', systems/hollowGen.js). sand: how much of the
// open floor is sinking sand (patches, size in tiles, the share of the floor they cover at most); ridges: how many
// and how long. Sinking sand slows every walker (data/surfaces.js sand); stand still on it `still` seconds and it
// starts to give (SINKING) and opens `warn` seconds later into a sinkhole: drop through, on purpose or caught in it,
// `drop` floors at a cost of `hurt` of your health (a shaft's role, CAVERN.shaftHurt), or step off in time.
import { TILE } from './tiles.js';
export const SAND = TILE.sinkSand, SINKING = TILE.sinkSandGiving, SINKHOLE = TILE.sinkhole;
// v386 (roadmap 122f): the Buried Streets' tombs. seal: a tomb's slab (solid); open: the slab rolled aside (walkable);
// lever: set in a wall, and pulled (both solid; Use pulls it). systems/tombs.js.
export const TOMB = { seal: TILE.tombSeal, open: TILE.tombOpen, lever: TILE.tombLever, pulled: TILE.tombLeverPulled };
// v388 (roadmap 122h): the Drowned Necropolis' floodwater: shallow, walkable, slow (data/surfaces.js wade).
export const FLOOD = TILE.flood;
export const SINK = { still: 0.8, warn: 1.2, drop: [2, 4], hurt: 0.1 };   // v384 (roadmap 122d): still was 1.5 s, longer than mining a rock takes, so the sand never caught anyone mining (tools/delve.mjs)

export const CAVERN_BANDS = [
  { id: 'drifts', name: 'The Drifts', from: 1, to: 10, look: 'sand', shape: 'dunes', size: { w: 30, h: 20 }, rocks: 0.32,
    sand: { patches: [5, 8], size: [14, 34], most: 0.4 }, ridges: { count: [3, 5], length: [7, 16] },
    kinds: ['dustdevil', 'scuttler', 'bat'], sink: SINK,
    arrive: 'Sand drifts deep between the rocks here. It drags at your feet, and it gives way under anyone who stands still.',
    // v383 (roadmap 122b): floor 10, the Ember Gate: a camp by the Ember Vent's door (CAVERN.door), safe, the ladder in
    // sight, a small gold seam. Its fire gives back heal of your health, once a day (the Hollow's camp gives it all:
    // the Cavern is the harder descent).
    landmark: { name: 'The Ember Gate', heal: 0.5, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffXXXXXXXXXXX%%XXX',
      'XffffffffXXXXXXXXffffXXX',
      'XfffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXXffffffffffffffffffXXX',
      'XXXffffffȵfffffffffffXXX',
      'XXffffffffffffffffffffXX',
      'XXfffffffffffffffffffffX',
      'XffffffXXXXffffffffLfffX',
      'XfffffXXXXXXfffffffffffX',
      'XffffXXXXXXXXffffffffffX',
      'XXffXXXXXXXXXXfffffffffX',
      'XXXXXXXXXXXXXXXXXXXXX>XX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'Warm air breathes from a sealed door in the rock. Someone kept a fire here once, out of the sand. Nothing here wants to hurt you.' } },
  // v386 (roadmap 122f): the Buried Streets: the lanes of a town the sand took (shape 'streets', systems/hollowGen.js):
  // a grid of two-wide lanes, houses with a doorway onto a lane, open courtyards, rubble, and sealed tombs (tombs:
  // how many a floor seals, the share of a tomb's floor that is umbrite: TOMB below). Each tomb's lever is set in a wall
  // somewhere else in the town; pulling it rolls the tomb's slab aside: a chest and an umbrite seam inside. Time for loot.
  { id: 'streets', name: 'The Buried Streets', from: 11, to: 20, look: 'tomb', shape: 'streets', size: { w: 30, h: 20 }, rocks: 0.22,
    tombs: { count: [2, 3], seam: 0.35, ore: TILE.umbriteRock, far: 8 }, kinds: ['wraith', 'shade', 'skeleton'],
    arrive: 'Lanes and doorways under the sand: a buried town. Some of its tombs are still sealed, and their levers are set in the walls nearby.',
    // floor 20, the Street of Kings: a long hall of pillars where the Tomb King waits. Beaten once, the Cavern's door
    // offers floor 21 as a start (data/zones.js startsIn).
    guardian: { kind: 'tombking', hoardLine: 'In the treasury of its tomb', at: { x: 12, y: 8 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XffffffffffffffffffffXXX',
      'XXffffffffffffffffffffXX',
      'XXfXfffXfffXfffXfffXffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXfXfffXfffXfffXfffXffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXfXfffXfffXfffXfffXffXX',
      'XXffffffffffffffffffffXX',
      'XXXfffffffffffffffffffXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { umbritebar: 3, goldbar: 4, magmageode: 3, heartstone: 2 },
      arrive: 'A long hall of pillars. At its heart something robed in sand rises from the floor, a gold circlet on its brow.' } },
  // v387 (roadmap 122g): the Umbrite Veins: wide chambers joined by narrow seams (shape 'veins': chambers, how many and
  // how wide; seams wind between them). Umbrite is richest here. tremor: every `every` seconds the cavern shakes;
  // `rocks` stones fall near you (within `near` tiles), one of them where you stand; a shadow marks each `warn` seconds
  // before it lands; a stone that lands on you costs `hurt` of your health. A fallen stone is a rock, new ore to mine
  // (systems/tremors.js). Warned, so moving is the answer: standing still to mine is the gamble.
  { id: 'veins', name: 'The Umbrite Veins', from: 21, to: 30, look: 'veins', shape: 'veins', size: { w: 30, h: 20 }, rocks: 0.35,
    chambers: { count: [5, 7], radius: [2.5, 4.5] }, kinds: ['bull', 'sandspitter', 'serpent'], vein: { share: 0.25, ore: TILE.umbriteRock },   // vein: of the rocks, this share umbrite besides the floor's own
    tremor: { every: [10, 16], rocks: [3, 5], near: 6, warn: 1.5, hurt: 0.12 },
    arrive: 'Violet veins run through the rock, and the whole cavern trembles now and then. Watch for shadows: stone falls here.',
    // floor 30, the Veinheart: a camp in a cave of glowing umbrite, safe; its fire gives back half your health once a day
    // (as the Ember Gate's), and a small seam of umbrite rings it.
    landmark: { name: 'The Veinheart', heal: 0.5, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XfffffXXXXXXXXX**XXXXXXX',
      'XffffffXXXXXXX*ff*XXXXXX',
      'XXffffffffffffffff*XXXXX',
      'XXXffffffffffffffffXXXXX',
      'XXXfffffffffffffffffXXXX',
      'XXffffffffȵffffffffffXXX',
      'XXffffffffffffffffffffXX',
      'XXXffffffffffffffffffXXX',
      'XXXXfffffffffffffffLfXXX',
      'XXXXXffffffffffffffffXXX',
      'XXXXXXfffffffffffffXXXXX',
      'XXXXXXXXffffffff*XXXXXXX',
      'XXXXXXXXXX**XXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A cave of glowing umbrite, still and quiet; the trembling stops here. Someone kept a fire by the veins.' } },
  // v388 (roadmap 122h): the Drowned Necropolis: tomb islands in black water, joined by causeways (the Flooded Galleries'
  // shape 'islands', with its own numbers and look). flood: the water rises: from `start` seconds after you arrive, one
  // step of ground further from the water floods every `every` seconds, up to `most` steps; floodwater (FLOOD) slows
  // everyone who wades it (data/surfaces.js wade), and with chill (a flooding floor's) it costs that share of your
  // health a second. The landing never floods. The faster you find the ladder, the drier it is (systems/floods.js).
  { id: 'necropolis', name: 'The Drowned Necropolis', from: 31, to: 40, look: 'necropolis', shape: 'islands', size: { w: 36, h: 24 }, rocks: 0.14,
    islands: [6, 8], radius: [3, 5], water: 'cave', kinds: ['rex', 'shade', 'serpent'],
    flood: { start: 6, every: 8, most: 6, chill: 0 },
    arrive: 'Tombs stand on islands in black water, joined by old causeways. The water is rising.',
    // floor 40, the Sunken Throne: a pillared hall half under water, where the Drowned Regent waits. Beaten once, the
    // Cavern's door offers floor 41 as a start.
    guardian: { kind: 'drownedregent', hoardLine: 'Under the waters of its throne room', at: { x: 12, y: 8 }, ladder: { x: 12, y: 12 }, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XffffffffffffffffffffXXX',
      'XXffȶȶffffffffffffȶȶffXX',
      'XXffȶȶffffffffffffȶȶffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXffȶȶffffffffffffȶȶffXX',
      'XXffȶȶffffffffffffȶȶffXX',
      'XXffffffffffffffffffffXX',
      'XXffffffffffffffffffffXX',
      'XXXffȶȶffffffffffȶȶffXXX',
      'XXXXffffffffffffffffXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      hoard: { umbritebar: 4, goldbar: 5, magmageode: 4, heartstone: 3 },
      arrive: 'A throne room, black water pooled between its flagstones. Something drifts up out of a pool, crowned in coral and dripping, and turns to face you.' } },
  // v389 (roadmap 122i): the Abyss, below the last guardian: each floor borrows one of the four bands above (its shape,
  // look, creatures' place and mechanic, not its camp or guardian), picked by floor and day, and from its first floor
  // adds a second mechanic that suits any shape (the Hollow's Deep waits until 141; the Cavern is the harder descent):
  // tremors (tremor) or patches of sinking sand (sand), never the one the band already has. Its creatures: the whole
  // Cavern's. data/bands.js deepIn.
  { id: 'abyss', name: 'The Abyss', from: 41, to: Infinity, look: null, shape: 'room', borrow: ['drifts', 'streets', 'veins', 'necropolis'],
    doubleFrom: 41, overlays: ['tremor', 'sand'], overlayNote: { tremor: 'and shaking', sand: 'and drifted with sinking sand' },
    tremorOverlay: { every: [10, 16], rocks: [3, 5], near: 6, warn: 1.5, hurt: 0.12 }, sandOverlay: { patches: [3, 5], size: [10, 24] },
    arrive: 'The Abyss: below the last of the old tombs, every floor is like one of the places above, and worse.' },
];
