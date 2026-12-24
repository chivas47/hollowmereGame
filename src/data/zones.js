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
//   bands     the zone's depth bands (data/hollow.js BANDS for the Hollow): shapes, looks, landmarks, guardians; deep(n,
//             roll): what a floor of its deepest band borrows (data/bands.js deepIn)
//   types     whether its floors have types and marked ladders (data/floors.js, systems/floors.js; which types, and from
//             which floor: each type's from[zone])
//   lift      whether it has the lift (its stops, every fifth floor, are never busy)
//   modifiers whether its floors roll the rare modifiers (data/hollow.js MODIFIERS: a dark floor, a rich seam)
//   beaten(S) the ids of its bands whose guardians have fallen, from the save
//   record(S) the zone's own record in the save: { rested (the day its camps' fire was last used), beaten (the ids of its
//             bands whose guardian has fallen) }; a camp's heal: its landmark's
//   starts    v386: a zone with no lift: the floors a visit may start from, 1 and the floor below each fallen guardian
//   busy      whether busy floors (data/monsters.js BUSY) roll here
//   chest     a random chest's chance on a floor (strength 10 and up)
import { CAVERN, HOLLOW_GOLD } from './cavern.js';
import { VENT } from './forge.js';
import { PEAK } from './nuts.js';
import { CHEST_CHANCE } from './guild.js';
import { FLOOR_FINDS } from './weapons.js';
import { BANDS, bandOf, specialOf, deepFloor } from './hollow.js';
import { CAVERN_BANDS } from './sunken.js';
import { VENT_BANDS, PEAK_BANDS } from './climbs.js';
import { bandIn, specialAt, deepIn } from './bands.js';
import { TILE } from './tiles.js';

// The rock a share of rolls gives, from a list of [tile, share] tried in order, else plain stone.
const pick = (roll, list) => { let acc = 0; for (const [t, p] of list) { acc += p; if (roll < acc) return t; } return TILE.stoneRock; };

export const ZONES = {
  hollow: {
    name: 'The Hollow', eff: (n) => n, salt: 13, walls: 0.05, lava: 0, rocks: 0.3, theme: null,
    rock: (roll, n, ore) => {
      if (n >= HOLLOW_GOLD.from && roll < HOLLOW_GOLD.chance) return TILE.goldRock;
      if (ore) return n >= 6 && roll < 0.35 ? TILE.ironRock : TILE.copperRock;
      return n >= 6 && roll < 0.1 ? TILE.ironRock : roll < 0.1 + Math.min(0.3, 0.1 + n * 0.02) ? TILE.copperRock : TILE.stoneRock;
    },
    doors: { [CAVERN.doorFloor]: { ...CAVERN.door, tile: TILE.cavernDoor } },
    deepest: (S, n) => { S.mineDeepest = Math.max(S.mineDeepest, n); },
    bands: { list: BANDS, of: bandOf, special: specialOf, deep: deepFloor }, types: true, lift: true, modifiers: true, record: (S) => S.hollow, beaten: (S) => S.hollow?.beaten || [],
    busy: true, chest: CHEST_CHANCE,
    finds: FLOOR_FINDS,   // v394: a zone's own finds by floor, opt-in (G.S.finds holds the Hollow's floors; was every zone without finds: false, so the Vent's camp held the Hollow's floor 5 knife and taking it spent the Hollow's)
  },
  cavern: {
    name: CAVERN.name, eff: CAVERN.eff, salt: 31337, walls: 0.08, lava: 0, rocks: 0.4, theme: 'sand',
    rock: (roll, n) => { const um = CAVERN.umbrite(n); return pick(roll, [[TILE.umbriteRock, um], [TILE.goldRock, CAVERN.gold], [TILE.ironRock, CAVERN.iron]]); },
    doors: { [VENT.doorFloor]: { ...CAVERN.door, tile: TILE.ventDoor } },
    deepest: (S, n) => { S.cavernDeepest = Math.max(S.cavernDeepest || 0, n); },
    // v382 (roadmap 122a): bands of 10 (data/sunken.js) and floor types; no lift, no modifiers yet (their numbers are the Hollow's)
    bands: { list: CAVERN_BANDS, of: (n) => bandIn(CAVERN_BANDS, n), special: (n, beaten) => specialAt(CAVERN_BANDS, n, beaten), deep: (n, roll) => deepIn(CAVERN_BANDS, n, roll) }, types: true,
    record: (S) => S.sunken, beaten: (S) => S.sunken?.beaten || [], starts: true,
    busy: false, chest: CAVERN.chest,
  },
  vent: {
    name: VENT.name, eff: VENT.eff, salt: 77777, walls: 0.08, lava: VENT.lava, rocks: 0.3, theme: 'ember',
    rock: (roll, n, ore) => { const list = [[TILE.cinderRock, VENT.cinder], [TILE.umbriteRock, VENT.umbrite], [TILE.goldRock, VENT.gold]]; return pick(ore ? roll * list.reduce((t, [, p]) => t + p, 0) : roll, list); },   // v390: ore, never plain stone (the Slag Galleries' islands)
    doors: {}, top: { from: VENT.floors, room: 'forge' },
    deepest: (S, n) => { S.ventDeepest = Math.max(S.ventDeepest || 0, n); },
    // v390 (roadmap 123a): bands of four (data/climbs.js) and floor types
    bands: { list: VENT_BANDS, of: (n) => bandIn(VENT_BANDS, n), special: (n, beaten) => specialAt(VENT_BANDS, n, beaten) }, types: true, busy: false, chest: CHEST_CHANCE,
    record: (S) => S.climbs.vent,   // v391: its camp's day
  },
  peak: {
    name: PEAK.name, eff: PEAK.eff, salt: 55555, walls: 0.08, lava: PEAK.lava, rocks: 0.3, theme: 'peak',
    rock: (roll) => pick(roll, [[TILE.cinderRock, PEAK.cinder], [TILE.umbriteRock, PEAK.umbrite], [TILE.goldRock, PEAK.gold]]),
    doors: {}, top: { from: PEAK.floors, room: 'summit' },
    deepest: (S, n) => { S.nuts.peakDeepest = Math.max(S.nuts.peakDeepest, n); },
    bands: { list: PEAK_BANDS, of: (n) => bandIn(PEAK_BANDS, n), special: (n, beaten) => specialAt(PEAK_BANDS, n, beaten) }, types: true, busy: false, chest: CAVERN.chest,   // v390
    record: (S) => S.climbs.peak,   // v391: its camp's day (roadmap 123c)
    sky: true,   // v394 (roadmap 124a): up the outside of the mountain: the hour's light, as outdoors, not the cave's ring
  },
};
export const zoneOf = (id) => ZONES[id] || ZONES.hollow;
// v386 (roadmap 122f): where a visit to a zone without a lift may start: floor 1, and the floor below each band whose
// guardian has fallen (Spelunky's shortcuts by role: earned once, used every run).
export function startsIn(zone, S) {
  const Z = zoneOf(zone), beaten = Z.beaten?.(S) || [];
  return [1, ...(Z.bands?.list || []).filter((b) => b.guardian && beaten.includes(b.id) && Number.isFinite(b.to)).map((b) => b.to + 1)];
}
// The landmark or lair floor n is in a zone with bands ('landmark', 'guardian' or null).
// v382: beaten from the save (each zone's own guardians: its beaten(S)).
export const specialIn = (zone, n, S) => { const Z = zoneOf(zone); return Z.bands?.special(n, Z.beaten?.(S) || []) || null; };
