// v380 (roadmap 121d): the mine's zones, one entry each, so the floor builder (systems/mine.js genFloor) reads data
// instead of asking "is this the cavern? the vent? the peak?" in every line. A new zone, or bands and floor types for
// an old one (the Sunken Cavern next), is an entry here plus its data.
//   name      a plain floor's name ("The Hollow, floor 3"), unless its band names it
//   eff(n)    the Hollow-floor strength of floor n (monsters, geodes, chests)
//   salt      mixed into the floor's seed, so zones with the same floor number differ
//   walls     share of the one-room floor's tiles that are loose walls; lava: share that is lava (after walls)
//   rocks     share of the one-room floor's open tiles that hold a rock
//   rock(roll, n, ore)  the rock tile a roll gives on floor n (ore: never plain stone)
//   theme     its cave ground (render/tiles.js CAVE_COLS), unless its band has its own look
//   doors     floor -> { x, y, tile }: a door kept on that floor however it is built (the Hollow's to the Cavern, ...)
//   top       the floor where the zone ends in a quiet room ('forge', 'summit'), from that floor on
//   deepest(S, n)  records the deepest floor reached
//   bands     the zone's depth bands (data/hollow.js BANDS for the Hollow): shapes, looks, landmarks, guardians
//   types     whether its floors have types and marked ladders (data/floors.js, systems/floors.js)
//   busy      whether busy floors (data/monsters.js BUSY) roll here
//   chest     a random chest's chance on a floor (strength 10 and up)
import { CAVERN, HOLLOW_GOLD } from './cavern.js';
import { VENT } from './forge.js';
import { PEAK } from './nuts.js';
import { CHEST_CHANCE } from './guild.js';
import { BANDS, bandOf, specialOf } from './hollow.js';

// The rock a share of rolls gives, from a list of [tile, share] tried in order, else plain stone.
const pick = (roll, list) => { let acc = 0; for (const [t, p] of list) { acc += p; if (roll < acc) return t; } return 'r'; };

export const ZONES = {
  hollow: {
    name: 'The Hollow', eff: (n) => n, salt: 13, walls: 0.05, lava: 0, rocks: 0.3, theme: null,
    rock: (roll, n, ore) => {
      if (n >= HOLLOW_GOLD.from && roll < HOLLOW_GOLD.chance) return '%';
      if (ore) return n >= 6 && roll < 0.35 ? 'i' : 'c';
      return n >= 6 && roll < 0.1 ? 'i' : roll < 0.1 + Math.min(0.3, 0.1 + n * 0.02) ? 'c' : 'r';
    },
    doors: { [CAVERN.doorFloor]: { ...CAVERN.door, tile: '^' } },
    deepest: (S, n) => { S.mineDeepest = Math.max(S.mineDeepest, n); },
    bands: { list: BANDS, of: bandOf, special: specialOf }, types: true, busy: true, chest: CHEST_CHANCE,
  },
  cavern: {
    name: CAVERN.name, eff: CAVERN.eff, salt: 31337, walls: 0.08, lava: 0, rocks: 0.4, theme: 'sand',
    rock: (roll, n) => { const um = CAVERN.umbrite(n); return pick(roll, [['*', um], ['%', CAVERN.gold], ['i', CAVERN.iron]]); },
    doors: { [VENT.doorFloor]: { ...CAVERN.door, tile: '>' } },
    deepest: (S, n) => { S.cavernDeepest = Math.max(S.cavernDeepest || 0, n); },
    bands: null, types: false, busy: false, chest: CAVERN.chest, finds: false,
  },
  vent: {
    name: VENT.name, eff: VENT.eff, salt: 77777, walls: 0.08, lava: VENT.lava, rocks: 0.3, theme: 'ember',
    rock: (roll) => pick(roll, [['#', VENT.cinder], ['*', VENT.umbrite], ['%', VENT.gold]]),
    doors: {}, top: { from: VENT.floors, room: 'forge' },
    deepest: (S, n) => { S.ventDeepest = Math.max(S.ventDeepest || 0, n); },
    bands: null, types: false, busy: false, chest: CHEST_CHANCE,
  },
  peak: {
    name: PEAK.name, eff: PEAK.eff, salt: 55555, walls: 0.08, lava: PEAK.lava, rocks: 0.3, theme: 'peak',
    rock: (roll) => pick(roll, [['#', PEAK.cinder], ['*', PEAK.umbrite], ['%', PEAK.gold]]),
    doors: {}, top: { from: PEAK.floors, room: 'summit' },
    deepest: (S, n) => { S.nuts.peakDeepest = Math.max(S.nuts.peakDeepest, n); },
    bands: null, types: false, busy: false, chest: CAVERN.chest, finds: false,
  },
};
export const zoneOf = (id) => ZONES[id] || ZONES.hollow;
// The landmark or lair floor n is in a zone with bands ('landmark', 'guardian' or null).
export const specialIn = (zone, n, beaten = []) => zoneOf(zone).bands?.special(n, beaten) || null;
