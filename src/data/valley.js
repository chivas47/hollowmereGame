// Roadmap 143: the valley remembers. Milestones you reach stay in the save (G.S.valley.got, id -> the day) and the
// neighbours talk of them: the day after (news, before yesterday's other news), and now and then for good (memory,
// once a week has passed). A beaten guardian is also carved in stone by Aurel, the stonemason, and left in your kit the
// next morning as a statue to place (Nuno, December 2026). No Stardew counterpart by number: Stardew keeps event flags
// and letters. Money thresholds are our achievements' (Stardew's money achievements). Titles in the journal give nothing
// (137j: achievements give no reward). Plain words, our own (PROJECT_INSTRUCTIONS rules 1 and 8).
//
// Each milestone: title (the journal), test(f) on the facts systems/valley.js gathers, news and memory (lists of
// wordings, a neighbour always uses the same one), by: a neighbour's own words { id: { news, memory } }, and skip:
// who never says it ('spouse': your spouse, about your own wedding). {boss}, {spouse}, {child}, {skill} fill in.
import { MONSTERS } from './monsters.js';

export const VALLEY = {
  memoryAfter: 7,      // days before a milestone becomes something people remember rather than news
  memoryChance: 1 / 6, // on a day with nothing more pressing, how often a neighbour brings one up
  champion: 3,
  errands: 5,          // 145: special orders done for 'The valley's right hand'         // festival top prizes for the champion's title (counted from this version on)
  neglectDay: 113,     // the first day of year two: an untouched old wing starts to be noticed
  neglectChance: 1 / 4,
  neglectWho: ['aurel', 'bram', 'hester', 'wilmot', 'pell'],   // the ones who care most about the town hall
};

// The guardians, in data/monsters.js order: every creature with `boss`.
export const BOSSES = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss);
const short = (k) => MONSTERS[k].name.replace(/^The /, '');

// The statue Aurel carves of each: a decoration (data/crafting.js PLACEABLES), never sold or crafted.
export const statueKey = (k) => `statue_${k}`;
export const STATUES = Object.fromEntries(BOSSES.map((k) => [statueKey(k), {
  boss: k, name: `${short(k)} statue`, short: 'Statue',
  blurb: `${MONSTERS[k].name}, carved in stone by Aurel after you beat it. It looks less fierce on a plinth.`,
}]));
export const CARVED = {
  one: (name) => `Aurel has carved a statue of ${name} for you. It is waiting in your kit.`,
  many: (n) => `Aurel has carved ${n} statues of the guardians you have beaten. They are waiting in your kit.`,
};

const BOSS_NEWS = ['They say you beat {boss} yesterday. I slept better for hearing it.', 'Is it true about {boss}? The whole square is saying so.',
  'Word is {boss} is gone. I hope you came home with all your fingers.', 'You beat {boss}! I did not believe it until Hale said so.'];
const BOSS_MEMORY = ['I still think about you going down after {boss}. Rather you than me.', 'People still talk about {boss}. Well, about you beating it.',
  'Whenever someone mentions {boss}, someone else mentions you.'];
const BOSS_BY = {
  hale: { news: 'You put {boss} down. The Lodge has wanted that for longer than I have kept it.', memory: '{boss} is a page in the Lodge book now. Your name is on it.' },
  kit: { news: 'Did {boss} really have teeth this big? Tell me everything. Leave nothing out.', memory: 'I told Pip about you and {boss} again. It gets bigger every time I tell it.' },
  pip: { news: 'Kit says you beat {boss}. Were you scared? I would not be scared. A bit scared.', memory: 'When I am big I will fight {boss} too. You will have to show me where it was.' },
  aurel: { news: 'I hear you beat {boss}. Let me know how it looked. I have a block of stone that wants to be it.', memory: 'Your statue of {boss} came out well. I still think the left eye is wrong.' },
};

export const MILESTONES = [
  ...BOSSES.map((k) => ({
    id: `boss_${k}`, boss: k, title: `Bane of ${MONSTERS[k].name.replace(/^The /, 'the ')}`,
    test: (f) => (f.slain[k] || 0) > 0, news: BOSS_NEWS, memory: BOSS_MEMORY, by: BOSS_BY,
  })),
  { id: 'rich', title: 'Landholder', test: (f) => f.earned >= 250000,
    news: ['They say your farm has made a quarter of a million. I do not even know what that looks like.', 'You are doing well for yourself, I hear. Very well.'],
    memory: ['Your farm keeps half the valley in work now. Nobody says it, so I am saying it.', 'Remember when your farm was all weeds? I do. Look at it now.'],
    by: { bram: { news: 'Your fields have paid for themselves twice over, I hear. I knew that soil was good.', memory: 'I have watched that farm come back from weeds. Best thing I have seen in years.' } } },
  { id: 'wealthy', title: 'Gold in the soil', test: (f) => f.earned >= 1000000,
    news: ['A million, they say! From that patch of weeds. Do not forget us little people.', 'A whole million? Juno says the shipping cart needs new springs.'],
    memory: ['People come from the city to ask about your farm now. I tell them to buy seeds and be patient.', 'You could buy the whole valley, and you still say good morning. I like that.'],
    by: { juno: { news: 'A million gold out of your bin. My cart has never been so tired.', memory: 'I have carried more of your crates than anyone alive. I should get a medal.' } } },
  { id: 'museum_half', title: 'Friend of the museum', test: (f) => f.donated * 2 >= f.museumAll,
    news: ['Half the museum\'s cases are full, and most of it from you. Aldous is beside himself.', 'Word is the museum is half full now. That is your doing.'],
    memory: ['I took my nephew to the museum. Half the labels say who found it. Most of them say you.', 'The museum has a crowd on wet days now. That never used to happen.'],
    by: { aldous: { news: 'Half the cases are full. Half! I have had to write new labels until midnight.', memory: 'Visitors stop at your finds first. I have stopped pretending not to notice.' } } },
  { id: 'museum_all', title: 'Keeper of the valley\'s past', test: (f) => f.museumAll > 0 && f.donated >= f.museumAll,
    news: ['Every case in the museum is full. Every one! Aldous cried, I am told.', 'You finished the museum. Nobody thought it could be done.'],
    memory: ['The museum is full because of you. I still cannot quite believe it.', 'When people ask what the valley is like, I send them to the museum. You built half of it.'],
    by: { aldous: { news: 'The last case. I have nothing left to label, and I have never been happier.', memory: 'Every piece in that museum, I can tell you where you found it. I like to.' } } },
  { id: 'champion', title: 'Festival champion', test: (f) => f.wins >= VALLEY.champion,
    news: ['Another top prize! The judges may as well hand them to you at the gate.', 'That is three festivals you have won now. People are starting to keep count.'],
    memory: ['When you walk into a festival, the rest of us check our entries again.', 'Three prizes and counting. Leave something for the rest of us.'],
    by: { ferran: { news: 'Three wins. I want a rematch at every one of them.', memory: 'One of these years I will beat you at a festival. Not this year, probably.' } } },
  // 145: special orders done (any, counted since v61). Five is a season's worth, taking one a week.
  { id: 'errands', title: 'The valley\'s right hand', test: (f) => f.orders >= VALLEY.errands,
    news: ['Five orders off the board, and every one done. The board will miss the paper.', 'That is five special orders now. People have started writing them with you in mind.'],
    memory: ['If something needs doing in the valley, people say to put it on the board and wait for you.', 'Half the things in the Lantern came off the quest board through your hands.'],
    by: { hob: { news: 'Five orders done. I have started writing mine bigger so you notice them first.', memory: 'I keep a pencil by the board now, for the orders I write with you in mind.' } } },
  { id: 'wed', title: 'Married in the valley', skip: 'spouse', test: (f) => !!f.spouse,
    news: null,   // the wedding itself is yesterday's news already (data/topics.js NEWS.wed)
    memory: ['You and {spouse} still look at each other like it was yesterday.', 'How is {spouse}? Silly question. Happy, I can tell from here.',
      '{spouse} hums on the way to the shop now. I wonder whose fault that is.'] },
  { id: 'parent', title: 'A family on the farm', test: (f) => f.children > 0,
    news: ['A baby on the farm! Congratulations. Sleep while you can.', 'I heard about the little one. The valley just got a little bigger.'],
    memory: ['How is little {child}? Growing like a weed, I bet.', 'Give {child} a squeeze from me.', 'Bring {child} to the square some time. Everyone wants a look.'],
    by: { pip: { news: 'Is the baby small? Can it play yet? When can it play?', memory: 'When {child} is big I will show them where the frogs are. I know all the frogs.' },
      maren: { news: 'Mother and baby both well, I hope. Come and see me if anything worries you. Anything.', memory: 'Bring {child} in for a look over some time. Just to be sure. I like to be sure.' } } },
  { id: 'restored', title: 'Restorer of the old wing', test: (f) => f.restored && !f.rival,
    news: ['The old wing is finished. I walked through it twice just to be sure.', 'The coach road is open again, they say, and it is all thanks to you.'],
    memory: ['I walk past the old wing every morning and think of you. In a good way.', 'People who left the valley are coming back to visit. They all ask about the wing.'],
    by: { aurel: { news: 'Every room in the wing, done. I have mended a lot of walls. None I was gladder to finish.', memory: 'The wing still stands true. I check it every month. It does not need it.' },
      hester: { news: 'I danced in that hall when I was young. Now I can again. Thank you.', memory: 'Wilmot and I sat in the old wing for an hour. We did not say much. We did not need to.' } } },
  { id: 'rival', title: 'Sold the old wing', test: (f) => f.rival,
    news: ['So the company fixed the wing. It is very clean. It does not feel like ours.', 'The wing is done, I hear. Paid for, not mended.'],
    memory: ['The wing has a company sign on it now. I try not to look at it.', 'It works, the wing. It just is not the valley\'s any more.'],
    by: { aurel: { news: 'They brought in their own masons. Nobody asked me. It is straight enough, I suppose.', memory: 'I walk the long way round so I do not pass that wing.' } } },
  { id: 'master', title: 'Master of a craft', test: (f) => f.skills10 > 0,
    news: ['They say nobody in the valley knows {skill} the way you do now.', 'You have mastered {skill}, I hear. That takes years for most people.'],
    memory: ['When someone asks me about {skill}, I send them to you.', 'Your {skill} is the talk of the valley still.'] },
];

// What the people who care say when the old wing is still untouched in year two (systems/valley.js neglected).
export const NEGLECT = {
  aurel: 'The old wing still has the same cracks it had last year. I keep waiting for someone to start.',
  bram: 'Nobody has touched the old wing. I could help, if someone gave me a reason.',
  hester: 'I used to dance in the old wing. Now the pigeons do.',
  wilmot: 'The clock in the old wing stopped years ago. Nobody seems in a hurry to start it again.',
  pell: 'I tell the children the old wing will be fixed one day. They have started asking which day.',
};
