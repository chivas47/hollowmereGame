// 242: how creatures carry themselves on foot. A kind names its gait in data/monsters.js (gait: 'lurch'); one without
// a gait walks at an even speed. The rules are in systems/gait.js, the drawing in render/sprites.js. Nothing here
// knows about pixels painted in a sprite, so the art can be redrawn, or given more frames, without touching this file.
//
// beats: what one round of the gait does, in order. Each beat is
//   t      its share of the round's time
//   go     its share of the round's distance (0: it stands). Shares are worked out against their sums, so however the
//          beats are written the creature covers its `speed` a second on average: a gait never makes a kind faster.
//   lean   px the top of the body ends the beat ahead of its feet (negative: hanging back), eased from the beat before
//   shake  px the top of the body rattles from side to side during the beat
// strides: walk cycles of the art in a round (default 1). A round's length in seconds is never written down: it is the
//   distance (strides x the art's stride, data/sprites.js) over the kind's speed, so feet keep up at any speed.
// veer: how far it wanders off its heading, in radians, one side and then the other (default 0).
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
};
// Px of ground one walk cycle of a shape's art covers (two steps), unless its sheet entry has its own `stride`.
export const STRIDE = 12;
// 242: how fast a blow's push dies away, a second. PUSH_REACH: a push of k px/s carries a creature k / PUSH_REACH px in all.
// The two together are what 0.85 a frame came to at 60 frames a second, now the same at any frame rate.
export const PUSH_FADE = -Math.log(0.85) * 60, PUSH_REACH = 9;
