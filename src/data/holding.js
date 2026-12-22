// Shared hand anchors and grip poses for anything drawn in a character's hand.
// Add a pose here to support a different grip or carrying style without changing actor renderers.
export const HAND_ANCHORS = {
  right: [4, -6],
  down: [4, -5],
  left: [-4, -6],
  up: [-4, -7],
};

export const HOLDING_POSES = {
  oneHanded: {
    hands: [{
      anchor: HAND_ANCHORS,
      objectOffset: [0, 0],
      pixels: [[-1, 0, 'skin'], [0, 0, 'skin'], [0, 1, 'shadow']],
    }],
  },
};

// 189: how the arm carries a weapon through a swing (render/animation.js swingHand), in px from the feet; left is the
// right's mirror. pivot, reach: the hand circles this point at this distance (a sweep, the club's slam side on).
// raised, struck: where a chop starts, over the shoulder, and ends, out in front. guard: from the anchor, a block.
export const SWING_ARMS = {
  right: { pivot: [1, -8], reach: 6, raised: [-2, -13], struck: [6, -6], guard: [1, -2] },
  down:  { pivot: [0, -8], reach: 7, raised: [6, -14], struck: [4, -4], guard: [0, -1] },
  up:    { pivot: [0, -9], reach: 7, raised: [-6, -9], struck: [-4, -13], guard: [0, -1] },
};
// 189: weapons swung with both hands: where the second is, px along the weapon from the first (behind it, towards the
// pommel). By weapon, else by kind (the two-handed ones of data/gear.js). Tools: the first holds the haft's end, the
// second is further up it.
export const SECOND_HAND = { greatsword: -4, club: -4, staff: -7, hoe: 5, pick: 5, axe: 5 };
