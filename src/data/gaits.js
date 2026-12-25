// 242: how creatures carry themselves, on foot or (243) in the air. A kind names its gait in data/monsters.js (gait:
// 'lurch'); one without a gait walks at an even speed, or flutters if it flies. The rules are in systems/gait.js, the drawing in render/sprites.js. Nothing here
// knows about pixels painted in a sprite, so the art can be redrawn, or given more frames, without touching this file.
//
// beats: what one round of the gait does, in order. Each beat is
//   t      its share of the round's time
//   go     its share of the round's distance (0: it stands). Shares are worked out against their sums, so however the
//          beats are written the creature gains its `speed` a second on its goal, on average, round every bend it takes:
//          a gait never makes a kind reach you sooner.
//   lean   px the top of the body ends the beat ahead of its feet (negative: hanging back), eased from the beat before
//   shake  px the top of the body rattles from side to side during the beat
//   aim    243: radians off its heading for the whole beat (1 and -1 in turn: a crab running sideways)
//   rise   243: px it ends the beat above its usual height, eased as lean is; its shadow stays on the ground
//   stomp  243: a foot comes down hard at the end of the beat (monsters.js raises the dust)
// strides: walk cycles of the art in a round (default 1). A round's length in seconds is never written down: it is the
//   distance (strides x the art's stride, data/sprites.js) over the kind's speed, so feet keep up at any speed.
// veer: how far it wanders off its heading, in radians, one side and then the other (default 0).
// air: true (243): it floats: its wings and tatters play by the clock, and it goes on bobbing where it hangs.
// idle: wandering, the chance that it stops when it gets where it was going, and for how long [least, most], in s.
export const GAITS = {
  // the zombie: throws itself onto its good leg, hangs there, then drags the other one after it
  lurch: { veer: 0.35, idle: { chance: 0.6, time: [0.8, 2.2] }, beats: [
    { t: 0.2, go: 0.45, lean: 3 }, { t: 0.2, go: 0, lean: 2 }, { t: 0.45, go: 0.5, lean: -1 }, { t: 0.15, go: 0.05, lean: 0 }] },
  // the skeleton: four quick jerky steps, each stopping dead, then it freezes and its bones rattle
  rattle: { strides: 2, idle: { chance: 0.5, time: [0.4, 1.2] }, beats: [
    { t: 0.1, go: 0.2, lean: 1 }, { t: 0.08, go: 0, lean: 0 }, { t: 0.1, go: 0.25, lean: 1 }, { t: 0.08, go: 0, lean: 0 },
    { t: 0.1, go: 0.25, lean: 1 }, { t: 0.08, go: 0, lean: 0 }, { t: 0.1, go: 0.25, lean: 1 }, { t: 0.3, go: 0.05, lean: 0, shake: 1 }] },
  // the wrapped dead and the undead guardians: a slow, heavy roll, forward and back
  sway: { strides: 2, idle: { chance: 0.4, time: [0.6, 1.6] }, beats: [
    { t: 0.5, go: 0.65, lean: 2 }, { t: 0.5, go: 0.35, lean: -2 }] },
  // the golem: stands, heaves a foot up, hangs over it, and brings it down (the art's odd frames have the foot up)
  stomp: { idle: { chance: 0.5, time: [1, 2.5] }, beats: [
    { t: 0.14, go: 0, lean: 0 }, { t: 0.12, go: 0.26, lean: -1 }, { t: 0.12, go: 0.04, lean: -1 }, { t: 0.12, go: 0.22, lean: 1, stomp: true },
    { t: 0.14, go: 0, lean: 0 }, { t: 0.12, go: 0.24, lean: -1 }, { t: 0.12, go: 0.04, lean: -1 }, { t: 0.12, go: 0.2, lean: 1, stomp: true }] },
  // the crab: a scuttle to one side, a stop, a scuttle to the other, nearer each time
  sidle: { strides: 4, idle: { chance: 0.6, time: [0.5, 1.8] }, beats: [
    { t: 0.36, go: 0.5, aim: 1.05 }, { t: 0.14, go: 0 }, { t: 0.36, go: 0.5, aim: -1.05 }, { t: 0.14, go: 0 }] },
  // ghosts: long slow curves, swelling forward and up, then sinking back
  drift: { air: true, strides: 4, veer: 0.95, idle: { chance: 0.3, time: [0.8, 2] }, beats: [
    { t: 0.5, go: 0.62, lean: 1, rise: 3 }, { t: 0.5, go: 0.38, lean: -1, rise: 0 }] },
  // the Prism Golem (285): hangs over the ground and comes straight on, rising and settling
  hover: { air: true, strides: 2, idle: { chance: 0.5, time: [1, 2.5] }, beats: [
    { t: 0.5, go: 0.5, rise: 2 }, { t: 0.5, go: 0.5, rise: 0 }] },
  // serpents: an even S from side to side
  slither: { air: true, strides: 3, veer: 1, beats: [{ t: 1, go: 1 }] },
  // the rex: beats its way up and hangs there, then swoops
  swoop: { air: true, strides: 6, veer: 0.3, beats: [
    { t: 0.4, go: 0.12, lean: -1, rise: 8 }, { t: 0.2, go: 0.03, lean: -1, rise: 8 }, { t: 0.28, go: 0.7, lean: 2, rise: -1 }, { t: 0.12, go: 0.15, lean: 0, rise: 0 }] },
};
// Px of ground one walk cycle of a shape's art covers (two steps), unless its sheet entry has its own `stride`.
export const STRIDE = 12;
// 243: how much longer or shorter than that each creature's own steps are, at most: a crowd does not march in step.
export const OWN = 0.1;
// 242: how fast a blow's push dies away, a second. PUSH_REACH: a push of k px/s carries a creature k / PUSH_REACH px in all.
// The two together are what 0.85 a frame came to at 60 frames a second, now the same at any frame rate.
export const PUSH_FADE = -Math.log(0.85) * 60, PUSH_REACH = 9;
