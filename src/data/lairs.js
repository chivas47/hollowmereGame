// Roadmap 263: what makes each guardian's fight its own. Every boss (data/monsters.js `boss`) has an entry here and a
// module in systems/lairs/ (systems/lairKit.js defineLair says what one can do); tests/lairs.test.mjs fails until a new
// boss has both. This file holds the numbers and the words, never code.
//
// goal:    the HUD's line while you fight it (short; ui/goal.js). The panel puts its name above, so call it by a name
//          wherever "it" could be the piece (295). tip: its Bestiary card's advice.
// move:    its own attack, which no other guardian has. first / every: seconds to its first and between the next (RAGE
//          times as often once it rages); warn: seconds the ground shows where it will land; dmg: its blow, as a share
//          of the boss's own; the rest are its module's.
// piece:   what stands in its room to help you:
//   name, verb  the HUD's prompt ("Cut the hanging root"); no verb: it is not worked by hand, and look says what it wants
//   at          the tiles they stand on; map: only for a lair that is part of a map always there (not a mine floor)
//   flat        you walk over it (a plate); the others are solid
//   open        seconds the boss stands open when it works; rest: seconds until the piece can be used again
//   loose       355: they do not stand in set places: at is only where the first ones are, and the module lets more down
//               as the fight goes (systems/lairKit.js letDown). A used one is gone for good after rest. most: how many
//               stand at once (the one furthest from any farmer goes to make room); near: tiles from where it was
//               asked for, at least and at most; apart: tiles between any two; off: tiles kept from a farmer; keep:
//               tiles left clear all round (where the ladder opens)
//   walk        seconds of an opening gone on getting back to it, where you must stand away from it to work the room
//   reel        seconds it stands harmless as an opening ends, so you can get clear; binds: the creatures it called
//               are held with it while it stands open
// 264, how the fight grows and how it feels:
// title, last: the words under its name as it comes in, and as it falls (ui/bossCard.js).
// stages:  what changes as its health passes each of its marks (data/monsters.js boss.marks): move, numbers laid over
//          move (the attack itself grows: twice, wider, from both sides); hint, said by the HUD once you know its room.
//          The first stage teaches the attack, the second adds to it, the third is the climax.
// mood:    the room while it lives (systems/lairMood.js): rgb, the light it sheds and the air's colour; enter, how it
//          comes in (dig, drop, gather); end, how it goes (sink, burst, fade); stuff, what flies off it; air, what
//          floats about the room and which way (rise, fall, blow, drift).
// Its voice is the sound "<kind>Roar" (data/audio.js) and its music the track with `boss: '<kind>'` (data/musicTracks.js).
// Lengths (r, half, reach, speed...) are px, as the creatures' are; reach and seal are places on the lair's map.
export const GUARD = 0.2;    // while it is on its guard, a boss takes this much less of every blow (status `lairguard`)
export const OPEN = 1;       // while it stands open, this much more, and it neither moves nor strikes (status `lairopen`)
export const CRASH = 0.04;   // and what its room throws at it takes this share of its full health (never the last of it: the fight ends on
                             // your blow). It is what makes the room always worth the walk, however the boss stands afterwards
export const RAGE = 0.7;
// 320: how long a fight may go quiet. A guardian back on its guard attacks within BACK seconds; and never, at any stage, do
// more than CALM pass with nothing of its own to step out of (tests/lairs.test.mjs measures every one, a new one too).
// A guardian that only walks has nothing but its attack: every is about 5.5 for those, longer for one that also
// rushes, or whose attack stays on the floor a while (fire, a tide).
export const BACK = 2.5, CALM = 7;
// Sized together so a player who works the room about every USE_EVERY seconds fells a boss in about the time it always took
// (pace() from 1 to 1.2; a fight is about FIGHT seconds), and one who never does needs about 1 / (1 - GUARD) times as long: the room helps, it is never a lock.
export const USE_EVERY = 24, FIGHT = 75;

export const LAIRS = {
  rootgnawer: {
    title: 'What eats the roots of the world', last: 'The roots can grow again.',
    goal: 'cut a hanging root while the beast is beside it',
    tip: 'It digs under and bursts up beneath you: keep moving when the mound comes. Each time it comes up to stay it shakes a root down close by. Cut one while it is beside it, step away, and the stones the root held come down on its shell.',
    move: { first: 5, every: 9, warn: 0.7, dmg: 1.1, r: 22, dig: 2.4, speed: 78 },
    piece: { name: 'hanging root', verb: 'Cut', at: [[9, 6], [19, 12]], open: 5.5, reel: 1, rest: 4, fall: 0.8, r: 30, hurt: 0.8,
      loose: { most: 3, near: [2.5, 4], apart: 4.5, off: 2.5, keep: [[14, 14]] } },
    stages: [{ move: { digs: 2 }, hint: 'it bursts up twice now, one after the other' }, { move: { digs: 3, loose: 3 }, hint: 'three bursts, and the roof falls where it rises' }],
    mood: { rgb: '196,110,40', enter: 'dig', end: 'sink', stuff: ['#6a4a30', '#8a6644', '#4a3220'], air: { colors: ['#8a6644', '#c89a5a', '#6a4a30'], way: 'fall' } },
  },
  mossmother: {
    title: 'Mother of the still water', last: 'The water runs clear.',
    goal: 'open a sluice while she is in line with it',
    tip: 'She leaps at you and leaves a slick of moss where she lands: watch for her shadow. Turn a sluice wheel while she is in line with it: the current strips the moss off her and drags her to you, and it is hard on her young.',
    move: { first: 4, every: 5.5, warn: 0.95, dmg: 1.1, r: 26, slick: 5, slickR: 20 },
    piece: { name: 'sluice wheel', verb: 'Turn', at: [[1, 5], [19, 8], [1, 11]], open: 6, reel: 2, rest: 13, gush: 0.5, half: 36, flow: 1.4, pull: 230, stop: 38, reach: [16, 320], wash: 0.5 },
    stages: [{ move: { leaps: 2 }, hint: 'she leaps twice, so keep moving' }, { move: { leaps: 3, slickR: 24 }, hint: 'three leaps, and the slicks spread' }],
    mood: { rgb: '96,190,70', enter: 'drop', end: 'burst', stuff: ['#7aaa4a', '#4a7030', '#b0d870'], air: { colors: ['#a8e070', '#6aa84a', '#d8f0a0'], way: 'rise' } },
  },
  rimehorn: {
    title: 'The winter that never left', last: 'Somewhere far above, ice begins to drip.',
    goal: 'bait its rush into an icicle pillar',
    tip: 'It stamps, and ice falls from the roof. Its frozen hide only cracks when its own rush carries it into a pillar still hung with icicles; a bare one just dazes it.',
    move: { first: 6, every: 10, warn: 0.95, dmg: 1, r: 15, falls: 6, near: 4, stamp: 0.5 },
    piece: { name: 'icicle pillar', look: 'The pillar is heavy with icicles. One good knock, from something with a horn, would bring them all down.', at: [[6, 13], [11, 7], [17, 13], [22, 7]], open: 5, rest: 18, reach: 26 },
    stages: [{ move: { falls: 8 }, hint: 'more of the roof comes down' }, { move: { falls: 6, stamps: 2 }, hint: 'it stamps twice: the second fall finds you' }],
    mood: { rgb: '120,180,255', enter: 'drop', end: 'sink', stuff: ['#e8f4ff', '#b8d8f0', '#88b0d8'], air: { colors: ['#ffffff', '#d0e8ff', '#a8ccf0'], way: 'blow' } },
  },
  boneabbot: {
    title: 'Keeper of the last vigil', last: 'The vigil is over.',
    goal: 'light a vigil candle, then draw the Abbot into its light',
    tip: 'Its staff splits the floor toward you, and the dead you fell get up again. Light the vigil candles down the nave and draw it from one to the next: each breaks its ward once, and whoever falls in the light stays down. It snuffs them all as it grows angrier.',
    move: { first: 4, every: 5.5, warn: 0.75, dmg: 1, half: 7, length: 150, spread: 0.45, cast: 0.8, again: 6 },
    piece: { name: 'vigil candle', verb: 'Light', at: [[4, 9], [8, 9], [12, 9], [16, 9], [20, 9]], open: 5.5, rest: 27, burns: 20, r: 36, scorch: 0.12 },   // 356: lit, one burns until the Abbot walks into it, then burns seconds more; rest is counted from then
    stages: [{ move: { lines: 5 }, hint: 'the candles are out, and five lines of bone come at you' }, { move: { lines: 5, fans: 2 }, hint: 'candles out again; a second fan comes where you were safe' }],
    mood: { rgb: '150,130,220', enter: 'dig', end: 'fade', stuff: ['#e8dcc0', '#b8ac90', '#fff8e4'], air: { colors: ['#c8b8f0', '#e8dcc0', '#8a7ac0'], way: 'rise' } },
  },
  emberwyrm: {
    title: 'The fire under the mountain', last: 'The mountain cools a little.',
    goal: 'tip a cistern beside the Wyrm as it draws breath',
    tip: 'It breathes a line of fire that goes on burning. Tip a cistern when it is near: the steam puts the fires out and brings it down, for longest while it is drawing breath.',
    move: { first: 4, every: 8, warn: 1, dmg: 1.1, half: 10, length: 130, burn: 3, burnDmg: 0.5 },
    piece: { name: 'cistern', verb: 'Tip', at: [[4, 8], [19, 8], [12, 4], [9, 12]], open: 3.5, rest: 15, r: 62, caught: 6 },
    stages: [{ move: { breaths: 2 }, hint: 'its breath forks: stand between the flames' }, { move: { breaths: 3, burn: 4 }, hint: 'three lines of fire, and they burn longer' }],
    mood: { rgb: '255,96,30', enter: 'drop', end: 'burst', stuff: ['#ffd98a', '#ff8c28', '#e8481e'], air: { colors: ['#ffd98a', '#ff8c28', '#ff5a1e'], way: 'rise' } },
  },
  prismgolem: {
    title: 'Light given weight', last: 'The light goes back into the stone.',
    goal: 'stand so its beam strikes a clear crystal',
    tip: 'It gathers light and looses it in a beam at where you stand. Put a clear crystal between you, and the beam bends back into it: its sheen fails, and your blows stop coming back at you.',
    move: { first: 4, every: 5.5, warn: 1.5, lock: 0.45, dmg: 1.2, half: 5, length: 280 },
    piece: { name: 'clear crystal', look: 'Light bends clean round inside the crystal and comes out the way it went in.', at: [[5, 9], [8, 6], [12, 5], [16, 6], [19, 9]], open: 7.5, walk: 2, reel: 1.5, rest: 12 },
    stages: [{ move: { beams: 2 }, hint: 'a second beam follows the first' }, { move: { beams: 3 }, hint: 'three beams, each quicker than the last' }],
    mood: { rgb: '190,130,255', enter: 'gather', end: 'burst', stuff: ['#ffffff', '#d8c8ff', '#ffd0f0'], air: { colors: ['#ffffff', '#ffd0f0', '#c8d8ff'], way: 'drift' } },
  },
  tombking: {
    title: 'Lord of the Buried Streets', last: 'Its court lies down to sleep.',
    goal: 'lead it over a spear plate',
    tip: 'Its judgement runs along your row and your column at once: step off both. The plates still work the spears of its own tomb: step on one, walk on, and let the King follow you over it.',
    move: { first: 4, every: 5.5, warn: 1.05, dmg: 1.1, half: 8, cast: 0.9 },
    piece: { name: 'spear plate', flat: true, at: [[5, 6], [11, 6], [17, 6], [5, 10], [11, 10], [17, 10]], open: 5, reel: 1.5, rest: 13, spring: 0.85, r: 38, hurt: 0.8 },
    stages: [{ move: { edicts: 2 }, hint: 'its judgement falls twice' }, { move: { edicts: 3 }, hint: 'three judgements in a row: never stand still' }],
    mood: { rgb: '255,196,80', enter: 'dig', end: 'sink', stuff: ['#e8c870', '#d9c39a', '#b8955e'], air: { colors: ['#f0d890', '#d9c39a', '#c8a050'], way: 'blow' } },
  },
  drownedregent: {
    title: 'Crowned by the rising water', last: 'The tide goes out.',
    goal: 'go through the gap and ring the bell behind the tide',
    tip: 'It calls a wall of water across the hall, with one gap in it: be in the gap. The tide rises at the great bell\'s end of the hall. Go through the gap and ring the bell while the water is still rolling: it breaks the tide and the Regent with it, wherever it stands. At other times it only works with the Regent close by.',
    move: { first: 4, every: 9, warn: 1.5, dmg: 1.1, gap: 44, speed: 88, deep: 14 },
    piece: { name: 'great bell', verb: 'Ring', at: [[20, 10]], open: 3.5, rest: 16, r: 48, broken: 6 },
    stages: [{ move: { speed: 104 }, hint: 'the tide comes faster' }, { move: { speed: 104, walls: 2 }, hint: 'a second wall follows, toward the bell' }],
    mood: { rgb: '40,170,180', enter: 'gather', end: 'fade', stuff: ['#c8fff0', '#5ab0b8', '#2a6a78'], air: { colors: ['#c8fff0', '#7ad0d8', '#4a98a8'], way: 'rise' } },
  },
  thornback: {
    title: 'The heart of the Briarwild', last: 'Something green stirs in the briar.',
    goal: 'knock down a wasp nest when the boar is close to it',
    tip: 'Its rushes sow briar that tears at you, and it shakes thorns off in a ring, which a sword\'s block turns back. Knock down a wasp nest when it is close and get away: the wasps go for whoever is near.',
    move: { first: 5, every: 11, warn: 0.8, dmg: 0.5, thorns: 9, speed: 80, life: 1.2, sow: 0.24, briar: 4, briarR: 7, briarDmg: 0.2 },
    piece: { name: 'wasp nest', verb: 'Knock down', map: 'briarwild', at: [[35, 21], [28, 31], [35, 34], [41, 24]], open: 5.5, reel: 1, rest: 15, swarm: 4, grace: 0.8, r: 36, sting: 0.2 },
    stages: [{ move: { rings: 2 }, hint: 'two rings of thorns: the gaps move' }, { move: { rings: 3, sow: 0.18 }, hint: 'three rings, and the briar grows thick' }],
    mood: { rgb: '200,60,70', enter: 'dig', end: 'sink', stuff: ['#5a3a2e', '#8a9a4a', '#a85a5a'], air: { colors: ['#8a9a4a', '#c87070', '#5e6e32'], way: 'blow' } },
  },
  gravewarden: {
    title: 'It lets nothing leave', last: 'The way out is open.',
    goal: 'haul one winch, then the other before the chain slips',
    tip: 'Graves open under your feet, three in a row: keep walking. Haul on a winch and one old chain takes hold of it. Cross the apse and haul on the other before the first slips: together they drag it onto the seal and bind it.',
    move: { first: 4, every: 5.5, warn: 0.8, dmg: 1, r: 15, graves: 3, apart: 0.45, cast: 0.6 },
    piece: { name: 'chain winch', verb: 'Haul on', map: 'crypt', at: [[37, 8], [46, 8]], open: 6, reel: 2, binds: true, rest: 13, grip: 8, slip: 2, first: 0.5, pull: 120, seal: { x: 42 * 16, y: 9 * 16 + 8, r: 52 } },
    stages: [{ move: { graves: 4 }, hint: 'four graves in a row' }, { move: { graves: 3, flank: 38 }, hint: 'graves open on both sides of you too' }],
    mood: { rgb: '110,210,150', enter: 'dig', end: 'fade', stuff: ['#4a4030', '#8a8078', '#96dcaa'], air: { colors: ['#96dcaa', '#c8f0d0', '#5a9a72'], way: 'rise' } },
  },
};

// The room: how deep its mood runs at each stage, seconds to deepen and to clear, the wash over the floor at its deepest,
// the light round the guardian (px) and how many motes the air holds. FALL: seconds its fall takes.
export const FALL = 2.6, ROOM = { depth: [0.45, 0.7, 1], in: 2, out: 4, wash: 0.2, light: 52, air: 40 };
export const ENTER = 1.6, TURN = 1;   // seconds it takes to come in, and to gather itself as a stage begins (it does not strike)
// The fight's data at a stage (1 to 3): each stage's numbers laid over the ones before.
export const atStage = (kind, stage) => grown(LAIRS[kind], stage);
export const grown = (L, stage) => {   // L: anything with a move and stages (321: the Sunless King's, data/sunstair.js)
  const on = L.stages.slice(0, stage - 1);
  return { ...L, move: Object.assign({}, L.move, ...on.map((s) => s.move)), hint: on.at(-1)?.hint || null };
};

export const LAIR_KINDS = Object.keys(LAIRS);
// The share of your usual damage that lands on a boss over a fight in which its room is worked every `each` seconds (never: Infinity):
// what the simulators (tools/delver.mjs) go by.
export function pace(kind, each = USE_EVERY) {
  const L = LAIRS[kind];
  if (!L) return 1;
  const { open: secs, walk = 0 } = L.piece, open = Number.isFinite(each) ? (secs - walk) / Math.max(each, secs) : 0;
  return open * (1 + OPEN) + (1 - open) * (1 - GUARD) + (open && CRASH * FIGHT / each);
}
