// 318: every tame animal, however it is met: yours in the coop and barn, Tamsin's in her pen, your horse, your pet and
// the village cat. They share one kind of sheet, one set of poses and one way of passing the time, so a new animal is a
// row on its sheet and an entry here. Drawn by render/beasts.js, brought to life by systems/beastLife.js.

// A sheet: a row a kind (animals.png) or a band a layer (pets.png), 32 x 32 frames facing right (the game mirrors
// them), the feet on the bottom row, a pose a column. origin: the frame's top left from the animal's feet.
export const FRAMES = { stand: 0, walk: [1, 2, 3, 4], feed: [5, 6], look: 7, call: 8, rest: 9 };
export const ANIMALS = {
  sheet: 'animals', size: 32, columns: 10, origin: [-16, -32],
  rows: ['chicken', 'duck', 'rabbit', 'mossback', 'cow', 'goat', 'sheep', 'pig', 'strider', 'horse'],
};
// Greys, tinted like the people: body and acc to the pet's look, the dog's ear to its ear colour; ink as it is.
// hat: per frame, the middle of its hat's brim, from the frame's top left; the same numbers stand by each pose in
// tools/sprites/beasts/<kind>.txt, and tests/animal-pictures.test.mjs holds the two together.
export const PETS = {
  sheet: 'pets', size: 32, columns: 10, origin: [-16, -32],
  layers: ['cat.body', 'cat.acc', 'cat.ink', 'dog.body', 'dog.acc', 'dog.ear', 'dog.ink', 'turtle.body', 'turtle.acc', 'turtle.ink'],
  hat: {
    cat: [[21, 21], [21, 21], [21, 20], [21, 21], [21, 20], [23, 26], [23, 24], [21, 19], [21, 19], [22, 26]],
    dog: [[21, 20], [21, 20], [21, 19], [21, 20], [21, 19], [24, 26], [24, 24], [21, 18], [21, 19], [24, 25]],
    turtle: [[24, 24], [25, 24], [24, 24], [25, 24], [24, 24], [26, 27], [26, 26], [24, 22], [24, 22], [24, 27]],
  },
};

// What each kind does while it stands about, by weight (feed: grazes, pecks or sniffs; rest: lies down, or dozes).
const GRAZER = { feed: 6, stand: 2, look: 1, call: 0.6, rest: 2 }, FOWL = { feed: 6, stand: 2, look: 1.5, call: 0.7, rest: 1.5 };
// h: px tall, for its shadow and the heart over it; w: px across where it stands; stride: px of ground a walk's beat covers.
export const BEASTS = {
  chicken: { w: 9, h: 13, stride: 3, does: FOWL }, duck: { w: 9, h: 12, stride: 2.5, does: FOWL },
  rabbit: { w: 13, h: 14, stride: 4, does: FOWL }, mossback: { w: 16, h: 10, stride: 2, does: { ...FOWL, rest: 4 } },
  cow: { w: 17, h: 16, stride: 2.5, does: GRAZER }, goat: { w: 16, h: 21, stride: 2.5, does: { ...GRAZER, look: 2 } },
  sheep: { w: 15, h: 18, stride: 2.5, does: GRAZER }, pig: { w: 16, h: 15, stride: 2.5, does: GRAZER },
  strider: { w: 10, h: 24, stride: 3.5, does: { ...GRAZER, look: 3 } },
  horse: { w: 16, h: 24, stride: 8, does: { ...GRAZER, rest: 1 } },
  cat: { w: 11, h: 12, stride: 2.5, does: { feed: 1, stand: 1, look: 4, call: 0.5, rest: 5 } },
  dog: { w: 12, h: 13, stride: 2.5, does: { feed: 3, stand: 1, look: 4, call: 1, rest: 3 } },
  turtle: { w: 14, h: 10, stride: 2, does: { feed: 4, stand: 1, look: 2, call: 0.3, rest: 3 } },
};
// Where drawHeart puts a heart (17 px over the point it is given) so it floats just over the animal's head.
export const heartOver = (kind, y) => y - BEASTS[kind].h + 14;
// How long each lasts, in seconds (from, to), how fast it chews, and how long before it must move on it will not lie
// down; late: from this minute of the day they mostly rest.
export const LIFE = { stand: [0.8, 2], feed: [2, 5], look: [1, 2.5], call: [0.6, 0.9], rest: [5, 12], chew: 1.6, settle: 3, late: { from: 19 * 60, rest: 5 } };
