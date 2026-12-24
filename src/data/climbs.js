// v390 (roadmap 123a): the Ember Vent and the Smoke Peak by band (docs/sketches/123-vent-and-peak.md). Both were the
// same Stardew role (the volcano dungeon) with the same creatures; each now has its own identity: the Vent is heat
// and the forge (inside the furnace), the Peak open air and weather (up the outside of the mountain). Ten floors each:
// two bands of four with a camp on the 5th (the second band's first floor: landmarkAt 1, from roadmap 123b and 123c),
// the top room on the 10th (data/zones.js top). Band fields as the Hollow's and the Cavern's (data/bands.js); kinds:
// each climb's six of the twelve kinds the two used to share. A band with no shape yet keeps the one-room floor.
//
// The Slag Galleries: lava lakes cut the floor, with stone shores (shape 'slag', systems/hollowGen.js): lakes, how many
// and how big; a winding way round them on dry ground always joins the landing to the rest of the floor, and islands
// out in the lava (pockets: the ladder never hides there) hold ore. quench: the watering can cools a lava tile to
// slag (COOLED, walkable) for the visit, one charge of water a tile (systems/quench.js): your own bridge, a short cut,
// a way out to the islands.
import { TILE } from './tiles.js';
export const COOLED = TILE.cooledLava;   // quenched lava, cooled to black slag (walkable)
// A tile quenched costs a charge of the can's water and the energy of a watering (Stardew's: 2).
export const QUENCH = { water: 1, energy: 2 };
// v391 (roadmap 123b): a fire vent's grate in the Bellows (walkable; it blasts on its line's beat).
export const VENT_GRATE = TILE.ventGrate;
// v392 (roadmap 123c): the edge of an Ash Slopes terrace: open (nothing stops you), and a drop back a floor.
export const LEDGE = TILE.ledge;
// v393 (roadmap 123d): a fumarole in the Smoke Crown: a vent in the rock breathing smoke (solid).
export const FUMAROLE = TILE.fumarole;

export const VENT_BANDS = [
  { id: 'slag', name: 'The Slag Galleries', from: 1, to: 4, look: 'slag', shape: 'slag', size: { w: 30, h: 20 }, rocks: 0.28,
    lakes: { count: [3, 5], size: [30, 70], most: 0.4, islands: 2 }, quench: true, kinds: ['emberslime', 'sprite', 'lurker'],
    arrive: 'Lakes of lava fill the galleries, slag cooling at their shores. Your watering can would cool it, a tile at a time.' },
  // v391 (roadmap 123b): the Bellows: long halls (the Frost Halls' shape 'halls', without ice) crossed by lines of fire
  // vents (VENT_GRATE). vents: how many lines a floor has, each line's beat (`period` seconds, a little different line to
  // line), the `warn` seconds it glows before it blasts, the `blast` seconds the fire lasts, and the share of your
  // health it costs to stand in it (systems/vents.js). Cross between beats.
  { id: 'bellows', name: 'The Bellows', from: 5, to: 9, look: 'bellows', shape: 'halls', size: { w: 36, h: 24 }, rocks: 0.38,   // (191: 0.6 to 0.38 as the halls widened) it keeps a run's cinder and ore (tools/delve.mjs)
   
    halls: [7, 10], width: [3, 4], rooms: [1, 3], ice: 0, stoppers: 0, kinds: ['golem', 'magmaram', 'hound'],
    vents: { lines: [3, 5], period: [2.6, 3.6], warn: 0.8, blast: 0.6, hurt: 0.12 },
    arrive: 'Brass-red halls, and lines of grates across them that breathe fire on a beat. Watch the glow; cross between blasts.',
    // floor 5, the Bellows Rest: a camp the forge-goers kept: safe; its fire gives back half your health once a day (as
    // the Cavern's camps); its pool refills the watering can.
    landmarkAt: 1, landmark: { name: 'The Bellows Rest', heal: 0.5, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XfffffffffffXXXXXXXXXXXX',
      'XXffffffffffffXXXX##XXXX',
      'XXXfffffffffffffff#fXXXX',
      'XXXfffffȶȶȶfffffffffXXXX',
      'XXXfffffȶȶȶffȵffffffXXXX',
      'XXXffffffȶffffffffffXXXX',
      'XXXXfffffffffffffffffXXX',
      'XXXXXfffffffffffffLffXXX',
      'XXXXXXffffffffffffffXXXX',
      'XXXXXXXXffffffffffXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A still room off the furnace, a pool of clear water and an old fire. Fill your can here.' } },
];
export const PEAK_BANDS = [
  // v392 (roadmap 123c): the Ash Slopes: terraces in the open air (shape 'slopes': terraces, how tall; ramps, how many
  // gaps each ledge leaves), each above a ledge (LEDGE): step onto one and you drop back a floor (off floor 1, out of
  // the Peak), losing `ledge.hurt` of your health (Nuno: keep the ledges). gust: every `every` seconds the wind rises:
  // ash streams first for `warn` seconds, then it blows for `blow` seconds, pushing everyone at `push` times walking
  // pace (creatures too), mostly downhill toward the ledge below (dirs: weights for down, left, right). Lean into it.
  { id: 'ash', name: 'The Ash Slopes', from: 1, to: 4, look: 'ash', shape: 'slopes', size: { w: 30, h: 20 }, rocks: 0.55,   // terraces and ledges leave less room: 0.55 keeps a run's ore (tools/delve.mjs)
   
    terraces: { height: [3, 4], ramps: [1, 2] }, ledge: { hurt: 0.05 }, kinds: ['stormwing', 'ashswarm', 'rex'],
    gust: { every: [8, 12], warn: 1.5, blow: 2, push: 0.6, dirs: { down: 3, left: 1, right: 1 } },
    arrive: 'Terraces of ash in the open air, and the drop below each one. The wind gusts here: watch the ash, and lean into it.' },
  // v392: floor 5, the Lookout (the Smoke Crown's first floor): a camp open to the sky, the island far below; safe, its
  // fire gives back half your health once a day (as the other climbs' camps). The Smoke Crown's own floors: roadmap 123d.
  // v393 (roadmap 123d): the Smoke Crown: broken ground round fumaroles (the Drifts' open-field shape 'dunes', its ridges
  // for fissures, no sand). smoke: `fumaroles` vents (FUMAROLE, solid) breathe banks of smoke (`banks` at once, each
  // `radius` tiles) that drift with the floor's wind at `drift` px a second; inside one you see only `vision` px around
  // you, but the ladders' signs glow through (systems/smoke.js).
  { id: 'crown', name: 'The Smoke Crown', from: 5, to: 9, look: 'crown', shape: 'dunes', size: { w: 30, h: 20 }, rocks: 0.45,
    sand: { patches: [0, 0], size: [0, 0], most: 0 }, ridges: { count: [4, 6], length: [5, 12] }, kinds: ['cragspitter', 'cragshell', 'serpent'],
    smoke: { fumaroles: [3, 5], banks: [3, 5], radius: [2.5, 4], drift: 9, vision: 34 },
    arrive: 'Broken black rock round smoking vents near the summit. Banks of smoke roll across: inside one you can barely see.',
    landmarkAt: 1, landmark: { name: 'The Lookout', heal: 0.5, plan: [
      'XXUXXXXXXXXXXXXXXXXXXXXX',
      'XffffffXXXXXXXXXXXXXXXXX',
      'XffffffffXXXXXXXXXXXXXXX',
      'XfffffffffffffXXXXXXXXXX',
      'XXffffffffffffffffXXXXXX',
      'XXXfffffffffȵffffff#XXXX',
      'XXXffffffffffffffffffXXX',
      'XXXXfffffffffffffffffXXX',
      'XXXXXffffffffffffLfffXXX',
      'XXXXXXfffffffffffffffXXX',
      'XXXXXXXfffffffffffffXXXX',
      'XXXXXXXXXffffffffffXXXXX',
      'XXXXXXXXXXXXffffXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
      'XXXXXXXXXXXXXXXXXXXXXXXX',
    ],
      arrive: 'A ledge open to the sky, the whole island far below. Climbers kept a fire here, out of the wind.' } },
];
