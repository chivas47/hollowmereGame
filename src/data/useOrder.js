// 237: who answers Use first. A system registers what it does with Use (and the HUD's words for it) at one of these
// levels, highest first; the first to claim the press ends it: addInteraction(USE.fixture, fn), addPrompt(USE.fixture, fn).
// Two systems at the same level must never claim the same press, or the order main.js loads them in would decide it:
// tests/use-order.test.mjs tries every tile of every map and fails when two do. Move one of them a level up then, or
// add a level between; the numbers are only an order.
export const USE = {
  placing: 300,     // placing or moving a building: every press is its
  fishing: 200,     // a line is out: every press is its
  riding: 199,      // on the horse: get off
  seated: 198,      // sitting: stand up
  neighbour: 100,   // a neighbour you face
  mariner: 99,      // the pendant seller on a rainy beach
  child: 98,        // your children
  horse: 97,        // the horse
  pet: 96,          // the pet
  coopAnimal: 95,   // a coop animal
  barnAnimal: 94,   // a barn animal
  onTop: 74,        // what lies on or in another thing, before the thing itself (a garden pot, a fence, the rock pool, a floor type's pieces)
  ownUse: 73,       // a thing with a use of its own, before the general rule for its kind at fixture (a chest or bin among placed objects, a door to go in by)
  fixture: 72,      // what stands on a map and does something: doors, counters, ladders, shrines, placed objects
  furnishing: 71,   // the quieter pieces: a wall or a shelf that only reads, the stove, the mailbox, the stalls
  building: 70,     // the farm's own buildings and the farmhouse's fittings
  scenery: 69,      // scenery with words, only straight ahead
  crabPot: 68,      // a crab pot, before the water it stands in
  beforeTool: 67,   // something special before a tool's work on the same tile (the Lantern Float before casting, cheat mode before the pickaxe)
  mineRock: 66,     // the pickaxe on rock, the gold pan on water
  cast: 65,         // the rod on water
  landmark: 64,     // the landmarks of the wild maps, and a crab pot set on water
  stump: 63,        // the axe on a stump
  debris: 62,       // any tool on what is in the way: debris, a fallen trunk, thick weeds, the broken bridge
  weed: 61,         // any tool on a weed in the Wilds
  refill: 60,       // the can at a well or pond
  gather: 59,       // forage and giant crops, before the weapon, so a weapon in hand still picks up
  weapon: 58,       // the weapon's swing: it takes every press while held
  thrown: 57,       // a bomb or a home charm from the kit
  sow: 56,          // cones and grass from the kit, the can on the island's basins
  put: 55,          // anything else set down from the kit; the hoe at a dig
  quench: 51,       // the can on lava
  soil: 50,         // the farm's soil: hoe, water, plant, harvest
  noSoil: 45,       // why the ground here cannot be hoed
  eat: 44,          // eating what you hold, when nothing else wants the press
};
