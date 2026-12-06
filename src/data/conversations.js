// 134h: conversations, not lines (systems/conversations.js). A talk can be a little exchange: now and then a neighbour
// asks you something with two or three replies, your answer moves their hearts a little (Nuno's call: never a trap),
// and they remember it, bringing it up days later. They also notice you: soaked, worn out, up at dawn or out late,
// what you carry, new clothes. Counterpart: Stardew's question dialogues (+10 to +50 friendship on a 250-point
// heart, now and then a small loss), refitted to our 100-point heart.

// A question comes on the day's first talk with this `chance` (seeded by the day, so a reload asks the same), never
// at a first meeting, never from a partner or spouse (they have their own words), and from each neighbour at most
// once in `gap` days. Each question is asked by each neighbour once, ever: nothing repeats.
export const QUESTION = { chance: 0.3, gap: 5 };
// Heart points for a reply's tone (a heart is 100, a day's first talk 20).
export const TONE_POINTS = { kind: 10, plain: 0, curt: -5 };
// They bring your answer up on a first talk between `from` and `to` days after you gave it, once, when its `when`
// holds that day.
export const LATER = { from: 2, to: 14 };
// Noticing you, on the day's first talk, with this `chance`: tired below `tired` of your energy; early before
// `early`, late from `late` (minutes); new clothes for `fresh` days after you change.
export const NOTICE = { chance: 0.5, tired: 0.25, early: 7 * 60 + 30, late: 22 * 60, fresh: 2 };

// Each question: `ask` (a line, or { any: line, [neighbour]: their own wording }), `who` (only these neighbours ask
// it; everyone if absent) and 2 or 3 `replies`: { label (what you say), tone, reply (what they say back), later:
// { line, when } }. `when`: a condition on the day they bring it up (systems/conversations.js WHEN); absent: any
// day. {name}: your name.
export const QUESTIONS = {
  rain: {
    ask: { any: 'Do you mind the rain, out on that farm?', odile: 'Rain on the pond this morning. Do you mind it, farming?', ysolde: 'The reeds love the rain. Do you?' },
    replies: [
      { label: 'I love it. Free watering.', tone: 'kind', reply: 'Ha! A practical soul. The valley will suit you.', later: { line: 'Rain again, {name}. Your crops are drinking for free, like you said.', when: 'rain' } },
      { label: 'I hate it. It gets into everything.', tone: 'plain', reply: 'It does. Boots by the fire, that is my advice.', later: { line: 'You said you hate the rain. Bad luck this week, then.', when: 'rain' } },
      { label: 'I never think about it.', tone: 'curt', reply: 'Oh. Well. Some of us have to.', later: { line: 'Still not thinking about the rain? It is thinking about you.', when: 'rain' } },
    ],
  },
  season: {
    ask: { any: 'Which time of year do you like best?', hester: 'I keep the almanac, so I must ask: which season is yours?', esme: 'If you had to paint one season, which would it be?' },
    replies: [
      { label: 'Spring, when it all starts.', tone: 'kind', reply: 'Mine too. The first green on the hedges.', later: { line: 'Spring at last, {name}. Your season.', when: 'season:Spring' } },
      { label: 'Summer. Long days.', tone: 'kind', reply: 'Long days and short nights. You will need both, out there.', later: { line: 'Your long days are here. Do not work through all of them.', when: 'season:Summer' } },
      { label: 'Winter. Everything goes quiet.', tone: 'kind', reply: 'Quiet. Yes. I can see that in you.', later: { line: 'Your quiet season, {name}. Enjoy it.', when: 'season:Winter' } },
    ],
  },
  mornings: {
    ask: { any: 'Are you an early riser?', wren: 'I open at nine, but I am up at five. Are you a morning person?', juno: 'I start the round before light. Do you get up early?' },
    replies: [
      { label: 'Up with the sun.', tone: 'kind', reply: 'Good. The best hours of the day are the ones nobody sees.', later: { line: 'Up with the sun, like you said. I am impressed.', when: 'early' } },
      { label: 'Only when I have to.', tone: 'plain', reply: 'An honest answer. Farms do make you, though.', later: { line: 'Only when you have to, you said. And yet here you are.', when: 'early' } },
      { label: 'Mornings should be banned.', tone: 'plain', reply: 'Ha! Do not let the cockerels hear you.', later: { line: 'Up this early? I thought mornings should be banned.', when: 'early' } },
    ],
  },
  farm: {
    ask: { any: 'How is the farm treating you?', bram: 'How is the old place holding up? Any boards loose?', tamsin: 'Farm life wearing you down yet?' },
    replies: [
      { label: 'Better every day.', tone: 'kind', reply: 'That is good to hear. It was a sorry sight before you came.', later: { line: 'Still better every day, out there? It looks it.' } },
      { label: 'It is hard work.', tone: 'kind', reply: 'It is. Anyone who says otherwise has never held a hoe.', later: { line: 'Hard work still, {name}? Do not forget to eat.' } },
      { label: 'Some days I want to sell up.', tone: 'curt', reply: 'Sell? Oh, do not say that. Give it a season.', later: { line: 'You are still here. Good. I worried, after what you said.' } },
    ],
  },
  before: {
    ask: { any: 'Do you miss where you lived before?', sabine: 'Every train brings someone who misses somewhere. Do you miss where you came from?', hob: 'Do you ever miss your old life? Be honest, I pour drinks for a living.' },
    replies: [
      { label: 'Not one bit.', tone: 'kind', reply: 'Then the valley has you already.', later: { line: 'Not one bit, you said. I keep thinking about that. It made me glad.' } },
      { label: 'Sometimes, at night.', tone: 'kind', reply: 'Nights are the hardest. Come by the Lantern on those.', later: { line: 'Sleeping better, {name}? You said the nights were hard.' } },
      { label: 'I would rather not talk about it.', tone: 'plain', reply: 'Of course. I will not ask again.', later: { line: 'I will not pry. But the door is open, if you ever want to talk.' } },
    ],
  },
  food: {
    ask: { any: 'What do you like to eat, when you get the time?', hob: 'If I put one dish on just for you, what would it be?', pip: 'What is your best food? Mine is jam.' },
    replies: [
      { label: 'Anything I grew myself.', tone: 'kind', reply: 'That is the best seasoning there is.', later: { line: 'Eaten anything from your own rows lately? You said it tastes better.' } },
      { label: 'Good bread and butter.', tone: 'kind', reply: 'You and everyone else in the valley. Get to Wren early.', later: { line: 'Did you get any of Wren\'s bread? You said you love it.' } },
      { label: 'Whatever is quickest.', tone: 'plain', reply: 'That is not eating, that is fuelling. Sit down sometimes.', later: { line: 'Sit down and eat properly today, {name}. You promised. Well, nearly.' } },
    ],
  },
  water: {
    who: ['odile', 'garrow', 'ferran', 'rook', 'ysolde'],
    ask: { any: 'Do you fish at all?', garrow: 'You buy my bait yet? Do you even fish?', ferran: 'Do you fish? The eels are biting, if you are up early.' },
    replies: [
      { label: 'Every chance I get.', tone: 'kind', reply: 'A fellow sufferer. The water teaches patience.', later: { line: 'Off to the water? Every chance you get, you said.', when: 'rod' } },
      { label: 'I am still learning.', tone: 'kind', reply: 'Watch the line, not the float. That is the whole secret.', later: { line: 'Still learning the rod? Watch the line, not the float.', when: 'rod' } },
      { label: 'Too slow for me.', tone: 'curt', reply: 'Slow is the point. Never mind.', later: { line: 'A rod in your hand? I thought fishing was too slow for you.', when: 'rod' } },
    ],
  },
  digging: {
    who: ['nell', 'hale', 'corvin', 'aldous'],
    ask: { any: 'Have you been down into the Hollow yet?', nell: 'Forty years I spent underground. Have you been down the Hollow?', aldous: 'Have you been digging? The Hollow is full of the valley\'s history.' },
    replies: [
      { label: 'As deep as I dare.', tone: 'kind', reply: 'Good. Dare a little less than you think you can.', later: { line: 'You look worn through. As deep as you dare, was it?', when: 'tired' } },
      { label: 'Not yet. It scares me.', tone: 'kind', reply: 'It should. That is what keeps you alive down there.', later: { line: 'Been down the Hollow yet? It is all right to be scared of it.' } },
      { label: 'Why would I?', tone: 'curt', reply: 'For ore, for stone, for the quiet. Suit yourself.', later: { line: 'A pick? So you found a reason to go down after all.', when: 'pick' } },
    ],
  },
  music: {
    who: ['lio', 'wilmot', 'pell'],
    ask: { any: 'Do you play anything? An instrument, I mean.', lio: 'Do you play? I could teach you three chords. Two, maybe.' },
    replies: [
      { label: 'I used to.', tone: 'kind', reply: 'Then your hands remember. Come and sit in one evening.', later: { line: 'You said you used to play. The offer to sit in still stands.' } },
      { label: 'I only listen.', tone: 'kind', reply: 'Listeners are rarer than players. Thank you.', later: { line: 'I played a new one by the fountain. I thought of my best listener.' } },
      { label: 'I cannot stand music.', tone: 'curt', reply: 'Oh. Well. I will play quietly when you pass.', later: { line: 'I will keep it quiet when you are by, as you like.' } },
    ],
  },
  bug: {
    who: ['pip', 'kit'],
    ask: { any: 'Do you want to see what I found? It is a beetle.', kit: 'I built a cage for a beetle. Want to see him?' },
    replies: [
      { label: 'Show me!', tone: 'kind', reply: 'Look at his legs! I call him Turnip.', later: { line: 'Turnip the beetle says hello. He grew. A bit.' } },
      { label: 'Maybe later.', tone: 'plain', reply: 'All right. He is not going anywhere. I think.', later: { line: 'Turnip the beetle got out. Have you seen him? He is shiny.' } },
      { label: 'Keep it away from me.', tone: 'curt', reply: 'He is only small...', later: { line: 'I did not bring Turnip today. You do not like beetles.' } },
    ],
  },
};

// What they notice about you, as a first sentence before what they meant to say. {item}: what you hold.
export const NOTICES = {
  soaked: ['You are soaked through, {name}.', 'Did you swim here?', 'Look at you, dripping on the path.', 'You need a coat. And a towel.'],
  tired: ['You look done in.', 'Go home and sleep, {name}. I mean it.', 'You are grey round the eyes. Rest.', 'When did you last sit down?'],
  early: ['Up before the bakery? Good for you.', 'Up already? The dew is still on everything.', 'An early start, {name}.'],
  late: ['Out this late?', 'Should you not be in bed?', 'Late for a walk, {name}.'],
  dressed: ['New {item}? It suits you.', 'Is that a new {item}? Very smart.', 'I like the {item}, {name}.'],
  hoe: ['Breaking new ground?', 'Off to dig some rows?'],
  can: ['Watering round today?', 'That can looks heavy.'],
  rod: ['Off to the water?', 'Fishing today? Good luck to you.'],
  pick: ['Heading underground?', 'Off to break some rock?'],
  sword: ['Careful where you point that.', 'Expecting trouble?'],
  axe: ['Mind the trees, now.', 'Chopping today?'],
  pan: ['Panning? Find any gold yet?'],
  item: ['Is that {item}? Where did you get it?', 'Carrying {item} about, {name}?'],
};
