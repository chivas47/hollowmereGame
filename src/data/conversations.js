// 134h: conversations, not lines (systems/conversations.js). A talk can be a little exchange: now and then a neighbour
// asks you something with two or three replies, your answer moves their hearts a little (Nuno's call: never a trap),
// and they remember it, bringing it up days later. They also notice you: soaked, worn out, up at dawn or out late,
// what you carry, new clothes. Counterpart: Stardew's question dialogues (+10 to +50 friendship on a 250-point
// heart, now and then a small loss), refitted to our 100-point heart.
import { CLOTHES } from './clothing.js';

// A question comes on the day's first talk with this `chance` (seeded by the day, so a reload asks the same), never
// at a first meeting, never from a partner or spouse (they have their own words), and from each neighbour at most
// once in `gap` days (134h follow-up: a week, so the questions last). Each question is asked by each neighbour once, ever: nothing repeats.
export const QUESTION = { chance: 0.2, gap: 7 };
// Heart points for a reply's tone (a heart is 100, a day's first talk 20).
export const TONE_POINTS = { kind: 10, plain: 0, curt: -5 };
// They bring your answer up on a first talk between `from` and `to` days after you gave it, once, when its `when`
// holds that day.
export const LATER = { from: 2, to: 14 };
// Noticing you, on the day's first talk, with this `chance`: tired below `tired` of your energy; early before
// `early`, late from `late` (minutes); new clothes for `fresh` days after you change.
export const NOTICE = { chance: 0.5, tired: 0.25, early: 7 * 60 + 30, late: 22 * 60, fresh: 2 };

// Each question: `ask` (a line, or { any: line, [neighbour]: their own wording }), `who` (only these neighbours ask
// it; everyone if absent) and 2 or 3 `replies`: { label (what you say), tone, reply (what they say back; { warm, gruff,
// lively, proper }, by manner, for the questions anyone asks: 244), later:
// { line, when } }. `when`: a condition on the day they bring it up (systems/conversations.js WHEN); absent: any
// day. {name}: your name.
export const QUESTIONS = {
  rain: {
    ask: { any: 'Do you mind the rain, out on that farm?', odile: 'Rain on the pond this morning. Do you mind it, farming?', ysolde: 'The reeds love the rain. Do you?' },
    replies: [
      { label: 'I love it. Free watering.', tone: 'kind', reply: { warm: 'Oh good. I always feel sorry for rain. Nobody ever says thank you to it.', gruff: 'Ha! A practical soul. The valley will suit you.', lively: 'Free watering! I am telling people that. I will say that I thought of it.', proper: 'A sensible answer. One should always be on good terms with the weather.' }, later: { line: 'Rain again, {name}. Your crops are drinking for free, like you said.', when: 'rain' } },
      { label: 'I hate it. It gets into everything.', tone: 'plain', reply: { warm: 'Poor thing. Dry socks. Two pairs. Promise me.', gruff: 'It does. Boots by the fire, that is my advice.', lively: 'It gets in my EARS. How does it get in my ears?', proper: 'Quite so. A good coat is not an expense. It is a policy.' }, later: { line: 'You said you hate the rain. Bad luck this week, then.', when: 'rain' } },
      { label: 'I never think about it.', tone: 'curt', reply: { warm: 'Oh. Well, I will think about it for the both of us.', gruff: 'Oh. Well. Some of us have to.', lively: 'Never? Not even when it is going down your neck?', proper: 'I see. I had hoped for rather more of an opinion.' }, later: { line: 'Still not thinking about the rain? It is thinking about you.', when: 'rain' } },
    ],
  },
  season: {
    ask: { any: 'Which time of year do you like best?', hester: 'I keep the almanac, so I must ask: which season is yours?', esme: 'If you had to paint one season, which would it be?' },
    replies: [
      { label: 'Spring, when it all starts.', tone: 'kind', reply: { warm: 'Mine too. The first green on the hedges.', gruff: 'Mud and lambs. Could be worse.', lively: 'YES. Everything is starting! I run everywhere in spring!', proper: 'A fine choice. It rewards anyone who planned ahead.' }, later: { line: 'Spring at last, {name}. Your season.', when: 'season:Spring' } },
      { label: 'Summer. Long days.', tone: 'kind', reply: { warm: 'All that light. I sit on the step till ten and call it work.', gruff: 'Long days and short nights. You will need both, out there.', lively: 'No bedtime! I mean, I do not have a bedtime. But no bedtime!', proper: 'I approve. One can read out of doors until nine.' }, later: { line: 'Your long days are here. Do not work through all of them.', when: 'season:Summer' } },
      { label: 'Winter. Everything goes quiet.', tone: 'kind', reply: { warm: 'Quiet. Yes. I can see that in you.', gruff: 'Good. Not many say winter. They should.', lively: 'Quiet? Winter? With all that sliding about to be done?', proper: 'How refreshing. It is the only season that lets one finish a thought.' }, later: { line: 'Your quiet season, {name}. Enjoy it.', when: 'season:Winter' } },
    ],
  },
  mornings: {
    ask: { any: 'Are you an early riser?', wren: 'I open at nine, but I am up at five. Are you a morning person?', juno: 'I start the round before light. Do you get up early?' },
    replies: [
      { label: 'Up with the sun.', tone: 'kind', reply: { warm: 'Then we will wave to each other. I like to know who else is up.', gruff: 'Good. The best hours of the day are the ones nobody sees.', lively: 'Race you! To the sunrise! It is not a real race. I would win, though.', proper: 'Excellent. I have always said that you can tell a person by their mornings.' }, later: { line: 'Up with the sun, like you said. I am impressed.', when: 'early' } },
      { label: 'Only when I have to.', tone: 'plain', reply: { warm: 'Oh, me too, some days. The bed is always warmest at the wrong moment.', gruff: 'Honest. Farm will not care, mind.', lively: 'Same! My feet get up first and then I have to go and find them.', proper: 'An honest answer. Farms do make you, though.' }, later: { line: 'Only when you have to, you said. And yet here you are.', when: 'early' } },
      { label: 'Mornings should be banned.', tone: 'plain', reply: { warm: 'Bless you. I will keep my voice down until noon.', gruff: 'Ha! Do not let the cockerels hear you.', lively: 'I will sign that! Where do I sign that?', proper: 'I shall put it to the council. I do not like its chances.' }, later: { line: 'Up this early? I thought mornings should be banned.', when: 'early' } },
    ],
  },
  farm: {
    ask: { any: 'How is the farm treating you?', bram: 'How is the old place holding up? Any boards loose?', tamsin: 'Farm life wearing you down yet?' },
    replies: [
      { label: 'Better every day.', tone: 'kind', reply: { warm: 'That is good to hear. It was a sorry sight before you came.', gruff: 'Hm. Looks it. That is you, that is not luck.', lively: 'I KNEW it. I told everyone. I had a bet on, actually. I have won a pie.', proper: 'I am glad. I had noticed an improvement, and I do not say so lightly.' }, later: { line: 'Still better every day, out there? It looks it.' } },
      { label: 'It is hard work.', tone: 'kind', reply: { warm: 'I know, love. Sit down for a minute. It will all still be there.', gruff: 'It is. Anyone who says otherwise has never held a hoe.', lively: 'Can I help? I would be no use, but I would be very keen.', proper: 'The worthwhile things are. That is not much comfort by evening, I admit.' }, later: { line: 'Hard work still, {name}? Do not forget to eat.' } },
      { label: 'Some days I want to sell up.', tone: 'curt', reply: { warm: 'Sell? Oh, do not say that. Give it a season.', gruff: 'Some days, aye. Do not decide anything on one of those.', lively: 'What? No! You CANNOT! Who would I wave at?', proper: 'Then I would ask you to sleep on it. And to eat something first.' }, later: { line: 'You are still here. Good. I worried, after what you said.' } },
    ],
  },
  before: {
    ask: { any: 'Do you miss where you lived before?', sabine: 'Every train brings someone who misses somewhere. Do you miss where you came from?', hob: 'Do you ever miss your old life? Be honest, I pour drinks for a living.' },
    replies: [
      { label: 'Not one bit.', tone: 'kind', reply: { warm: 'Oh, that makes me happy. We will not let you go now, you know.', gruff: 'Good. Neither would I.', lively: 'Then the valley has you already.', proper: 'I am pleased. It suits you here, if I may say so.' }, later: { line: 'Not one bit, you said. I keep thinking about that. It made me glad.' } },
      { label: 'Sometimes, at night.', tone: 'kind', reply: { warm: 'Nights are the hardest. Come by the Lantern on those.', gruff: 'Aye. It eases. Does not stop. Eases.', lively: 'Then knock on my door! I am always up. Ask anybody. They complain about it.', proper: 'That is only natural. I find that a lamp and a good book are some help.' }, later: { line: 'Sleeping better, {name}? You said the nights were hard.' } },
      { label: 'I would rather not talk about it.', tone: 'plain', reply: { warm: 'Oh, forgive me. Come and tell me about your turnips instead.', gruff: 'Fair. Not my business.', lively: 'Oops. Sorry. I ask too much. Everyone says so. Do I? Sorry!', proper: 'Of course. I will not ask again.' }, later: { line: 'I will not pry. But the door is open, if you ever want to talk.' } },
    ],
  },
  food: {
    ask: { any: 'What do you like to eat, when you get the time?', hob: 'If I put one dish on just for you, what would it be?', pip: 'What is your best food? Mine is jam.' },
    replies: [
      { label: 'Anything I grew myself.', tone: 'kind', reply: { warm: "Doesn't it taste of something? The shop never tastes of all that weather.", gruff: 'Right answer.', lively: 'That is the best seasoning there is.', proper: 'Quite right. One appreciates a carrot more after an argument with it.' }, later: { line: 'Eaten anything from your own rows lately? You said it tastes better.' } },
      { label: 'Good bread and butter.', tone: 'kind', reply: { warm: 'You and everyone else in the valley. Get to Wren early.', gruff: 'Cannot better it. People try.', lively: 'With the crust! The END bit! Do you save the end bit?', proper: 'Simple things, done properly. I could not agree more.' }, later: { line: 'Did you get any of Wren\'s bread? You said you love it.' } },
      { label: 'Whatever is quickest.', tone: 'plain', reply: { warm: 'Oh, no. No, no. I am bringing you a pie, and I will watch you eat it.', gruff: 'That is not eating, that is fuelling. Sit down sometimes.', lively: 'I once ate a whole supper while running! I do not recommend soup.', proper: 'I am obliged to disapprove. A plate. A chair. Ten minutes. I insist.' }, later: { line: 'Sit down and eat properly today, {name}. You promised. Well, nearly.' } },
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

// Each neighbour's own question, asked by nobody else (keyed own_<id> in QUESTIONS). r(): a reply, as above.
const r = (label, tone, reply, line, when) => ({ label, tone, reply, later: when ? { line, when } : { line } });
const OWN = {
  ines: ['Would you keep bees, if I gave you a hive?', [
    r('I would love to.', 'kind', 'Then I will save you a swarm in the spring. Be gentle with them.', 'I have my eye on a swarm for you. A calm one.'),
    r('I am scared of stings.', 'plain', 'They only sting when you are frightened. So, yes, a problem.', 'Still scared of my bees? They asked after you. Well, they hummed.'),
    r('Bees are pests.', 'curt', 'Pests? Who do you think waters your flowers? Well. Pollinates.', 'My bees forgive you. I am still thinking about it.')]],
  bram: ['If I built you one thing for the farm, what would it be?', [
    r('A porch to sit on.', 'kind', 'A porch. Now that is a farmer thinking straight.', 'Still thinking about that porch of yours. I have sketched it twice.'),
    r('A bigger barn.', 'plain', 'Sensible. Dull, but sensible.', 'A bigger barn, you said. Bring me the timber and we will talk.'),
    r('I can build my own.', 'curt', 'Can you, now. Mind your thumbs.', 'Built anything yet? Your thumbs all still on?')]],
  odile: ['Do you know how to mend a net?', [
    r('Will you show me?', 'kind', 'Sit with me one dawn. Over, under, pull. That is all it is.', 'Over, under, pull. Have you been practising?', 'early'),
    r('I never learned.', 'plain', 'Few do now. Everything comes from the shop.', 'Bought another net from the shop? I can tell.'),
    r('Why bother? Buy a new one.', 'curt', 'And throw the old one away. Yes. That is how it goes now.', 'I mended twelve nets this week. Nobody threw one away.')]],
  tavi: ['Where in the valley do you walk to, when you have the time?', [
    r('The forest paths.', 'kind', 'I am mapping those now. Tell me if you find a path I missed.', 'Found any forest paths I have missed? I am nearly done with that sheet.'),
    r('Down to the mere.', 'kind', 'The mere shore changes every season. My maps never keep up.', 'The mere moved its shore again. My map is wrong already.'),
    r('I never have the time.', 'plain', 'Then I will draw it for you, and you can walk it on paper.', 'I drew you a little map of the valley. In your head, anyway. I will finish it.')]],
  wren: ['What should I get in that I do not stock?', [
    r('Better coffee.', 'kind', 'You and Hob both. I will ask the carrier.', 'The carrier says coffee is coming. Do not tell Hob.'),
    r('More seeds.', 'plain', 'More seeds. Always more seeds with you farmers.', 'More seeds in, like you asked. Do not say I never listen.'),
    r('Your shop has everything.', 'kind', 'Ha! Flattery gets you nothing. Well. A smile.', 'Everything, you said. I put a sign up. Not really.')]],
  corvin: ['Have you ever stood at a forge?', [
    r('No, but I would like to.', 'kind', 'Come by when the fire is low. I will show you a weld.', 'The fire is low on Sundays, if you still want that weld.'),
    r('Once. It was too hot.', 'plain', 'It is always too hot. That is the job.', 'Too hot for you? You get used to it. Or you do not.'),
    r('I would rather buy tools.', 'curt', 'Buy them from who, I wonder.', 'You bought those tools from me, you know. You just did not forge them.')]],
  hob: ['Would you come to a quiz night at the Lantern?', [
    r('Count me in.', 'kind', 'Grand. You can be on Wilmot\'s team. He knows everything.', 'Quiz night is still on. Wilmot is already gloating.'),
    r('Only if I can sit by the fire.', 'plain', 'The fire seat goes to the winners. Fair warning.', 'The fire seat is yours, if you ever win.'),
    r('Quizzes are dull.', 'curt', 'Dull! You have not seen Hester lose.', 'Hester lost at the quiz. You missed it. Not dull at all.')]],
  maren: ['Are you sleeping enough?', [
    r('Most nights.', 'kind', 'Most is good. All would be better.', 'Most nights, you said. You look like this was not one of them.', 'tired'),
    r('There is too much to do.', 'plain', 'There always is. The work will still be there after sleep.', 'Too much to do, still? Your eyes say so.', 'tired'),
    r('I am fine. Stop fussing.', 'curt', 'Fussing is my job. I will stop when you look well.', 'Fine, you said. Doctor\'s orders: go to bed.', 'tired')]],
  hale: ['Do you lock your door at night?', [
    r('Always.', 'kind', 'Good. The Hollow is closer than people think.', 'Locked your door last night? The Hollow was restless.'),
    r('I forget sometimes.', 'plain', 'Forget less. I mean that kindly.', 'Remember the door. I said it kindly, and I meant it.'),
    r('Nothing ever happens here.', 'curt', 'Nothing happens because some of us lock doors.', 'Nothing happens here, you said. I walked the Hollow edge all night.')]],
  lio: ['Is there a tune you would want me to learn?', [
    r('Something slow, for evenings.', 'kind', 'Slow, for evenings. I can do that. I will play it at dusk.', 'I learned an evening tune. I played it for you at dusk, by the fountain.'),
    r('Anything that makes people dance.', 'kind', 'Now you are talking! A jig, then.', 'I have the jig nearly down. Bring your dancing feet.'),
    r('Something quieter than usual.', 'curt', 'Oh. Right. Quieter. I can try.', 'I have been practising quietly. Can you even hear me?')]],
  pell: ['If you came to my class for a day, what would you teach the children?', [
    r('How to grow things.', 'kind', 'Oh, they would love that. Pip would plant everything.', 'The children planted beans in jars. Pip named all of his.'),
    r('How to fish.', 'kind', 'Patience and wet socks. A good lesson.', 'The children asked when the fishing lesson is. I said soon.'),
    r('I would not know what to say.', 'plain', 'Nobody does, the first day. You just start.', 'You would know what to say. Trust me, they just want stories.')]],
  juno: ['Do you write letters, back home?', [
    r('Now and then.', 'kind', 'Then I will carry them like they are glass.', 'Got any letters for me? I handle them like glass, as promised.'),
    r('I should, more.', 'plain', 'Everyone should, more. Paper is cheap.', 'Written that letter yet? Paper is cheap and I walk anyway.'),
    r('Nobody to write to.', 'plain', 'Then write to me. I will even answer.', 'You could write to me, you know. I am a reliable reader.')]],
  nell: ['What would you plant, if you had my little garden?', [
    r('Herbs, by the door.', 'kind', 'Good. Herbs by the door for the cook, roses for the neighbours.', 'My sage has come up thick. You should take some for your door.'),
    r('Vegetables. Every inch.', 'kind', 'A miner\'s answer. No waste.', 'Every inch, you said. I found two more inches. Planted them.'),
    r('Nothing. Too small.', 'curt', 'Small things are still things.', 'My small garden fed me all week. Just saying.')]],
  rook: ['Would you trust a boat I built?', [
    r('With my life.', 'kind', 'Ha! I will hold you to that, on a calm day.', 'There is a calm day coming. Your life and my boat, as you said.'),
    r('In shallow water.', 'plain', 'A cautious one. Good. The sea likes cautious ones.', 'Shallow water only, you said. I built a little skiff, just for that.'),
    r('I cannot swim.', 'plain', 'Then I will build it twice as well.', 'I built the next one twice as well. For a friend who cannot swim.')]],
  esme: ['Would you sit for a portrait one day?', [
    r('I would be honoured.', 'kind', 'Then hold still in your head, and I will find a day.', 'I have your portrait half done. From memory. Do not ask to see it.'),
    r('Only if I can see it first.', 'plain', 'Nobody sees it first. That is the rule.', 'You will see the portrait when it is finished. Not before.'),
    r('I hate being looked at.', 'curt', 'Then I will paint your farm instead. It looks at nobody.', 'I painted your farm, from the ridge. You are not in it. As you wanted.')]],
  kit: ['If I build a machine that waters crops by itself, will you test it?', [
    r('Yes! I will be your first.', 'kind', 'Brilliant. It only floods a little.', 'The watering machine works. Mostly. It is ready when you are.'),
    r('If it does not explode.', 'plain', 'It has not exploded in three days. Progress.', 'Four days now, no explosions. Want to test it?'),
    r('I will stick to my can.', 'curt', 'Fine. Your arms, not mine.', 'Still carrying that can about? My machine misses you.', 'early')]],
  garrow: ['Do you believe what they say about the old pike in the mere?', [
    r('Every word.', 'kind', 'Good. He is out there. Biggest thing in the valley.', 'Saw the old pike\'s wake this morning. Told you.'),
    r('I would have to see him.', 'plain', 'So would everyone. That is how he likes it.', 'Still need to see him? Bring a rod and some patience.', 'rod'),
    r('It is a fish story.', 'curt', 'All fish stories are true. That is the trouble.', 'A fish story, you said. The pike took my net yesterday. A story.')]],
  ysolde: ['What colour should my next mat be?', [
    r('Green, like the reeds.', 'kind', 'Reed green. Of course. Why did I not think of it.', 'The reed green mat is finished. It looks like the shore in summer.'),
    r('Red, for the door.', 'kind', 'A bold one. I will need berries.', 'The red mat took a whole basket of berries. Worth it.'),
    r('Whatever sells.', 'plain', 'Spoken like my brother. Ugh.', 'Whatever sells, you said. Ferran agreed. I was outnumbered.')]],
  ferran: ['Want to come out on the eel lines one dawn?', [
    r('Wake me up.', 'kind', 'I will knock at five. Do not hit me.', 'Up early! You would make an eel man yet.', 'early'),
    r('What time is dawn, exactly?', 'plain', 'Too early, that is the honest answer.', 'Up at dawn! You asked me what time that was. Now you know.', 'early'),
    r('Eels are disgusting.', 'curt', 'Eels pay my rent. They are beautiful.', 'An eel sold for a good price today. Disgusting, you said. Ha.')]],
  tamsin: ['Cows or chickens, if you could have only one?', [
    r('Cows. Steady, gentle.', 'kind', 'A cattle person. I knew I liked you.', 'Old Bess had her calf. Steady and gentle, like you said cows are.'),
    r('Chickens. Eggs every day.', 'plain', 'Eggs every day, noise every minute.', 'Your eggs every day. And their noise every minute. Still happy?'),
    r('Neither. Too much work.', 'curt', 'Everything is work. Animals give it back.', 'Too much work, you said. My cattle disagree.')]],
  aurel: ['Which old building in the valley would you save first?', [
    r('The old wing.', 'kind', 'That is mine. I will not let it fall.', 'Laid three courses on the old wing this week. Your pick, too.'),
    r('The bridges.', 'kind', 'Bridges hold the valley together. Good answer.', 'Mended the east bridge. For you, I suppose. You chose bridges.'),
    r('Knock them down, build new.', 'curt', 'New stone has no stories.', 'Knock them down, you said. I found a carving from two hundred years ago today.')]],
  bryn: ['Do you carry anything, in case you get hurt out there?', [
    r('Always. Bandages and food.', 'kind', 'Bless you. You are my favourite patient. Rarely a patient.', 'Still carrying bandages? Good. I can tell when people do not.'),
    r('Sometimes I forget.', 'plain', 'Forget once in the Hollow and you will not again.', 'Remembered something for the road today? Food, at least?', 'pick'),
    r('I do not get hurt.', 'curt', 'Everyone says that until they are on my table.', 'You do not get hurt, you said. You look worn through.', 'tired')]],
  pip: ['Do you think fish sleep?', [
    r('With their eyes open.', 'kind', 'With their eyes OPEN? That is the best thing I ever heard.', 'I told everyone fish sleep with their eyes open. Miss Pell said that is true!'),
    r('I do not know. Do they?', 'plain', 'I do not know either! We should find out.', 'I watched the pond for ages. One fish stopped. I think he was asleep.'),
    r('Fish are boring.', 'curt', 'They are NOT.', 'Fish are not boring. I drew one. Look. Well, imagine it.')]],
  aldous: ['What would you most like to see in the museum?', [
    r('Something old from the Hollow.', 'kind', 'Splendid. The deeper the older, you know.', 'A sherd came in from the Hollow. I thought of you at once.'),
    r('Something pretty.', 'plain', 'Pretty! History is not meant to be pretty. Well. Sometimes.', 'Something pretty, you said. I polished the geode case. Just for you.'),
    r('I never go in.', 'curt', 'Never! Oh, my heart.', 'The museum misses you. I say that as its curator, and its heart.')]],
  hester: ['Do you write down the weather, like I do?', [
    r('I will start, if you show me.', 'kind', 'A pupil! Date, sky, wind, and one word for how it felt.', 'Have you kept your weather notes? Date, sky, wind, one word.'),
    r('I just look out the window.', 'plain', 'And forget by the evening. Everyone does.', 'You just look out the window, you said. So what was it like last Tuesday?'),
    r('What for?', 'curt', 'So that the valley remembers. Someone must.', 'I wrote today down. Someone must, as I told you.')]],
  wilmot: ['Do you own a watch, out there?', [
    r('No. I go by the sun.', 'kind', 'The oldest clock there is. And the most honest.', 'Going by the sun still? It was right on time today.'),
    r('I would like one.', 'kind', 'I may have one in a drawer. Needs a spring.', 'Found that watch. It needs a spring and patience. I have both.'),
    r('Time is for town folk.', 'curt', 'Time is for everyone. It just does not ask.', 'Time is for town folk, you said. Yet here you are, early.', 'early')]],
  thorne: ['Do you ever climb up to the crags?', [
    r('When I need the quiet.', 'kind', 'Then we want the same thing. Come up. Say nothing.', 'You came up for the quiet? Good. I will say nothing.'),
    r('Not yet.', 'plain', 'The path is there when you are ready.', 'The crag path is dry today. If you are ready.'),
    r('Too far for me.', 'curt', 'Far from what, I wonder.', 'Too far, you said. It is the same distance down.')]],
  sabine: ['Where would you go, if you took the train tomorrow?', [
    r('Nowhere. I like it here.', 'kind', 'That is the best answer anyone has given me at this halt.', 'Still nowhere? Good. I like seeing you on the platform anyway.'),
    r('The coast.', 'plain', 'The coast line runs Tuesdays. I will save you a timetable.', 'I saved you a coast timetable. On the board, under the clock.'),
    r('Somewhere with people in it.', 'curt', 'Oh. We are people too, you know.', 'Plenty of people came through the halt today. Some even stayed.')]],
  emmet: ['Ever walked the line at night?', [
    r('No. Would you take me?', 'kind', 'Bring a lamp and good boots. The rails sing at night.', 'The rails were singing last night. You should hear it.', 'late'),
    r('It sounds dangerous.', 'plain', 'Only if you do not listen.', 'Listening is the whole trick. You would be all right.'),
    r('Why would anyone do that?', 'curt', 'So the trains come through in the morning. You are welcome.', 'The morning train came through on time. You are welcome, again.')]],
  lamp: ['Do you fear the dark, up there?', [
    r('A little. I keep a lamp.', 'kind', 'Wise. I will tell the dark you are a friend.', 'I told the dark you are a friend. It listened, mostly.', 'late'),
    r('Only what is in it.', 'plain', 'Then you understand it better than most.', 'What is in the dark sends its regards. Joking. I think.', 'late'),
    r('No. Should I?', 'curt', 'Not yet.', 'Not yet, I said. Still true. Mostly.', 'late')]],
};
for (const [id, [ask, replies]] of Object.entries(OWN)) QUESTIONS[`own_${id}`] = { who: [id], ask, replies };

// Follow-up to 134h: the six questions everyone asks, in each neighbour's own words, so no two people ask the same
// sentence. Merged into each question's `ask` (the `any` line stays as a fallback for anyone new).
const WORDS = {
  rain: {
    ines: 'My bees sulk indoors when it rains. Do you mind it, on the farm?',
    bram: 'Rain swells every door in the valley. Does it bother you out there?',
    tavi: 'Rain smudges my maps something awful. Do you mind it?',
    wren: 'Wet days, nobody comes in for flour. Do you mind the rain, farming?',
    corvin: 'Rain hisses on the forge roof. You mind it, out on your land?',
    hob: 'Rain fills my tables. Does it get you down, out on the farm?',
    maren: 'Wet feet and wet chests, that is my rainy season. Do you mind the rain?',
    hale: 'Rain makes the Hollow paths treacherous. How do you find it, farming?',
    lio: 'Rain or shine, I play. Do you mind the wet, out there?',
    pell: 'The children go wild indoors on wet days. Do you mind the rain yourself?',
    juno: 'Rain gets into the mailbag if I am not careful. Do you mind it?',
    nell: 'Down the mine you never knew it was raining. Do you mind it, up top?',
    rook: 'Rain tests every seam I caulk. Does it bother you on the farm?',
    esme: 'Rain runs my watercolours. Do you mind it, with your fields?',
    kit: 'Rain rusts everything I build. Do you hate it too?',
    garrow: 'Fish bite in the rain, folk do not. Does it bother you?',
    ferran: 'Rain is good for eels. Is it good for you, farming?',
    tamsin: 'The herd stands with its back to the rain. Do you mind it, out there?',
    aurel: 'Wet mortar never sets. Do you mind the rain on your land?',
    bryn: 'Rain means a queue of colds at the clinic. Do you mind it yourself?',
    pip: 'Do you like the rain? I like the rain. Do you?',
    aldous: 'Damp is the enemy of every old book I keep. Do you mind the rain?',
    hester: 'I measure every drop in my gauge. Do you mind the rain, farming?',
    wilmot: 'Damp makes the clock run slow. Do you mind the rain out there?',
    thorne: 'Up on the crag the rain comes sideways. Does it trouble you?',
    sabine: 'Trains run late in heavy rain. Does the wet trouble you on the farm?',
    emmet: 'Rain washes the ballast off my line. Do you mind it?',
    lamp: 'Rain runs down into my tunnels. Does it bother you, up in the light?',
  },
  season: {
    ines: 'The bees have their season. Which is yours?',
    bram: 'Every season has its timber. Which one do you like best?',
    odile: 'Each season the pond is a different place. Which do you like best?',
    tavi: 'Every season changes the paths I draw. Which is your favourite?',
    wren: 'I bake to the seasons. Which one do you like best?',
    corvin: 'Hot forge, cold forge, I know both. What is your season?',
    hob: 'I change the ale with the season. Which one do you drink to?',
    maren: 'Every season brings its own ailments. Which do you like best anyway?',
    hale: 'The Hollow is different every season. Which do you favour?',
    lio: 'Every season has its tune. Which is yours?',
    pell: 'The children are drawing the seasons today. Which one would you draw?',
    juno: 'I walk every road in every season. Which is your favourite?',
    nell: 'Down the pit there were no seasons. Which one do you like best?',
    rook: 'I launch boats in one season and mend them in another. Which do you like?',
    kit: 'If you could keep one season forever, which?',
    garrow: 'Every season, different fish. Which season is yours?',
    ysolde: 'I cut reeds by the season. Which one do you love?',
    ferran: 'Which season do you like best? Mine is whichever the eels run in.',
    tamsin: 'Calving, haying, wintering. Which season do you like?',
    aurel: 'Stone does not care for seasons, but I do. Which is yours?',
    bryn: 'If you could live one season all year, which would it be?',
    pip: 'What season is the best one? Tell me.',
    aldous: 'History has its eras, the year has its seasons. Which is yours?',
    wilmot: 'The clock does not know the season, but I do. Which do you like best?',
    thorne: 'The crag shows its seasons plainly. Which do you prefer?',
    sabine: 'The timetable changes with the seasons. Which one do you like?',
    emmet: 'Frost or heat, the rails feel it. Which season do you like best?',
    lamp: 'Seasons do not reach far down here. Which do you like, up there?',
  },
  mornings: {
    ines: 'The bees are up with the first light. Are you?',
    bram: 'I still wake at five, though I have no bench to go to. Are you an early bird?',
    odile: 'I am on the pond before dawn. Do you get up early?',
    tavi: 'The light is best for mapping just after sunrise. Are you up by then?',
    corvin: 'Forge is lit by six. When do you get up?',
    hob: 'I lock up at two and sleep till ten. Are you a morning person?',
    maren: 'A doctor\'s question: do you get up early, and do you sleep enough?',
    hale: 'The Hollow is quietest at dawn. Do you rise early?',
    lio: 'Musicians are not morning people. Are you?',
    pell: 'I ring the school bell at eight sharp. Are you up long before then?',
    nell: 'Forty years of the early shift. Do you rise early too?',
    rook: 'The tide waits for no one. Are you up early?',
    esme: 'The morning light is the kindest. Do you see much of it?',
    kit: 'Do you actually like mornings? Honestly?',
    garrow: 'Best fishing is at first light. Are you up for it?',
    ysolde: 'Dew on the reeds, that is my morning. Are you an early riser?',
    ferran: 'I check the traps before sunrise. Do you get up early?',
    tamsin: 'Cows want milking at dawn, every dawn. Are you up early?',
    aurel: 'I am on the scaffold at first light. Do you rise early?',
    bryn: 'The early shift at the clinic is mine. Are you an early riser?',
    pip: 'Do you get up when it is still dark? I tried once.',
    aldous: 'I open at ten, but I read from six. Are you an early riser?',
    hester: 'I take the first reading at six. Are you up that early?',
    wilmot: 'I wind the clock at seven exactly. Are you up before then?',
    thorne: 'I rise when the crag goes pink. Do you get up early?',
    sabine: 'The first train is at six. Are you awake for it?',
    emmet: 'I walk the line at dawn. Do you get up early?',
    lamp: 'I go to bed when you get up, I expect. Are you an early riser?',
  },
  farm: {
    ines: 'How is the farm? Any flowers for my bees?',
    odile: 'The pond is kind to me lately. Is the farm kind to you?',
    tavi: 'I have redrawn your farm three times now. How is it going out there?',
    wren: 'How is the farm? I have a shelf waiting for your crops.',
    corvin: 'Tools holding up, on that farm of yours? How is it going?',
    hob: 'How is the farm? You look like a farmer now, at least.',
    maren: 'How is farm life treating you? Your back especially.',
    hale: 'How is the farm coming along? The Lodge hears all sorts.',
    lio: 'How is the farm? I might write a song about it.',
    pell: 'The children ask about your farm. How is it going?',
    juno: 'I pass your farm most days. How is it treating you?',
    nell: 'How are your fields? Mine is only a garden, but I worry for it.',
    rook: 'Keeping that farm afloat? How is it going?',
    esme: 'Your farm is in half my sketches now. How is it treating you?',
    kit: 'Is the farm good? Do you need anything built?',
    garrow: 'How is the farm? Better than fishing, I bet.',
    ysolde: 'How is your land? Growing well?',
    ferran: 'How is the farm going? Honestly, not politely.',
    aurel: 'How is the old farm standing? Any walls I should look at?',
    bryn: 'How is the farm? Not working yourself into my clinic, I hope.',
    pip: 'Is your farm good? Do you have a pig?',
    aldous: 'Your farm has a long history. How is the newest chapter going?',
    hester: 'I note the valley\'s harvests. How is the farm doing?',
    wilmot: 'How is the farm ticking along?',
    thorne: 'I see your fields from the crag. How do they treat you?',
    sabine: 'How is the farm? You have the look of someone who stayed.',
    emmet: 'How is the farm going? Rough ground, that.',
    lamp: 'How does the farm treat you, up in the sun?',
  },
  before: {
    ines: 'I came from past the east road myself. Do you miss your old home?',
    bram: 'Do you miss the place you left? I never left, myself.',
    odile: 'Some mornings on the pond I think of home. Do you miss where you came from?',
    tavi: 'Is the place you came from on any map I could find? Do you miss it?',
    wren: 'Do you miss the shops where you lived before? Be honest, I will not be hurt.',
    corvin: 'You left a whole life to come here. Do you miss it?',
    maren: 'Homesickness is real, you know. Do you miss where you lived?',
    hale: 'Newcomers often miss their old roads. Do you?',
    lio: 'I have a song about leaving home. Do you miss yours?',
    pell: 'Do you miss the town you grew up in?',
    juno: 'I still carry letters from where you came from. Do you miss it?',
    nell: 'I miss the pit some days, odd as it sounds. Do you miss where you were?',
    rook: 'Do you miss your old harbour, wherever it was?',
    esme: 'I left a city to paint here. Do you miss where you were?',
    kit: 'Was it better where you lived before? Do you miss it?',
    garrow: 'Do you miss where you came from, or is the mere enough?',
    ysolde: 'Do you miss where you came from? Ferran and I never left.',
    ferran: 'What was it like before? Do you miss it?',
    tamsin: 'You ever miss your old life? Fewer cows in it, I expect.',
    aurel: 'Do you miss the place you lived? I miss the quarry where I learned.',
    bryn: 'Do you miss home? The old one, I mean.',
    pip: 'Where did you live before? Do you miss it?',
    aldous: 'Everyone has a history. Do you miss yours?',
    hester: 'Do you miss where you lived before the valley?',
    wilmot: 'Do you miss the old place? Time does odd things to missing.',
    thorne: 'I left everything for the crag. Do you miss what you left?',
    emmet: 'Mum says everyone off the train misses something. Do you miss home?',
    lamp: 'Do you miss where you were before? I hardly remember mine.',
  },
  food: {
    ines: 'Do you take honey on things? What do you like to eat?',
    bram: 'What do you eat, out there all day? Tell me it is proper food.',
    odile: 'I live on fish, mostly. What do you like to eat?',
    tavi: 'I forget to eat when I am mapping. What do you like, when you remember?',
    wren: 'I stock what folk ask for. What do you like to eat?',
    corvin: 'A smith eats like three men. What is your favourite food?',
    maren: 'As your doctor: what do you actually eat?',
    hale: 'Wardens eat on the move. What do you like to eat?',
    lio: 'I play for my supper. What is your favourite supper?',
    pell: 'We talked about favourite foods in class today. What is yours?',
    juno: 'I eat on the road. What do you like, when you sit down?',
    nell: 'A miner lives on pasties. What do you like to eat?',
    rook: 'What keeps you going? For me it is chowder.',
    esme: 'I paint fruit more than I eat it. What do you like?',
    kit: 'What do you eat? I mostly forget.',
    garrow: 'You eat what you catch, or what you grow? What do you like?',
    ysolde: 'What do you like to eat? I make a good reed tea, but that is not food.',
    ferran: 'Ever tried smoked eel? What do you like to eat?',
    tamsin: 'Beef, cheese, milk, I have it all. What do you like to eat?',
    aurel: 'A mason needs feeding. What do you like?',
    bryn: 'Are you eating enough? What do you like best?',
    aldous: 'What do you like to eat? I am researching old valley recipes.',
    hester: 'I write the valley\'s recipes in the almanac. What is your favourite?',
    wilmot: 'Same lunch every day at noon, me. What do you like to eat?',
    thorne: 'Mushrooms and roots, up on the crag. What do you eat?',
    sabine: 'The station tea is terrible. What do you like to eat?',
    emmet: 'What do you eat out there? I live on Mum\'s stew.',
    lamp: 'What do people eat up in the light these days?',
  },
};
for (const [q, words] of Object.entries(WORDS)) Object.assign(QUESTIONS[q].ask, words);

// What they notice about you, as a first sentence before what they meant to say. {item}: what you hold.
// Soaked, tired, early and late are said in each one's own manner (241: data/personality.js NOTED).
export const NOTICES = {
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

// 244: what a neighbour has said to you lately (systems/said.js): the last `keep` lines, each as a short number.
export const SAID = { keep: 30 };
// A saved record made sound (core/state.js merge).
export const cleanSaid = (v) => (Array.isArray(v) ? v.filter(Number.isInteger).slice(-SAID.keep) : []);

// A saved record made sound (core/state.js merge): known neighbours, questions and replies only.
export function cleanTalks(saved, ids) {
  const asked = {}, src = saved?.asked && typeof saved.asked === 'object' ? saved.asked : {};
  for (const id of ids) {
    const mine = {};
    for (const [q, r] of Object.entries(src[id] || {})) {
      if (QUESTIONS[q] && r && Number.isInteger(r.a) && QUESTIONS[q].replies[r.a]) mine[q] = { a: r.a, day: +r.day || 0, told: !!r.told };
    }
    if (Object.keys(mine).length) asked[id] = mine;
  }
  const w = saved?.wore || {};
  return { asked, wore: { outfit: w.outfit && typeof w.outfit === 'object' ? { ...w.outfit } : null, piece: CLOTHES[w.piece] ? w.piece : null, since: +w.since || 0, seen: Array.isArray(w.seen) ? w.seen.filter((x) => typeof x === 'string') : [] } };
}
