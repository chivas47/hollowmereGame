// Family (v53). Stardew by role: a married couple with the nursery (our second farmhouse upgrade) and 10+ hearts may
// be asked at bedtime about a child; a yes brings a baby 14 days later. Up to two children: a baby in the crib, a
// crawler from 13 days, a toddler from 27 days. Divorce at the town hall (Stardew: 50,000g at the mayor's), and the
// roommate: the Lamplighter (Stardew's Krobus) moves in for a shadow lantern (Stardew: void ghost pendant, 200,000g).
export const CHILD = { hearts: 10, houseTier: 2, askChance: 0.05, days: 14, max: 2, crawl: 13, toddler: 27, hug: 10, bedtime: 20 * 60 };
// How old is how big: in the crib, on the floor, on their feet (age in days).
export const stageAt = (age) => (age < CHILD.crawl ? 'baby' : age < CHILD.toddler ? 'crawler' : 'toddler');
// 463: what a child does when you come over: the day's hug, by age, or tucked in when it is already asleep; then, after
// the hug, whatever they are busy with (by the day, so it is not always the same). {name}: theirs.
export const CHILD_LINES = {
  hug: { baby: '{name} grabs your finger and gurgles.', crawler: '{name} crawls into your lap and giggles.', toddler: '{name} hugs your knees. "Again!"' },
  tuck: { baby: 'You rock the crib a little. {name} sighs without waking.', crawler: 'You pull the quilt up. {name} holds on to your sleeve in their sleep.', toddler: 'You tuck {name} in. "Story," says a very sleepy voice. It is a short one.' },
  asleep: ['{name} is fast asleep.', '{name} mutters something about a duck and sleeps on.', '{name} has kicked the quilt off again. You put it back.'],
  busy: {
    baby: ['{name} is watching the light move on the ceiling.', '{name} has found their own feet, and cannot believe it.', '{name} yawns with their whole face.'],
    crawler: ['{name} is after a button under the floorboards.', '{name} has set off for the door. It is a long way.', '{name} is chewing a wooden spoon and will not be parted from it.'],
    toddler: ['{name} is busy with a wooden toy.', '{name} is building a barn out of blocks. It has one wall.', '{name} is telling the toy box a secret.'],
  },
};
export const CHILD_WORDS = { baby: 'In the crib', crawler: 'Crawling', toddler: 'Walking' };
export const CHILD_NAMES = ['Ash', 'Bee', 'Clem', 'Dory', 'Elm', 'Fen', 'Gil', 'Hazel', 'Iver', 'June', 'Kip', 'Linnet'];
export const DIVORCE = { cost: 50000 };
export const FAMILY_ITEMS = { shadowlantern: { name: 'Shadow lantern', sell: 0 } };
export const HALL = { name: 'Town hall', keeper: 'the clerk', open: 9 * 60, close: 17 * 60 };
