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
export const COOLED = 'ɉ';   // quenched lava, cooled to black slag (walkable)
// A tile quenched costs a charge of the can's water and the energy of a watering (Stardew's: 2).
export const QUENCH = { water: 1, energy: 2 };
// v391 (roadmap 123b): a fire vent's grate in the Bellows (walkable; it blasts on its line's beat).
export const VENT_GRATE = 'Ɋ';

export const VENT_BANDS = [
  { id: 'slag', name: 'The Slag Galleries', from: 1, to: 4, look: 'slag', shape: 'slag', size: { w: 30, h: 20 }, rocks: 0.28,
    lakes: { count: [3, 5], size: [30, 70], most: 0.4, islands: 2 }, quench: true, kinds: ['emberslime', 'sprite', 'lurker'],
    arrive: 'Lakes of lava fill the galleries, slag cooling at their shores. Your watering can would cool it, a tile at a time.' },
  // v391 (roadmap 123b): the Bellows: long halls (the Frost Halls' shape 'halls', without ice) crossed by lines of fire
  // vents (VENT_GRATE). vents: how many lines a floor has, each line's beat (`period` seconds, a little different line to
  // line), the `warn` seconds it glows before it blasts, the `blast` seconds the fire lasts, and the share of your
  // health it costs to stand in it (systems/vents.js). Cross between beats.
  { id: 'bellows', name: 'The Bellows', from: 5, to: 9, look: 'bellows', shape: 'halls', size: { w: 30, h: 20 }, rocks: 0.6,   // the halls hold few tiles: 0.6 keeps a run's cinder and ore (tools/delve.mjs)
   
    halls: [7, 10], width: [2, 3], rooms: [1, 3], ice: 0, stoppers: 0, kinds: ['golem', 'magmaram', 'hound'],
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
  { id: 'ash', name: 'The Ash Slopes', from: 1, to: 4, look: null, shape: 'room', kinds: ['stormwing', 'ashswarm', 'rex'] },
  { id: 'crown', name: 'The Smoke Crown', from: 5, to: 9, look: null, shape: 'room', kinds: ['cragspitter', 'cragshell', 'serpent'] },
];
