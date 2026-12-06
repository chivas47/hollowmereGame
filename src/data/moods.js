// 134i: a mood for the day (systems/moods.js). Each neighbour wakes in a mood, seeded by the date (a reload shows the
// same day), drawn from the weather and their own life. It colours how they greet you, how fast they walk, the small
// emotes they make standing about and the pitch of their voice (134b's babble). Looks and words only: hearts, prices
// and work hours do not change. Counterpart: none in Stardew's numbers (its villagers have no moods); the genre's
// island-village games give each neighbour a mood that shows in greeting and gait, which is the model here.

// How each mood shows: `pace` multiplies their walking pace (data/weatherMoves.js paceOf); `voice` is the babble mood
// (data/babble.js BABBLE.mood); `hello` the emote at the day's first hello; `emote` one they make now and then
// standing about on your map, about every `every` seconds.
export const MOODS = {
  bright: { pace: 1.1, voice: 'happy', hello: 'happy', emote: 'happy', every: 70 },
  fine:   { pace: 1, voice: null, hello: 'wave' },
  low:    { pace: 0.9, voice: 'glum', hello: 'sigh', emote: 'sigh', every: 50 },
  tired:  { pace: 0.85, voice: 'tired', hello: 'sigh', emote: 'sigh', every: 60 },
  wild:   { pace: 1.3, voice: 'happy', hello: 'surprise', emote: 'happy', every: 25 },
  ill:    { pace: 0.8, voice: 'glum', hello: 'sigh' },
};

// Odds of each everyday mood, before the weather and their life: mostly fine.
export const BASE = { bright: 2, fine: 6, low: 1.5 };
// The weather's pull on anyone: added weight.
export const WEATHER_PULL = { sun: { bright: 1 }, rain: { low: 1.5 }, storm: { low: 3 }, mist: { low: 0.5 }, snow: { bright: 0.5, low: 0.5 } };
// Their own life: weathers that lift them (`up`, +4 to bright) or lower them (`down`, +4 to low), with what they say.
export const LIFE = {
  ines: { up: ['sun'], down: ['rain', 'storm'], bright: 'The bees are out in force. Listen to them!', low: 'The bees will not leave the hive in this. Neither should I.' },
  odile: { up: ['mist'], down: ['storm'], bright: 'Fish love a mist. I had four before you were up.', low: 'No boats out in this. I hate a day off I did not ask for.' },
  ysolde: { up: ['rain'], bright: 'Rain makes the reeds sing. I will cut well tomorrow.' },
  ferran: { up: ['rain'], bright: 'Eels run in the rain. Good night for the lines.' },
  esme: { up: ['sun'], down: ['rain'], bright: 'The light today! I do not know where to point my easel.', low: 'Grey on grey. Nothing to paint but puddles.' },
  lio: { down: ['rain'], low: 'Damp gets in the strings. Everything sounds sad.' },
  rook: { down: ['storm'], low: 'Storm took a plank off the hull. A whole day gone.' },
  thorne: { up: ['mist', 'snow'], bright: 'Quiet weather. The crags are mine today.' },
  hester: { up: ['snow'], bright: 'Snow! I have measured it twice already.' },
  bram: { down: ['snow'], low: 'Cold gets into the old knees. Do not get old, that is my advice.' },
  nell: { down: ['snow'], low: 'My garden is under a foot of snow. I am under a blanket.' },
  wilmot: { down: ['snow'], low: 'The cold slows the clock. And me.' },
  tamsin: { down: ['storm'], low: 'Spent the night in the byre with the herd. I am fit to drop.' },
  lamp: { up: ['rain', 'storm'], bright: 'Dark skies. Almost like home.' },
  pip: { up: ['rain'], bright: 'Puddles! The big one by the fountain is the best one.' },
};
export const LIFT = 4;

// The children on the first snow of a winter (today snow, yesterday not): wild all day.
export const FIRST_SNOW = { who: ['pip', 'kit'], line: 'It is SNOWING!' };
// The morning after a festival everyone is slow until `until` o'clock: tired, then their day's mood.
export const AFTER_FESTIVAL = { until: 12, line: 'Late night. My feet are still dancing, the rest of me is not.' };
// Maren in a cold snap (two snow days running): run off her feet all day. Ill or run off their feet, they say so before
// anything else, even before remarking on you (systems/npcs.js startTalk).
export const BUSY = { who: 'maren', line: 'Half the valley has a chill. I have not sat down since six.' };

// Ill in a cold snap: with this chance one of these neighbours (none who keeps a shop, a counter or a job you need) is
// ill at home all day, and Maren calls on them from `call` to `call + 1` o'clock, at their door.
export const ILL = { chance: 0.35, who: ['bram', 'nell', 'hester', 'wilmot', 'odile', 'esme', 'tavi', 'lio', 'pip', 'kit', 'ferran', 'rook'], call: 15 };
export const ILL_LINES = ['Caught a chill. Maren says bed, so bed it is.', 'Do not come too close. I would not wish this on anyone.', 'Soup and blankets. Do not tell me to get up.'];

// A word about how they are, before their usual line, on the day's first talk when nothing else comes first, with this
// chance. Their own words (LIFE) where they have them.
export const SAID_CHANCE = 0.5;
export const MOOD_LINES = {
  bright: ['What a day to be up and about.', 'I have been smiling since breakfast, and I do not know why.', 'Some days just go right.'],
  low: ['Do not mind me. One of those days.', 'I got up on the wrong side of the bed. Both sides, really.', 'Nothing is wrong. Nothing is right, either.'],
  tired: ['I could sleep standing up.', 'Do not ask me anything hard today.'],
  wild: ['I cannot stand still today!'],
};
