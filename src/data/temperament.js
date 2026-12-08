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
  ranks: [{ min: 95, label: 'Best in show', gold: 500 }, { min: 75, label: 'Blue ribbon', gold: 250 }, { min: 50, label: 'Red ribbon', gold: 100 }, { min: 0, label: 'A kind word', gold: 25 }],
};
