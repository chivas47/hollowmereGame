// Where neighbours spend the day. v76: every day starts and ends at home (data/homes.js); between, blocks run
// from..to (minutes) on one map each. go: walk the path's spots in a loop, pausing at each. at: walk the spots once
// and stand at the last one. Neighbours find their own way between spots and from map to map (systems/routes.js),
// setting off a little early when the next block is on another map, so a path is just the places that matter.
// Rest days: (day - 1) % 7, 0 = Monday.
import { VENUES, venueMap } from './venues.js';
import { WET_AFTERNOON } from './villageWeather.js';
import { homeMap } from './homes.js';
import { VISITS, visitSpot } from './friends.js';
import { RAINWEAR } from './wardrobe.js';

const H = 60;
const go = (from, to, map, ...path) => ({ from: from * H, to: to * H, map, path });
const at = (from, to, map, ...path) => ({ from: from * H, to: to * H, map, path, stay: true });
// v149: walk with a friend (data/friends.js): follow them wherever they go (systems/npcs.js); path is where to
// wait if they are not out.
const along = (from, to, map, leader, ...path) => ({ from: from * H, to: to * H, map, path, with: leader });

// Places they share.
const BOARD = [11, 6];                                              // in front of the quest board
const ROUND_POND = [[20, 14], [36, 14], [36, 22], [20, 22]], ISLAND = [28, 18];   // 205: the park's walk, and the spot before its bandstand
const PENS = [[27, 11], [32, 11], [27, 10], [32, 12]];              // v166: round Tamsin's pens on the village's east road
const GREEN = [[6, 13], [4, 11], [8, 13]];                          // v166: the green by the benches, south of the square
const BENCH = [3, 14];                                              // v166: beside a bench on the green, watching Pip (v356: the benches moved)
const MASON = [['village', [20, 21]], ['town', [31, 11]]];          // v166: Aurel's jobs, the lower lane's wall and the town's
const ROSES = [4, 23];                                              // v175: beside Hester's rose bed
const CLOCK_STEPS = [9, 4];                                         // v175: the town hall steps, under the clock
// In the Lantern in the evening, each in their own place (v98: inside, at the tables; Lio on the stage).
const LANTERN = venueMap('tavern');
const TAVERN = { garrow: [4, 11], ferran: [8, 11], tamsin: [7, 11], aurel: [10, 11], aldous: [9, 11], sabine: [13, 11], emmet: [14, 11], bram: [4, 9], corvin: [7, 9], maren: [10, 9], hale: [13, 9], lio: [15, 10], juno: [11, 11], rook: [5, 11], wren: [6, 11], pell: [12, 11] };
// v98: keepers work inside their buildings, behind the counter (data/venues.js spot).
const KEEP = (id) => [venueMap(id), VENUES[id].spot];
// Every front door in the village, for Juno's round.
const DOORS = [[2, 4], [6, 4], [17, 4], [21, 4], [25, 8], [31, 8], [14, 20], [5, 20]];   // v159: Esme and Kit on the east road, Rook and Nell on the lower lane

// 241: their own round of the village or the town, each with its reason. No two neighbours share one
// (tests/personality.test.mjs), so where you meet someone says who they are.
const ROUND = {
  ines: [[19, 7], [9, 16], [2, 21]],               // the village's flowers: Tavi's planter, Nell's beds, Hester's garden
  bram: [[7, 8], [17, 8], [23, 13], [5, 13]],      // the benches he built, Tamsin's barn beams, the green
  odile: [[13, 22], [29, 23], [32, 21]],           // the quiet south side and the village pond, well away from the square
  tavi: [[2, 7], [12, 13], [24, 22], [36, 16]],    // corner to corner, pacing out the page
  taviEast: [[36, 5], [36, 13], [37, 22]],         // your fence line, measured from the village's side
  taviDusk: [[23, 3], [30, 17], [14, 25]],         // sightings for the map before the light goes
  wren: [[10, 14], [18, 12], [12, 4]],             // the day's parcels, dropped off on the way to the Lantern
  wrenOff: [[20, 5], [8, 13], [8, 20], [26, 20]],  // taking orders door to door on her day off
  corvin: [[36, 9], [30, 10], [24, 9]],            // cooling off along the top of the town
  hob: [BOARD, [9, 10], [14, 7]],                  // the notices, the gossip, the market side of the square
  maren: [[24, 12], [16, 9], [8, 12]],             // a brisk turn before the clinic opens
  marenCalls: [[6, 5], [5, 21], [7, 25], [18, 21]],   // house calls: Bram, Nell, Hester and Wilmot, Rook
  hale: [[12, 2], [17, 5], [19, 3]],               // the old mine mouth and the edge of the crag, for tracks
  pell: [[13, 5], [26, 10], [8, 14]],              // the notices, the pens and the green: where the pupils are
  pellOff: [[13, 4], [22, 12], [33, 13]],          // the hall, then the long way home with a book
  esme: [[2, 9], [19, 14], [33, 21]],              // three places the evening light lands
  kit: [[13, 8], [33, 9], [33, 20], [12, 20]],     // the test lane: a lap of the village's roads
  garrow: [[35, 21], [21, 12], [6, 9]],            // the village pond, to be rude about it, then a slow look round
  ysolde: [[19, 9], [16, 13], [7, 11]],            // baskets, sold at the edge of the square
  tamsin: [[22, 9], [31, 13], [10, 12]],           // milk, dropped off on her day off
  aurel: [[9, 8], [12, 12], [18, 10]],             // the fountain's rim and the paving, looking for cracks
  aldous: [[17, 12], [26, 13], [31, 14]],          // old stones built into the town's kerbs
  hester: [[12, 6], [16, 11], [2, 13]],            // the almanac's readings: the notices, the fountain, the green
  wilmot: [[11, 4], [20, 9], [33, 8]],             // every clock in town
  thorne: [[7, 9], [25, 12], [29, 10]],            // flour from Fenn's, then the emptiest side of town
  sabine: [[2, 7], [12, 7], [21, 7]],              // the platform, end to end, before the halt opens
  lamp: [[4, 5], [12, 9], [18, 11]],               // the channels, counting lamps
};

// 241: calling at your farm. It is your place of work, so nobody walks a round there: each caller comes on set
// days for a reason, stops at one spot on the lane by the way in (never on ground you can farm, nor in front of the
// house, bin, well or workbench) and goes. One caller at a time, none on a Sunday. Everyone else goes round by the
// road (systems/routes.js). from: the hour; days: 0 = Monday.
export const CALL_MINUTES = 30;   // the shortest block there is (MIN_BLOCK)
export const CALL_LEAD = 60;      // and when they set off: across the village takes longer than the usual half hour (systems/npcs.js goalOf); early
                                  // or late, they stay CALL_MINUTES at most
export const CALLS = {
  juno: { days: [0, 1, 2, 3, 4, 5], from: 9, at: [5, 4], face: 'up' },     // the post
  ines: { days: [0, 3], from: 14, at: [2, 4], face: 'down' },               // what is in flower
  bram: { days: [1], from: 14, at: [7, 4], face: 'up' },                    // a knock on the bin he built
  odile: { days: [2, 5], from: 14, at: [2, 4], face: 'down' },              // to see your water, on the way to the pier
  tavi: { days: [4], from: 14, at: [4, 4], face: 'down' },                  // one fence post
};
export function callOf(id, wd) {
  const c = CALLS[id];
  return c?.days.includes(wd) ? { from: c.from * H, to: c.from * H + CALL_MINUTES, map: 'farm', path: [c.at], stay: true, face: c.face, lead: CALL_LEAD, stop: CALL_MINUTES } : null;
}

const DAYS = {
  // Ines keeps hives in the Wilds meadow, then goes round the village's flowers; Sundays the same, then the shore.
  ines: (wd) => (wd === 6
    ? [go(9, 12, 'village', ...ROUND.ines), go(12, 16, 'beach', [8, 4], [16, 5], [12, 7])]
    : [go(7, 11, 'wilds', [5, 6], [8, 11], [3, 12], [6, 9]), go(13, 18, 'village', ...ROUND.ines)]),
  // Bram runs the carpentry in town, shut on Tuesdays; then he goes round what he has built.
  bram: (wd) => (wd === 1
    ? [go(9, 17, 'village', ...ROUND.bram)]
    : [at(9, 17, ...KEEP('carpenter')), at(17, 19, LANTERN, TAVERN.bram)]),
  // Odile fishes the Wilds pond at dawn (v147: facing the water), keeps to the village's quiet side, then mends nets on the pier. Fridays she only fishes.
  odile: (wd) => (wd === 4
    ? [{ ...at(6, 10.5, 'wilds', [14, 10]), face: 'right' }, go(10.5, 17, 'village', ...ROUND.odile), { ...at(19, 21, 'beach', [13, 4]), face: 'left' }]   // v149: dusk on the shore with Esme; v159: half an hour sooner, the village is bigger
    : [{ ...at(6, 10, 'wilds', [14, 10]), face: 'right' }, go(10, 14, 'village', ...ROUND.odile), at(14, 18, 'beach', [7, 9])]),
  // Tavi charts the valley: the village lanes, its east side and the forest one day, the town and the shore the next.
  tavi: (wd) => (wd === 6
    ? [go(10, 16, 'village', ...ROUND.tavi)]
    : wd % 2 === 0
      ? [go(8, 11, 'village', [1, 5], [22, 5], [22, 10], [17, 11]), go(11, 15, 'village', ...ROUND.taviEast), go(15, 18, 'forest', [3, 3], [20, 5], [12, 13])]
      : [go(8, 12, 'town', [2, 9], [21, 9], [21, 13], [2, 13]), go(12, 16, 'beach', [21, 4], [35, 16], [12, 8]), go(16, 18, 'village', ...ROUND.taviDusk)]),
  // Wren keeps the store 9 to 5 (shut Wednesdays), then a stroll through the village and the Lantern.
  wren: (wd) => (wd === 2
    ? [go(10, 16, 'village', ...ROUND.wrenOff), go(16, 19, 'beach', [10, 3], [24, 7])]
    : [at(9, 17, ...KEEP('store')), go(17, 19, 'village', ...ROUND.wren), at(19, 21, LANTERN, TAVERN.wren)]),   // v149: then the Lantern, beside Rook
  // Corvin at his anvil, an hour's walk to cool off, then the Lantern.
  corvin: () => [at(9, 16, ...KEEP('smithy')), go(16, 17, 'town', ...ROUND.corvin), at(17, 20, LANTERN, TAVERN.corvin)],
  // Hob does his errands in the village, then keeps the Lantern from noon to midnight.
  hob: () => [go(9, 11, 'village', ...ROUND.hob), at(12, 24, ...KEEP('tavern'))],
  // Doctor Maren: a morning walk, the clinic 9 to 3, house calls round the village, the Lantern.
  maren: () => [go(8, 9, 'town', ...ROUND.maren), at(9, 15, ...KEEP('clinic')), go(15, 18, 'village', ...ROUND.marenCalls), at(18, 21, LANTERN, TAVERN.maren)],
  // Warden Hale looks for tracks at first light, keeps the lodge all day and walks into town for the evening.
  hale: () => [go(6.5, 8, 'wilds', ...ROUND.hale), at(8, 18, ...KEEP('lodge')), at(18, 21, LANTERN, TAVERN.hale)],
  // Lio fiddles by the fountain, wanders the town with a stop at the park's bandstand (205), then plays outside the Lantern.
  lio: () => [at(10, 13, 'village', [12, 10]), go(13, 17, 'town', ISLAND, [30, 8], [12, 8], [5, 14]), at(17, 22, LANTERN, TAVERN.lio)],
  // Pell teaches at the town hall, shut Saturdays; Saturdays are for the forest.
  pell: (wd) => (wd === 5
    ? [go(9, 16, 'forest', [4, 4], [16, 6], [3, 10]), go(16, 19, 'town', ...ROUND.pellOff)]
    : [at(9, 15, venueMap('hall'), [14, 5]), go(15, 18, 'village', ...ROUND.pell), at(18, 21, LANTERN, TAVERN.pell)]),
  // Juno carries the mail: every village door, yours (CALLS), the town's doors, then the Lantern.
  juno: () => [go(6.5, 11, 'village', ...DOORS), go(11, 17, 'town', [4, 7], [34, 7], [16, 7], [5, 12], [15, 12], [19, 12], [14, 3]), at(17, 21, LANTERN, TAVERN.juno)],
  // Nell tends the garden between the south cottages, visits the old mine mouth, then sits by the square.
  // v149: Sundays she walks the shore with Ines.
  nell: (wd) => [go(7, 10.5, 'village', [5, 17], [8, 17], [3, 17]), wd === 6 ? along(13, 15, 'beach', 'ines', [8, 4]) : go(10.5, 15, 'wilds', [12, 2], [10, 4], [13, 5]), at(15, 19, 'village', [8, 11])],
  // Rook works on the beach all day, then the Lantern.
  rook: () => [go(8, 17, 'beach', [6, 11], [6, 9], [8, 7], [4, 8]), at(17, 21, LANTERN, TAVERN.rook)],
  // v161 (roadmap 75e, docs/sketches/75e-neighbours.md). Garrow lines out at dawn, keeps the boathouse counter 9 to 5
  // (out of sight inside; shut Thursdays: the dock, lunch at the Lantern, the square), then the Lantern with Rook.
  garrow: (wd) => (wd === 3
    ? [{ ...at(6, 11, 'mere', [17, 15]), face: 'up' }, go(13, 17, 'village', ...ROUND.garrow), at(18, 21, LANTERN, TAVERN.garrow)]
    : [{ ...at(6, 8.5, 'mere', [17, 15]), face: 'up' }, go(17, 18, 'village', [33, 20], [20, 20], [11, 12]), at(18, 21, LANTERN, TAVERN.garrow)]),
  // Ysolde cuts reeds on the north shore at dawn, weaves on her step, takes baskets into town, then the square;
  // Sundays she walks the shore with Esme.
  ysolde: (wd) => [go(7, 10, 'mere', [12, 3], [20, 3], [28, 3]), { ...at(10, 12, 'mere', [7, 20]), face: 'up' }, go(13, 15, 'town', ...ROUND_POND),
    wd === 6 ? along(16, 19, 'village', 'esme', ...ROUND.ysolde) : go(15, 18, 'village', ...ROUND.ysolde)],
  // Ferran lifts his eel traps on the east shore before dawn, mends them by Rook's boat, fishes the Wilds pond with
  // Odile on Tuesdays and Fridays (otherwise sleeps after lunch), then races Kit along the east road.
  ferran: (wd) => [go(5.5, 9, 'mere', [37, 9], [38, 12], [37, 15]), at(9, 12, 'beach', [8, 8]),
    ...([1, 4].includes(wd) ? [{ ...at(13, 15.5, 'wilds', [14, 11]), face: 'right' }] : []), go(16, 18, 'village', [34, 8], [24, 9], [34, 8]),
    ...(wd === 5 ? [at(19, 21, LANTERN, TAVERN.ferran)] : [])],
  // v166 (roadmap 75j, docs/sketches/75j-neighbours-two.md). Tamsin feeds and milks at the pens at dawn, keeps the
  // Ranch Supply counter 9 to 4 (shut Mondays and Tuesdays: the ranch all day; Tuesdays lunch at the Lantern and the
  // square), the pens again till dusk; Saturdays the Lantern after.
  tamsin: (wd) => (wd === 0
    ? [go(6, 12, 'village', ...PENS), go(13.5, 18, 'village', ...PENS)]
    : wd === 1
      ? [go(6, 11.5, 'village', ...PENS), at(12, 13.5, LANTERN, TAVERN.tamsin), go(14, 17, 'village', ...ROUND.tamsin)]
      : [{ ...at(5.5, 8.5, 'village', PENS[0]), face: 'right' }, at(9, 16, ...KEEP('ranch')),
        ...(wd === 5 ? [go(16.5, 17.5, 'village', ...PENS), at(18, 21, LANTERN, TAVERN.tamsin)] : [go(16.5, 19, 'village', ...PENS)])]),
  // Aurel at the day's job, the lower lane's wall in the village or the town's south wall on alternate days, lunch
  // at the Lantern, the job again, the square; Fridays the Lantern. Sundays the family's walk.
  aurel: (wd) => (wd === 6
    ? [go(10, 13, 'beach', [15, 3], [20, 5], [16, 7]), go(15, 17, 'village', ...ROUND.aurel)]
    : [{ ...at(7.5, 12, ...MASON[wd % 2]), face: 'up' }, { ...at(13, 17, ...MASON[wd % 2]), face: 'up' }, go(17, 18, 'village', ...ROUND.aurel),
      ...(wd === 4 ? [at(19, 21, LANTERN, TAVERN.aurel)] : [])]),
  // Bryn nurses at the clinic beside Doctor Maren 9 to 3, then sits on the green while Pip plays; Saturdays the
  // stalls with him.
  bryn: (wd) => (wd === 6
    ? [along(10, 13, 'beach', 'aurel', [17, 4]), along(15, 17, 'village', 'aurel', BENCH)]
    : wd === 5
      ? [go(10, 13, 'town', [9, 6], [10, 6], [12, 7]), { ...at(14, 17, 'village', BENCH), face: 'down' }]
      : [at(9, 15, venueMap('clinic'), [14, 5]), { ...at(16, 18, 'village', BENCH), face: 'down' }]),
  // Pip at school in the town hall with Pell (shut Saturdays), then the green with his mother watching; home by six.
  pip: (wd) => (wd === 6
    ? [go(10, 13, 'beach', [19, 3], [14, 5], [21, 7]), go(15, 17, 'village', ...GREEN)]   // runs ahead of them
    : wd === 5
      ? [along(10, 13, 'town', 'bryn', [10, 7]), go(14, 17, 'village', ...GREEN)]
      : [at(9, 14, venueMap('hall'), [12, 8]), go(14, 18, 'village', ...GREEN)]),
  // v175 (roadmap 75s, docs/sketches/75s-neighbours-three.md). Aldous keeps the museum every day 8 to 6, as its
  // hours are, then the Lantern.
  aldous: () => [go(7, 8, 'town', ...ROUND.aldous), at(8, 18, ...KEEP('museum')), at(18, 21, LANTERN, TAVERN.aldous)],
  // Hester tends her roses, writes the almanac on the green, sits in on Pell's lessons on Mondays and Thursdays,
  // then Nell's garden; Sundays she goes with Wilmot to wind the town hall clock.
  hester: (wd) => (wd === 6
    ? [{ ...at(7, 9, 'village', ROSES), face: 'left' }, along(10, 12, 'town', 'wilmot', [11, 4])]
    : [{ ...at(7, 9, 'village', ROSES), face: 'left' }, { ...at(9, 11, 'village', [3, 14]), face: 'down' },
      [0, 3].includes(wd) ? at(13, 15, venueMap('hall'), [18, 8]) : go(13, 15, 'village', ...ROUND.hester), { ...at(15, 17, 'village', [4, 17]), face: 'up' }]),
  // Wilmot walks slowly to town, the Anvil with Corvin (Kit's on the east road on Tuesdays and Fridays), a nap on
  // the green; Sundays he winds the town hall clock.
  wilmot: (wd) => (wd === 6
    ? [{ ...at(10, 12, 'town', CLOCK_STEPS), face: 'up' }]
    : [go(8, 10, 'town', ...ROUND.wilmot), [1, 4].includes(wd) ? { ...at(10, 12, 'village', [32, 9]), face: 'up' } : at(10, 12, venueMap('smithy'), [9, 6]),
      { ...at(14, 17, 'village', [6, 14]), face: 'left' }]),
  // v178 (roadmap 75w, docs/sketches/75w-neighbours-four.md). Thorne forages Cragmoor in the morning and carves by
  // his hut in the afternoon; Wednesdays he sits outside the Wardens' Lodge with Hale; Saturdays to town for flour.
  thorne: (wd) => [go(6, 12, 'mountain', [4, 12], [12, 12], [19, 9]),
    wd === 2 ? { ...at(13, 18, 'wilds', [16, 5]), face: 'up' } : wd === 5 ? go(13, 15, 'town', ...ROUND.thorne) : { ...at(13, 17, 'mountain', [17, 10]), face: 'left' }],
  // Sabine sweeps the platform, keeps the halt 7 to 5 (Sundays shut: the hot spring), the Lantern with Juno's crowd Tuesdays and Fridays.
  sabine: (wd) => (wd === 6
    ? [{ ...at(10, 15, 'railway', [17, 9]), face: 'down' }]
    : [go(6, 7, 'railway', ...ROUND.sabine), { ...at(7, 17, 'railway', [12, 5]), face: 'down' }, ...([1, 4].includes(wd) ? [at(18, 21, LANTERN, TAVERN.sabine)] : [])]),
  // Emmet walks the line with his tools, then Kit's on the east road on Tuesdays and Thursdays or the Anvil;
  // Saturdays the Lantern.
  emmet: (wd) => [go(8, 12, 'railway', [3, 5], [20, 5], [20, 8]),
    [1, 3].includes(wd) ? { ...at(13, 16, 'village', [31, 9]), face: 'up' } : at(13, 16, venueMap('smithy'), [11, 6]),
    ...(wd === 5 ? [at(19, 21, LANTERN, TAVERN.emmet)] : [])],
  // Esme paints in the forest, then the village, then the shore at dusk.
  esme: () => [go(9, 16, 'forest', [4, 4], [16, 6], [6, 11]), go(16, 19, 'village', ...ROUND.esme), at(19, 21, 'beach', [12, 4])],
  // Kit hangs about the Anvil in the morning and the square after; Saturdays at the beach.
  kit: (wd) => (wd === 5
    ? [go(9, 17, 'beach', [4, 6], [25, 7], [30, 13])]
    : wd === 6   // v149: Sundays Kit tags along on Tavi's round
      ? [at(8, 12, 'town', [12, 8]), along(13, 16, 'village', 'tavi', [12, 8]), at(16, 21, 'village', [29, 9])]
      : [at(8, 12, 'town', [12, 8]), go(12, 15, 'village', ...ROUND.kit), { ...along(15, 16, 'village', 'pip', GREEN[0]), tag: true },   // 134g: tag with Pip on the green
        go(16, 17, 'village', ...ROUND.kit), at(17, 21, 'village', [20, 14])]),
  // The Lamplighter only comes out after dark: by the ladder till midnight, then the channels.
  lamp: () => [at(18, 24, 'sewer', [20, 3]), go(24, 26, 'sewer', ...ROUND.lamp)],
};

// v146: rain days (Stardew's villagers keep a rain schedule). In rain or a storm every block outdoors goes to the
// neighbour's shelter instead: 'home' (their cottage, or out of sight over their shop), a place indoors, or 'out'
// for the two who go out anyway (Juno's mail does not wait; Kit tests the go-cart). Blocks already indoors stay.
export const RAIN_WEATHERS = ['rain', 'storm'];
const OUTDOORS = new Set(['farm', 'village', 'town', 'beach', 'forest', 'wilds', 'mountain', 'railway', 'grove', 'desert', 'mere']);
const RAIN = {
  ines: 'home',                      // jars honey in the kitchen
  bram: 'home',                      // his rest day by the stove
  odile: [LANTERN, [3, 8]],          // mends nets by the Lantern's window
  tavi: 'home',                      // inks the week's maps
  wren: [LANTERN, TAVERN.wren],
  corvin: [LANTERN, TAVERN.corvin],  // 241: no walk in the wet, straight to his table
  hob: 'home',                       // errands can wait
  maren: KEEP('clinic'),             // wet days bring colds: the clinic stays open till evening
  lio: [LANTERN, TAVERN.lio],        // plays to a damp, grateful room
  pell: [LANTERN, TAVERN.pell],      // marks slates at a table
  juno: 'out',
  nell: [LANTERN, [9, 8]],           // by the fire
  rook: 'home',
  esme: [LANTERN, [3, 7]],           // sketches the regulars, beside Odile
  kit: 'out',                        // tests the go-cart in the wet
  garrow: 'home',                    // v161: the boathouse counter
  ysolde: 'home',                    // the loom: reeds weave best damp
  ferran: 'out',                     // eels love the rain
  tamsin: 'home',                    // v166: the counter, or the kitchen on her days off
  aurel: [venueMap('smithy'), [7, 7]],   // by Corvin's forge, complaining
  bryn: 'home',
  pip: 'out',                        // 134e: out splashing in the puddles
  hester: 'home',                    // v175: the almanac
  wilmot: 'home',
  thorne: 'home', sabine: 'home', emmet: 'home',   // v178
};
// 134g: walks: a light rain's walks with a friend (sharedWalks); those go ahead, both under one umbrella.
export function rainDay(id, blocks, walks = []) {
  const shelter = RAIN[id] || 'home';
  if (shelter === 'out') return blocks;
  const under = (b) => walks.some((w) => (w.who === id && b.with === w.lead && b.from === w.from) || (w.lead === id && b.map === w.map && b.from < w.to && b.to > w.from));
  const out = blocks.flatMap((b) => (!OUTDOORS.has(b.map) || under(b) ? [b] : shelter === 'home' ? [] : [at(b.from / H, b.to / H, ...shelter)]));
  // 134j: a wet afternoon fills the Lantern: some of those who shelter at home come in when nothing else fills the hours
  const spot = shelter === 'home' && WET_AFTERNOON.who[id], from = WET_AFTERNOON.from * H, to = WET_AFTERNOON.to * H;
  if (!spot || out.some((b) => b.from < to && b.to > from)) return out;
  return [...out, at(WET_AFTERNOON.from, WET_AFTERNOON.to, LANTERN, spot)].sort((a, b) => a.from - b.from);
}
// 134g: the day's walks with a friend outdoors where the one in front carries an umbrella: in light rain they go
// ahead, the friend under it too. [{ lead, who, from, to, map }].
export function sharedWalks(defs, day) {
  const out = [];
  for (const d of defs) for (const b of scheduleFor(d, day)) if (b.with && !b.home && OUTDOORS.has(b.map) && RAINWEAR[b.with]?.umbrella) out.push({ lead: b.with, who: d.id, from: b.from, to: b.to, map: b.map });
  return out;
}

export function scheduleFor(def, day) {
  const wd = (day - 1) % 7;
  if (!DAYS[def.id]) return [];
  const list = dailyLife(def.id, wd, vary(def.id, day, DAYS[def.id](wd))), call = callOf(def.id, wd);
  return call ? visit(list, call) : list;   // 241: last, so nothing moves or stretches it
}

// v150: a week that is not the same twice. Seeded by the date (so a reload shows the same day), only outdoors
// (work hours, the Lantern and visits never move): some mornings they head out up to 40 minutes later, they come
// home up to half an hour earlier or later, they walk their rounds from another corner or the other way round,
// and about two days a week they take a 45-minute detour to a favourite place.
const FAVOURITE = {
  ines: ['beach', [16, 5], 'down'],      // to look at the sea
  odile: ['village', [13, 9], 'left'],   // the fountain, for the ducks
  tavi: ['wilds', [12, 2], 'up'],        // the old mine mouth, still not on any map
  nell: ['forest', [15, 5], 'down'],     // v159: a step from Esme's easel (16,6), so they never share it
  rook: ['forest', [4, 4], 'down'],      // to choose the next plank's wood
  esme: ['wilds', [8, 11], 'down'],
  kit: ['beach', [18, 6], 'down'],
  juno: ['beach', [10, 3], 'down'],      // a minute off the round
  pell: ['beach', [21, 4], 'down'],
  lio: ['forest', [20, 5], 'down'],      // to write a tune where nobody can hear
  bram: ['wilds', [5, 6], 'down'],
  wren: ['forest', [3, 3], 'down'],
  garrow: ['mere', [17, 15], 'up'],      // v161: the dock, watching the water
  ysolde: ['mere', [16, 3], 'down'],     // the reed beds at dawn
  ferran: ['mere', [38, 11], 'left'],    // the east shore
  tamsin: ['village', [27, 11], 'right'],   // v166: the pen gate
  aurel: ['village', [20, 21], 'up'],       // his wall on the lower lane
  bryn: ['town', [11, 7], 'down'],          // by the green's benches
  pip: ['village', [6, 13], 'down'],        // wherever the cat is: the green
  aldous: ['village', [11, 7], 'down'],     // v175: the fountain, counting coins people threw in
  hester: ['village', [4, 23], 'left'],     // the rose bed
  wilmot: ['town', [9, 4], 'up'],           // under the town hall clock
  thorne: ['mountain', [9, 10], 'up'],      // v178: the lake shore
  sabine: ['railway', [21, 5], 'left'],     // the end of the platform
  emmet: ['railway', [21, 8], 'right'],     // the far end of the line
};
const DETOUR = { chance: 2 / 7, length: 45 };
const hash = (str) => [...str].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
function roll(day, id, k) {
  let h = (hash(id) ^ Math.imul(day, 2654435761) ^ Math.imul(k + 1, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const tens = (m) => 10 * Math.round(m / 10);

export function vary(id, day, blocks) {
  const r = (k) => roll(day, id, k), out = blocks.map((b) => ({ ...b })), loose = (b) => b && OUTDOORS.has(b.map) && !b.with;
  const first = out[0], last = out[out.length - 1];
  if (loose(first)) first.from = Math.min(first.to - MIN_BLOCK, first.from + tens(r(1) * 40));   // a slow morning
  if (loose(last)) last.to = Math.max(last.from + MIN_BLOCK, last.to + tens((r(2) - 0.5) * 60));   // home early or late
  out.forEach((b, i) => {   // the round from another corner, or the other way round
    if (!loose(b) || b.stay || b.path.length < 3) return;
    const k = Math.floor(r(10 + i) * b.path.length);
    b.path = [...b.path.slice(k), ...b.path.slice(0, k)];
    if (r(30 + i) < 0.5) b.path = [b.path[0], ...b.path.slice(1).reverse()];
  });
  const fav = FAVOURITE[id], room = DETOUR.length + 60;
  const host = out.filter((b) => loose(b) && b.to - b.from >= room).sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  if (!fav || !host || r(3) >= DETOUR.chance) return out;
  const from = host.from + 30 + tens(r(4) * (host.to - host.from - room));
  return visit(out, { from, to: from + DETOUR.length, map: fav[0], path: [fav[1]], stay: true, face: fav[2], detour: true });
}

// v148: meals and errands, the reasons in a day. Whoever is out and about at noon stops for lunch: home, or a
// table at the Lantern (Hob opens at noon). Esme takes a picnic to her easel; keepers eat at work. Twice a week
// each of the shoppers stops at Fenn's for half an hour in the afternoon (never on Wednesdays, when Wren shuts),
// each at their own time and aisle, so two never meet on one tile. does: what they hold there (data/doings.js).
const LUNCH = {
  ines: 'home', tavi: 'home', kit: 'home', ysolde: 'home', garrow: [LANTERN, TAVERN.garrow], ferran: [LANTERN, TAVERN.ferran],   // v161
  aurel: [LANTERN, TAVERN.aurel], pip: 'home',   // v166
  hester: 'home', wilmot: 'home',   // v175
  sabine: 'home', emmet: 'home',   // v178
  odile: 'packed',   // 241: by the village pond, further from the Lantern than an hour allows
  nell: [LANTERN, [9, 8]], lio: [LANTERN, TAVERN.lio], juno: [LANTERN, TAVERN.juno], rook: [LANTERN, TAVERN.rook],
};
const STORE = venueMap('store'), STORE_SHUT = 2;
const NEAR_LANTERN = new Set(['village', 'town']);   // v154: close enough to walk to the Lantern for lunch
const AISLES = [{ at: [4, 5], face: 'up' }, { at: [8, 8], face: 'left' }, { at: [11, 8], face: 'up' }];   // the shelves, the produce table, the counter's end
export const SHOPPERS = ['ines', 'odile', 'tavi', 'nell', 'rook', 'juno', 'pell', 'lio', 'esme', 'kit', 'bram'];
const SHOP_DAYS = { bram: [1] };   // Bram shops on his rest day; everyone else twice a week, staggered
const MIN_BLOCK = 30;   // a piece of a block cut shorter than this is dropped: not worth the walk

const covering = (blocks, t) => blocks.find((b) => t >= b.from && t < b.to) || null;
const outOrHome = (blocks, t) => { const b = covering(blocks, t); return !b || OUTDOORS.has(b.map); };
// The blocks with [from, to) taken out of them.
const cut = (blocks, from, to) => blocks.flatMap((b) => (b.to <= from || b.from >= to ? [b] : [
  ...(b.from < from ? [{ ...b, to: from }] : []), ...(b.to > to ? [{ ...b, from: to }] : []),
])).filter((b) => b.to - b.from >= MIN_BLOCK);
const visit = (blocks, v) => [...cut(blocks, v.from, v.to), v].sort((a, b) => a.from - b.from);

// The store visit on this weekday, or null.
export function errandOf(id, wd) {
  const i = SHOPPERS.indexOf(id);
  if (i < 0 || wd === STORE_SHUT || !(SHOP_DAYS[id] || [(i * 2) % 7, (i * 2 + 3) % 7]).includes(wd)) return null;
  const from = 15 * H + 30 * (i % 4), a = AISLES[Math.floor(i / 4) % AISLES.length];
  return { from, to: from + 30, map: STORE, path: [a.at], stay: true, face: a.face, does: 'basket' };
}

export function dailyLife(id, wd, blocks) {
  let day = blocks;
  const lunch = LUNCH[id];
  const noon = covering(day, 12.5 * H);
  if (lunch && noon && outOrHome(day, 12.5 * H)) {
    // v154: the Lantern only from the village or the town; from the farm or the Wilds the walk would eat the hour,
    // so they eat a packed lunch where they are.
    const where = covering(day, 11.5 * H) || noon;   // where they are on the way up to noon
    const packed = { ...at(12, 13, where.map, where.path[0]), does: 'meal' };
    day = lunch === 'home' ? cut(day, 12 * H, 13 * H) : visit(day, lunch !== 'packed' && NEAR_LANTERN.has(where.map) ? { ...at(12, 13, ...lunch), does: 'meal' } : packed);
  }
  for (const v of VISITS) if (v.who === id && v.days.includes(wd)) day = visit(day, at(v.from, v.to, homeMap(v.host), visitSpot(v.host)));   // v149
  const e = errandOf(id, wd);
  if (e && outOrHome(day, e.from) && outOrHome(day, e.to - 1)) day = visit(day, e);
  return day;
}

// v52: a spouse lives at the farm: the farmhouse in the morning, about the yard by the house through the day,
// home again in the evening.
export function spouseDay() {
  return [
    at(6, 10, 'house', [11, 7], [13, 7]),
    go(10, 17, 'farm', [3, 5], [7, 5], [7, 6], [3, 6]),
  ];
}
// v146: a spouse stays in on a wet day.
export const spouseRainDay = () => [at(6, 17, 'house', [11, 7], [13, 7])];

// v76: a festival day: everyone walks to their place in the square for the festival's hours, then home.
// v110: map for a gathering somewhere else (the Lantern Float on the beach).
export const festivalDay = (spot, hours, map = 'village') => [{ from: hours.from, to: hours.to, map, path: [spot], stay: true }];
