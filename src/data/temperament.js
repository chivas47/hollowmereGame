// Roadmap 146: animals with character. Every coop and barn animal has a temperament, worked out from its kind and name
// (systems/livestock.js temperOf), so nothing is saved and animals from before have one too. Nuno (December 2026): it
// changes behaviour only, never products: how fast it warms to you at first and how it moves about its pen. Its
// friendship still tops out where Stardew's does (1,000), so product quality and deluxe chances stay on that scale.
// No Stardew counterpart (Stardew's animals have no temperament). Plain words, our own (PROJECT_INSTRUCTIONS rule 1).
//
// pet: petting's friendship (Stardew: 15) times this until `until` friendship, then the usual 15.
// wait: the pause between wanders, times this. near: 1 goes toward you, -1 keeps away, while you are on its ground.
// petted: what the notice says when you pet it.
export const TEMPERAMENTS = {
  friendly: { name: 'Friendly', pet: 4 / 3, until: 400, wait: 1, near: 1, petted: 'leans into your hand.', desc: 'Warms to you quickly and comes over to see you.' },
  shy:      { name: 'Shy', pet: 2 / 3, until: 400, wait: 1.3, near: -1, petted: 'flinches, then lets you.', desc: 'Slow to trust at first; keeps its distance until it knows you.' },
  greedy:   { name: 'Greedy', pet: 1, until: 0, wait: 0.5, near: 0, petted: 'noses your pockets for food.', desc: 'Always on the move, looking for something to eat.' },
  lazy:     { name: 'Lazy', pet: 1, until: 0, wait: 2.5, near: 0, petted: 'barely opens an eye.', desc: 'Happy to stand in one spot for most of the day.' },
};
export const TEMPER_KEYS = Object.keys(TEMPERAMENTS);
// A shy animal stops keeping away once it has this much friendship (2 hearts).
export const SHY_TRUSTS = 400;

// The Grange Fair's livestock class (data/festivals.js grangefair): one animal shown, judged on its friendship
// (1 point a 10, up to 100) and whether it was petted today (the judges like a calm animal). A friendly animal shows
// well (+5) and a shy one does not (-5): the show judges manner, not products. No Stardew counterpart: Stardew's fair
// has no livestock class. Prizes are half the grange display's (data/festivals.js), as the class is one animal, not nine items.
export const SHOW = {
  petted: 10, manner: { friendly: 5, shy: -5 },
  ranks: [{ min: 95, key: 'best', label: 'Best in show', gold: 500 }, { min: 75, key: 'blue', label: 'Blue ribbon', gold: 250 },
    { min: 50, key: 'red', label: 'Red ribbon', gold: 100 }, { min: 0, key: 'kind', label: 'A kind word', gold: 25 }],
};

// Roadmap 147: the neighbours talk about your animals (systems/topics.js). Tamsin keeps the Ranch Supply and Pip and Kit
// hang over the fence, so they know your animals by name: now and then (chance, on a day with nothing more pressing)
// one says something about one of them, in words that fit its temperament. Stardew's Marnie talks about your animals
// in general; ours talk about one by name. {name}: the animal's, {kind}: cow, hen and so on.
export const ANIMAL_TALK = {
  chance: 1 / 5,
  who: ['tamsin', 'pip', 'kit'],
  tamsin: {
    friendly: 'Your {kind} {name} came to the fence for me. Some animals just like people. Keep it that way.',
    shy: '{name} still hangs back from you, I expect. Shy ones come round. Talk to it every day and do not rush.',
    greedy: 'Watch your pockets round {name}. That {kind} would eat the buttons off your coat if you let it.',
    lazy: '{name} is the calmest {kind} I have seen in years. I mean that kindly. A calm animal is a healthy one.',
  },
  shared: {
    friendly: 'I said hello to {name} through the fence. {name} came right over. I think we are friends now.',
    shy: 'I tried to pet {name}, but {name} went and hid. Next time I am going to be very, very quiet.',
    greedy: '{name} ate my apple. The whole apple. Through the fence. I was still holding it.',
    lazy: 'Is {name} all right? {name} did not move the whole time I watched. I watched for ages.',
  },
};

// 147: the livestock class is yesterday's news (systems/news.js show). Tamsin always has a word, by rank; the rest
// mention a Best in show or a Blue ribbon, the ribbon only on a quiet day (as a museum gift is).
export const SHOW_NEWS = {
  tamsin: {
    best: 'Best in show for {name}! Twenty years I have shown cattle at that fair and never had one. Well done.',
    blue: 'A blue ribbon for {name}. The judges know a well kept animal when they see one.',
    red: 'A red ribbon for {name}. Next year pet it before the judging. They notice a calm animal.',
    kind: '{name} got a kind word from the judges. Everyone starts there. I did.',
  },
  best: ['They say {name} took Best in show at the fair! Your animals must be the happiest in the valley.', 'Best in show, I heard. {name} will be impossible to live with now.',
    'Was that your {kind} that won Best in show? {name}, was it? The whole fair was talking.'],
  blue: ['A blue ribbon for {name}, I heard. Well done, the both of you.', 'I saw {name} at the fair with a blue ribbon. Very smart.'],
};
