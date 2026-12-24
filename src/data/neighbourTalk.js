// 134g: neighbours talk to each other (systems/neighbourTalk.js). Looks only: nothing saved, nothing earned, and only
// on the maps a farmer is on (as systems/chatter.js), so the rest of the valley keeps its day exactly.
//
// Meeting: two friends (data/friends.js) walking within `reach` tiles of each other stop, face each other and chat for
// `stop` [min, max] seconds, as readily as the two of them are (data/personality.js chat; their own roll) and not again for `again` seconds. `talk`: seconds
// between topic bubbles, the two taking turns.
export const MEET = { reach: 2, stop: [7, 11], again: 300, talk: 1.7 };
// Greeting in passing: anyone else walking by within `reach` tiles says hello (a bubble with a raised hand), once a day
// for each two, as readily (chat again).
export const GREET = { reach: 2 };
// Overheard: stand within `near` tiles of a chat and the topic's line shows over whoever is speaking.
export const OVERHEAR = { near: 2 };

// What they talk about, as picture bubbles: the day's weather always, food and you now and then, more about you the
// day after you did something (G.S.news), and the festival when there is one today or tomorrow. Weights.
export const TOPIC_WEIGHTS = { weather: 3, food: 1, you: 1, news: 4, fest: 4 };

// The lines you can overhear, by topic. {farmer}: your name; news lines also {who}, {skill}, {spouse}. 180g: your
// pronouns too ({they}, {are} and the rest: systems/persona.js aboutFarmer), and about you also data/persona.js GOSSIP.
export const TALK_LINES = {
  sun: ['Fine day for it.', 'Not a cloud. I do not trust it.', 'Warm enough to sit out tonight.', 'The washing will be dry by noon.'],
  rain: ['Wet enough for you?', 'My boots have given up.', 'The gutters are singing again.', 'Good for the gardens, they say.'],
  storm: ['Hold on to your hat.', 'That wind went through the shutters.', 'Mind the branches by the old oak.'],
  snow: ['Mind the step by the fountain, it is ice.', 'Snow on the roofs. Lovely, from indoors.', 'My fingers have stopped talking to me.'],
  mist: ['Cannot see the end of my own arm.', 'Fog like wet wool this morning.', 'The bell at the halt sounds closer in this.'],
  food: ['What is on the stove tonight?', 'Wren had fresh bread in. Gone by ten.', 'If I eat one more turnip...', 'Soup. It is always soup, this time of year.'],
  you: ['Seen {farmer} lately? Always busy.', 'The farm is looking better, you know.', '{farmer} waved at me the other day.', 'Up before the cockerel, that one.'],
  fest: ['Are you going?', 'I have a new hat for it.', 'Same stalls every year. I love it.', 'Save me a seat.'],
  news: {
    shipped: '{farmer} sent a whole cart to market yesterday.',
    donated: '{farmer} brought something new to the museum. Aldous was beside himself.',
    won: '{farmer} took the prize yesterday!',
    wed: 'Did you hear? {farmer} and {spouse}! {spouse} has a {partner} now.',   // 180g: {partner}, what you are to them
    helped: '{farmer} helped {who} out yesterday.',
    skills: 'They say {farmer} is getting good at {skill}.',
  },
};
// A day's shipping worth talking about.
export const SHIPPED_NEWS = 1000;

// Tag: on dry weekdays Kit chases Pip round the green (data/schedules.js), and a catch brings a laugh from both, at most
// every `every` seconds.
export const TAG = { every: 4 };
