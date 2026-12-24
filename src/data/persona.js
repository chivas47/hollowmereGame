// 180g: who the farmer is, besides how they look: pronouns, two traits, a background and four favourites, picked on
// the new game screen (ui/creation.js) and kept in the profile. Flavour only (Nuno): neighbours mention them and
// talk about you to each other; nothing changes a price, a heart or a skill. A background brings a small starting
// gift. Plain words, our own (PROJECT_INSTRUCTIONS rules 1 and 8).
import { CROPS } from './crops.js';
import { SEASONS } from './seasons.js';

// The farmer's pronouns, for lines about you rather than to you (overheard gossip, the journal). Every other line
// already says "you". s: a present tense verb's ending ("{they} work{s}", "{they} go{es}"); are and have agree the same way.
// partner: what you are to your spouse.
export const PRONOUNS = {
  they: { label: 'They / them', they: 'they', them: 'them', their: 'their', themself: 'themself', are: 'are', have: 'have', s: '', es: '', partner: 'partner' },
  she: { label: 'She / her', they: 'she', them: 'her', their: 'her', themself: 'herself', are: 'is', have: 'has', s: 's', es: 'es', partner: 'wife' },
  he: { label: 'He / him', they: 'he', them: 'him', their: 'his', themself: 'himself', are: 'is', have: 'has', s: 's', es: 'es', partner: 'husband' },
};
export const DEFAULT_PRONOUNS = 'they';

// Traits: pick up to TRAIT_MAX. gossip: a line neighbours say to each other about you (overheard); remark: one of
// them says to your face now and then (241: who, the one neighbour who would, so nobody else repeats it).
export const TRAIT_MAX = 2;
export const TRAITS = {
  cheerful: { label: 'Cheerful', gossip: '{farmer} was whistling at the shipping bin again. {They} {are} always whistling.', who: 'hob', remark: 'You always look like you have just heard good news. Have you?' },
  quiet: { label: 'Quiet', gossip: '{farmer} hardly says a word, but {they} remember{s} everything you tell {them}.', who: 'thorne', remark: 'You do not say much. I like that. Most people talk just to fill the air.' },
  bookish: { label: 'Bookish', gossip: '{farmer} reads by the fountain at lunch. Pell lent {them} three books last week.', who: 'wren', remark: 'Read anything good lately? I need something for the long evenings.' },
  outdoorsy: { label: 'Outdoorsy', gossip: '{farmer} would sleep in a field if {they} could. Out in all weathers, that one.', who: 'hale', remark: 'You have the look of someone who lives outdoors. It suits you.' },
  tidy: { label: 'Tidy', gossip: 'Have you seen {farmer}\'s shed? Every tool on its own hook. I could not live like it.', who: 'aurel', remark: 'Your boots are clean. How are your boots clean? You work on a farm.' },
  curious: { label: 'Curious', gossip: '{farmer} asked me what is under the old bridge. I said nothing. {They} went to look anyway.', who: 'tavi', remark: 'Go on, ask me something. You always have a question.' },
  stubborn: { label: 'Stubborn', gossip: 'Nobody tells {farmer} anything. {They} plant{s} when {they} like{s}, rain or no rain.', who: 'hester', remark: 'You have made up your mind about something. I can see it from here.' },
  gentle: { label: 'Gentle', gossip: 'The animals go quiet when {farmer} walks by. {They} {have} a way with them.', who: 'tamsin', remark: 'You have gentle hands. Animals know that before people do.' },
  bold: { label: 'Bold', gossip: '{farmer} went down the mine on {their} own again. Brave or daft, I cannot tell.', who: 'maren', remark: 'You do not scare easily, do you? Do not let the mine prove you wrong.' },
  sweet: { label: 'Sweet tooth', gossip: 'Wren says {farmer} buys the last bun every morning. Every single morning.', who: 'bryn', remark: 'I saved you a biscuit. Do not tell anyone. Well. Tell them it was good.' },
};

// Backgrounds: where you come from. gift: what you bring (Stardew has no backgrounds, so Nuno set the size: worth
// about 150g at Stardew's shop prices, a day's early profit): seeds by crop, bag items, gold. past: the journal's
// line, after a pronoun ("She grew up ..."). gossip and remark as traits.
export const BACKGROUNDS = {
  grower: { label: 'Market gardener', gift: { seeds: { turnip: 6 } }, past: 'grew up on a market garden',   // 6 turnip seeds at 25g
    gossip: '{farmer} grew up on a market garden, {they} told me. It shows in {their} rows.', who: 'nell', remark: 'Your rows are straight. Somebody taught you young.' },
  fisher: { label: 'Fishing family', gift: { bag: { bait: 30 } }, past: 'comes from fishing people',   // Stardew bait is 5g
    gossip: '{farmer} comes from fishing people. {They} read{s} the mere nearly as well as Garrow.', who: 'garrow', remark: 'You look at the mere like you are counting the fish. Fishing family?' },
  miner: { label: 'Miner\'s child', gift: { bag: { copper: 2 } }, past: 'is a miner\'s child',   // Stardew copper ore is 75g at the smith
    gossip: '{farmer}\'s family worked the deep seams. {They} go{es} down the mine like it is home.', who: 'corvin', remark: 'You know which rocks to hit. Someone in your family went underground.' },
  cook: { label: 'Raised in a kitchen', gift: { bag: { bread: 1 } }, past: 'was raised in a kitchen',   // Stardew bread is 120g at the inn
    gossip: '{farmer} grew up in a cookhouse. {They} season{s} soup better than Wren. Do not tell Wren.', who: 'ysolde', remark: 'You smell of fresh bread. Are you hiding a loaf?' },
  crafter: { label: 'Carpenter\'s apprentice', gift: { bag: { wood: 15 } }, past: 'was a carpenter\'s apprentice',   // Stardew wood is 10g
    gossip: '{farmer} was a carpenter\'s apprentice. Bram says {they} know{s} a good joint.', who: 'kit', remark: 'You hold a hammer properly. Bram noticed. Bram notices everything.' },
  city: { label: 'City born', gift: { gold: 150 }, past: 'came from the city',
    gossip: '{farmer} came from the city with one bag and a little saved. Look at {them} now.', who: 'sabine', remark: 'You still look up at the sky like you are surprised how big it is. City born?' },
};

// Favourites, picked from lists so neighbours can use them. flower: the flower crops.
export const LIKES = {
  colour: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'black', 'white'],
  season: SEASONS,
  flower: Object.keys(CROPS).filter((k) => CROPS[k].flower),
  hobby: ['fishing', 'cooking', 'reading', 'walking', 'music', 'painting', 'stargazing', 'gardening', 'collecting', 'knitting'],
};
export const LIKE_LABELS = { colour: 'Favourite colour', season: 'Favourite season', flower: 'Favourite flower', hobby: 'Hobby' };
// What neighbours say to you about them. {colour}, {flower} (plural), {hobby}.
export const LIKE_REMARKS = {
  colour: { who: 'esme', remark: 'Somebody told me {colour} is your colour. I can see why.' },
  flower: { who: 'ines', remark: 'I saw {flower} by the path this morning and thought of you.' },
  hobby: { who: 'juno', remark: 'How is the {hobby} going? You never tell me.' },
};
// The first day of your favourite season, said by these two instead of their usual first-day line.
export const YOUR_SEASON = { by: { rook: 'Your season again. You have that look about you.', lio: 'First day of {season}. I know someone who has been waiting for this.' } };
// How often a neighbour who has noticed something about you (a trait, your background, a favourite) says so, on a day
// with nothing more pressing.
export const REMARK_CHANCE = 1 / 5;

// Lines about you that need your pronouns, overheard between neighbours on any day (data/neighbourTalk.js you).
export const GOSSIP = ['{farmer}? {They} {are} out in the fields before the sun is.', 'I think {farmer} likes it here. {They} smile{s} more than when {they} came.'];
