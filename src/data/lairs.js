// Roadmap 263: what makes each guardian's fight its own. Every boss (data/monsters.js `boss`) has an entry here and a
// module in systems/lairs/ (systems/lairKit.js defineLair says what one can do); tests/lairs.test.mjs fails until a new
// boss has both. This file holds the numbers and the words, never code.
//
// goal:    the HUD's line while you fight it (short; ui/goal.js). tip: its Bestiary card's advice.
// move:    its own attack, which no other guardian has. first / every: seconds to its first and between the next (RAGE
//          times as often once it rages); warn: seconds the ground shows where it will land; dmg: its blow, as a share
//          of the boss's own; the rest are its module's.
// piece:   what stands in its room to help you:
//   name, verb  the HUD's prompt ("Cut the hanging root"); no verb: it is not worked by hand, and look says what it wants
//   at          the tiles they stand on; map: only for a lair that is part of a map always there (not a mine floor)
//   flat        you walk over it (a plate); the others are solid
//   open        seconds the boss stands open when it works; rest: seconds until the piece can be used again
//   shared      one use rests them all
// Lengths (r, half, reach, speed...) are px, as the creatures' are; hall, reach and seal are places on the lair's map.
export const GUARD = 0.2;    // while it is on its guard, a boss takes this much less of every blow (status `lairguard`)
export const OPEN = 1;       // while it stands open, this much more, and it neither moves nor strikes (status `lairopen`)
export const CRASH = 0.04;   // and what its room throws at it takes this share of its full health (never the last of it: the fight ends on
                             // your blow). It is what makes the room always worth the walk, however the boss stands afterwards
export const RAGE = 0.7;
// Sized together so a player who works the room about every USE_EVERY seconds fells a boss in about the time it always took
// (pace() from 1 to 1.2; a fight is about FIGHT seconds), and one who never does needs about 1 / (1 - GUARD) times as long: the room helps, it is never a lock.
export const USE_EVERY = 24, FIGHT = 75;

export const LAIRS = {
  rootgnawer: {
    goal: 'The Rootgnawer: cut a hanging root while it is under the stones',
    tip: 'It digs under and bursts up beneath you: keep moving when the mound comes. Cut a hanging root while it is close, step away, and the stones the root held come down on its shell.',
    move: { first: 5, every: 9, warn: 0.7, dmg: 1.1, r: 22, dig: 2.4, speed: 78 },
    piece: { name: 'hanging root', verb: 'Cut', at: [[10, 5], [15, 5], [10, 11], [15, 11]], open: 4.5, rest: 14, fall: 0.8, r: 30, hurt: 0.8 },
  },
  mossmother: {
    goal: 'The Mossmother: open a sluice while she is in line with it',
    tip: 'She leaps at you and leaves a slick of moss where she lands: watch for her shadow. Turn a sluice wheel while she is in line with it: the current strips the moss off her and drags her to you, and it is hard on her young.',
    move: { first: 4, every: 8, warn: 0.95, dmg: 1.1, r: 26, slick: 5, slickR: 20 },
    piece: { name: 'sluice wheel', verb: 'Turn', at: [[1, 5], [19, 8], [1, 11]], open: 5, rest: 13, gush: 0.5, half: 24, flow: 1.4, pull: 230, stop: 38, reach: [16, 320], wash: 0.5 },
  },
  rimehorn: {
    goal: 'The Rimehorn: bait its rush into an icicle pillar',
    tip: 'It stamps, and ice falls from the roof. Its frozen hide only cracks when its own rush carries it into a pillar still hung with icicles; a bare one just dazes it.',
    move: { first: 6, every: 10, warn: 0.95, dmg: 1, r: 15, falls: 6, near: 4, stamp: 0.5 },
    piece: { name: 'icicle pillar', look: 'The pillar is heavy with icicles. One good knock, from something with horns, would bring them all down.', at: [[6, 7], [16, 7], [6, 10], [16, 10]], open: 5.5, rest: 18, reach: 26 },
  },
  boneabbot: {
    goal: 'The Bone Abbot: light a vigil candle and draw it into the light',
    tip: 'Its staff splits the floor toward you, and the dead you fell get up again. Light a vigil candle and draw it in: the light breaks its ward, and whoever falls in the light stays down.',
    move: { first: 4, every: 7, warn: 0.75, dmg: 1, half: 7, length: 150, spread: 0.45, cast: 0.8, again: 6 },
    piece: { name: 'vigil candle', verb: 'Light', at: [[9, 6], [14, 6], [9, 11], [14, 11]], open: 4.5, rest: 12, burns: 9, r: 38, scorch: 0.12 },
  },
  emberwyrm: {
    goal: 'The Ember Wyrm: tip a cistern under it as it draws breath',
    tip: 'It breathes a line of fire that goes on burning. Tip a cistern when it is near: the steam puts the fires out and brings it down, for longest while it is drawing breath.',
    move: { first: 4, every: 8, warn: 1, dmg: 1.1, half: 10, length: 130, burn: 3, burnDmg: 0.5 },
    piece: { name: 'cistern', verb: 'Tip', at: [[4, 8], [19, 8], [12, 4], [9, 12]], open: 3.5, rest: 15, r: 62, caught: 6 },
  },
  prismgolem: {
    goal: 'The Prism Golem: stand so its beam strikes a clear crystal',
    tip: 'It gathers light and looses it in a beam at where you stand. Put a clear crystal between you, and the beam bends back into it: its sheen fails, and your blows stop coming back at you.',
    move: { first: 4, every: 8, warn: 1.5, lock: 0.45, dmg: 1.2, half: 5, length: 280 },
    piece: { name: 'clear crystal', look: 'Light bends clean round inside the crystal and comes out the way it went in.', at: [[6, 6], [18, 6], [6, 10], [18, 10]], open: 5, rest: 14 },
  },
  tombking: {
    goal: 'The Tomb King: lead it over a spear plate',
    tip: 'Its judgement runs along your row and your column at once: step off both. The plates still work the spears of its own tomb: step on one, walk on, and let the King follow you over it.',
    move: { first: 5, every: 8, warn: 1.05, dmg: 1.1, half: 8, cast: 0.9 },
    piece: { name: 'spear plate', flat: true, at: [[5, 6], [11, 6], [17, 6], [5, 10], [11, 10], [17, 10]], open: 4.5, rest: 13, spring: 0.85, r: 30, hurt: 0.8 },
  },
  drownedregent: {
    goal: 'The Drowned Regent: ring a bell to break the tide',
    tip: 'It calls a wall of water across the hall, with one gap in it: be in the gap. A drowned bell rung while the tide is up breaks the tide and the Regent with it, wherever it stands; at other times only from close by.',
    move: { first: 5, every: 11, warn: 1.5, dmg: 1.1, gap: 44, speed: 88, deep: 14, hall: [32, 48, 352, 224] },
    piece: { name: 'drowned bell', verb: 'Ring', at: [[8, 5], [15, 5], [8, 11], [15, 11]], open: 3.5, rest: 16, shared: true, r: 48, broken: 6 },
  },
  thornback: {
    goal: 'The Thornback: knock a wasp nest down as it comes close',
    tip: 'Its rushes sow briar that tears at you, and it shakes thorns off in a ring, which a sword\'s block turns back. Knock down a wasp nest when it is close and get away: the wasps go for whoever is near.',
    move: { first: 5, every: 11, warn: 0.8, dmg: 0.5, thorns: 9, speed: 80, life: 1.2, sow: 0.24, briar: 4, briarR: 7, briarDmg: 0.2 },
    piece: { name: 'wasp nest', verb: 'Knock down', map: 'briarwild', at: [[35, 23], [31, 28], [35, 32], [39, 25]], open: 4.5, rest: 15, swarm: 4, grace: 0.8, r: 36, sting: 0.2 },
  },
  gravewarden: {
    goal: 'The Gravewarden: haul a chain while it stands on the seal',
    tip: 'Graves open under your feet, three in a row: keep walking. Lead it across the seal in the middle of the apse and haul on a winch, and the old chains take hold of it.',
    move: { first: 4, every: 8, warn: 0.8, dmg: 1, r: 15, graves: 3, apart: 0.45, cast: 0.6 },
    piece: { name: 'chain winch', verb: 'Haul on', map: 'crypt', at: [[37, 7], [46, 7], [38, 13], [45, 13]], open: 5, rest: 13, shared: true, seal: { x: 42 * 16, y: 9 * 16 + 8, r: 40 } },
  },
};

export const LAIR_KINDS = Object.keys(LAIRS);
// The share of your usual damage that lands on a boss over a fight in which its room is worked every `each` seconds (never: Infinity):
// what the simulators (tools/delver.mjs) go by.
export function pace(kind, each = USE_EVERY) {
  const L = LAIRS[kind];
  if (!L) return 1;
  const open = Number.isFinite(each) ? L.piece.open / Math.max(each, L.piece.open) : 0;
  return open * (1 + OPEN) + (1 - open) * (1 - GUARD) + (open && CRASH * FIGHT / each);
}
