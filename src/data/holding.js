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
