// 205: reasons to look closely at the town (systems/sights.js). Its sights are the small stories of the town's map
// (data/vignettes.js): reading each once is counted, and all of them earn a prize ticket, like a finished request.
import { VIGNETTES } from './vignettes.js';

export const SIGHTS = { map: 'town', ids: VIGNETTES.town.map((v) => v.art), reward: { prizeticket: 1 } };
export const SIGHTS_DONE = 'That is every sight in Hollowmere Town. Pell has written your name in the parish book, and there is a prize ticket tucked in the page.';

// Pip's treasure hunt: a paper falls out of the book cupboard, and each clue is a riddle whose answer is another of the
// sights. Stardew's counterpart is a secret note that leads to something buried; ours pays one gem (Hollow amber, 80g).
// at: where the clue is found; clue: what it says there.
export const TRAIL = [
  { at: 'bookbox', clue: 'A folded paper falls out of a book: "PIPS TRESURE. KEEP OUT. CLUE 1: too big for any dog to bury."' },
  { at: 'bone', clue: 'A paper is rolled up in the bone: "CLUE 2: it goes up and down all day and never gets anywhere."' },
  { at: 'swing', clue: 'A paper is tied to the rope: "CLUE 3: knock with one finger. Mind the doormat."' },
  { at: 'tinydoor', clue: 'A paper has been posted under the little door: "CLUE 4: a bird that fell a long way and never flew at all."' },
  { at: 'weathercock', clue: 'A paper is stuck under its tail: "CLUE 5: it knows one tune, and it knows it wrong."' },
  { at: 'bandstand', clue: 'A paper is folded into the music box: "LAST CLUE: go through the wall with no wall. Look under the clock with no tick."' },
  { at: 'sundial', clue: 'Behind the sundial is a biscuit tin. In it: a lump of amber, and a note. "WELL DONE. FINDERS KEEPERS. from P."' },
];
export const TREASURE = { ambergem: 1 };

// Something left behind each day at one of the town's props, which glints now and then. Stardew's counterpart is the
// town's bins, searched each morning: small change and odds and ends, about 30g a day.
// Each: [weight, { gold } or { item }, what is said].
export const FINDS = [
  [5, { gold: 20 }, 'Something glints behind it: 20g in small coins, dropped by somebody in a hurry.'],
  [2, { gold: 50 }, 'Something glints behind it: a purse with 50g in it and no name. Pell says finders may keep.'],
  [3, { item: 'coal' }, 'Something glints behind it: a good lump of coal, off the back of the forge cart.'],
  [2, { item: 'quartz' }, 'Something glints behind it: a piece of hollow quartz, somebody\'s lucky stone. Yours now.'],
  [1, { item: 'tinspoon' }, 'Something glints behind it: a tarnished spoon, older than the tavern.'],
  [1, { item: 'geode' }, 'Something glints behind it: a geode. It must have rolled off a cart from the Hollow.'],
];
// The kinds of prop it can be behind, and how often it glints (seconds).
export const HIDES = ['barrels', 'pots', 'planter', 'flowerbed', 'bush', 'woodpile', 'stump', 'hay', 'boulder'];
export const GLINT_EVERY = 2.4;
export const BOWLS = ['Not one falls. The ball looks as surprised as you are.', 'One goes over, slowly, out of politeness.', 'Two down.', 'Three down.', 'Four down.', 'Five down. A respectable knock.', 'Six down.', 'Seven down. Hob whistles from the doorway.', 'Eight down. The ninth wobbles, thinks about it, and stays.', 'All nine! It will not happen again, and nobody was looking.'];
