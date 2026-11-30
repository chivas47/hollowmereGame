// v382 (roadmap 122a), v383 (122b: the Ember Gate camp): the Sunken Cavern by depth (docs/sketches/122-cavern-by-depth.md). The Cavern is the daily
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
export const SAND = 'ȷ', SINKING = 'ȹ', SINKHOLE = 'ȼ';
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
  { id: 'streets', name: 'The Buried Streets', from: 11, to: 20, look: null, shape: 'room' },
  { id: 'veins', name: 'The Umbrite Veins', from: 21, to: 30, look: null, shape: 'room' },
  { id: 'necropolis', name: 'The Drowned Necropolis', from: 31, to: 40, look: null, shape: 'room' },
  { id: 'abyss', name: 'The Abyss', from: 41, to: Infinity, look: null, shape: 'room' },
];
