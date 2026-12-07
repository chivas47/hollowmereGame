// v152: what the neighbours talk about besides themselves (systems/topics.js picks one). Lines about each other,
// the season turning, snow, birthdays and the festival tomorrow (which uses the festival's own intro, so the advice
// always matches the rules). Plain words, our own (PROJECT_INSTRUCTIONS rule 1 and 8).

// About a friend (data/friends.js), keyed speaker then friend. Said on about one day in three.
export const ABOUT = {
  ines: { nell: 'Nell sent me home with seedlings again, and went home with a jar of honey. We call it trade.', tamsin: 'Tamsin left a fleece on my gatepost. The bees have taken against it.' },
  nell: { ines: 'Ines came round last night. We talked about bees for an hour and the weather for two.' },
  odile: { esme: 'Esme painted my boat. It looks better in the painting. Do not tell the boat.' },
  esme: { odile: 'Odile knows the name of every rock on the shore. I am painting them in order.', ysolde: 'Ysolde will not weave my green. I will not paint her ochre. We are both right.' },
  tavi: { kit: 'Kit wants a bridge on my map where there is no bridge. "Yet," Kit says.', aldous: 'Aldous wants a cross on my map for every bone anyone ever found. The map is mostly crosses now.' },
  kit: { tavi: 'Tavi says my go-cart cannot go on the map because it moves. That is the whole point of it.', ferran: 'Ferran says he let me win. He did not let me win.', pip: 'Pip broke the cart again. Good. Now I know where it was weak.', emmet: 'Emmet found a coupling hook on the line. We have plans for it. Big plans.' },
  hale: { aldous: 'Aldous came to the lodge with a bone yesterday. Claimed it was older than the Hollow. It was a cow.', thorne: 'Thorne came down to the lodge. Sat by the fire. Left. Best afternoon this month.' },
  aldous: { hale: 'Hale thinks the Hollow is ancient. I have a drawer of evidence to the contrary. He has never opened it.', tavi: 'Tavi has drawn me a map of every find in the valley. I have framed it in the gallery.' },
  hester: { pell: 'Pell has my old chalk box. I can tell when it has been a hard day; the chalk is all in little pieces.' },
  wilmot: { corvin: 'Corvin made me a mainspring this week. I told him it was good. I have never seen a man look so worried.' },
  thorne: { hale: 'Hale keeps a chair by his fire for me. I have never asked him to. That is why I go.' },
  sabine: { juno: 'Juno brought the post and a story about Hob I am not allowed to repeat. I will repeat it.' },
  emmet: { kit: 'Kit says the rail cart will go faster downhill. I said there are no hills on a railway. Kit said not yet.' },
  // v167 (roadmap 75k): the newest neighbours and their friends.
  bram: { tamsin: 'I knocked on Tamsin\'s barn beams. Still sound. I built it well, if I say so myself, and I do.' },
  corvin: { aurel: 'Aurel brought his chisels in to sharpen. He talks about stone the way I talk about iron. Rarely.', wilmot: 'Wilmot looked at my springs again. Said they were nearly as good as his. That is the nicest thing he has ever said.' },
  maren: { bryn: 'Bryn hid my bag again. I found it. She hid it better. I went home.' },
  garrow: { rook: 'Rook builds a good hull. I will not be the one to tell him.' },
  ysolde: { esme: 'Esme wants the mat in a green I have no reeds for. So I am dyeing reeds now.' },
  ferran: { kit: 'Kit wants a rematch. Kit always wants a rematch.' },
  tamsin: { ines: 'Ines left a jar of honey on my gatepost. I left a fleece on hers.', bram: 'Bram knocked on my barn beams again. Still sound, he says. He always sounds surprised.' },
  aurel: { corvin: 'Corvin and I had lunch. We said maybe six words. Good lunch.' },
  bryn: { maren: 'Maren has worked every day this season. I have started hiding her bag at five.' },
  pip: { kit: 'Kit is making me a boat. It is going to go on the mere. Garrow said maybe.' },
  wren: { rook: 'Rook buys more blue paint than the rest of the valley together. I have stopped asking.' },
  rook: { wren: 'Wren keeps the good brushes back for me and pretends it is an accident. I pretend to believe it.', garrow: 'Garrow says my keel is too shallow. Garrow has been saying that for twenty years.' },
  pell: { juno: 'Juno knows who wrote to whom before the letter lands. I know who cannot spell. Between us, nothing gets past.', hester: 'Hester sat in on my lesson again. She corrected my spelling on the board. Gently. Twice.' },
  juno: { pell: 'Pell marked my handwriting on the school post today. A seven. I will take it.', sabine: 'Sabine says the train is coming this week. She has said that every week since I started.' },
};
export const ABOUT_CHANCE = 1 / 3;

// The first day of each season.
export const SEASON_START = {
  Spring: 'First day of spring. Everything smells of mud, and it is wonderful.',
  Summer: 'First day of summer. Drink water, wear a hat, and do not argue with me about either.',
  Autumn: 'First day of autumn. The light goes gold and everybody suddenly has too much to do.',
  Winter: 'First day of winter. Stack your wood, check your roof, and come to the Lantern when it gets dark.',
};

export const SNOW = [
  'Snow. The whole valley goes quiet. I like it for about a day.',
  'Mind the path by the fountain in the snow. Half the village has sat down on it this week.',
];

// Birthdays. {name}: whose; {loved}: something they love (only a friend of theirs gives that away).
export const BIRTHDAY = {
  mine: ['It is my birthday today. I am not making a fuss. You can, though.', 'Today is my birthday. Do not sing. Well. Maybe a little.'],
  // v295: several wordings each, one per neighbour, so the whole valley does not say the same sentence.
  friend: ['It is {name}\'s birthday today. Between us, a {loved} would make their year.', '{name}\'s birthday! I happen to know they would light up for a {loved}.',
    'Do not tell {name} I told you, but it is their birthday, and a {loved} would be perfect.', 'It is {name}\'s birthday. I always give a {loved}. You could too.'],
  other: ['It is {name}\'s birthday today. Have you got them something?', '{name} turns another year older today. Go and say something nice.',
    'Did you know it is {name}\'s birthday? Somebody should make a fuss.', 'Birthday today: {name}. I hope someone remembers.', 'It is {name}\'s birthday. I am taking them a cake. Well. Half a cake.'],
};

// The festival tomorrow: its name and intro (data/festivals.js) follow.
export const EVE = 'The {name} is tomorrow. {intro}';

// v153: what you did yesterday (systems/news.js). Most notable first; the quieter ones are only mentioned by
// some (NEWS.chance of them, a different few each day), so the whole valley does not say the same thing.
// {festival}: its name; {n}: how many; {name}: who you helped; {skill}: which skill.
export const NEWS = {
  bigShip: 1500,   // gold shipped in one night that people notice (Stardew's scale: a good early summer day)
  chance: 1 / 2,
  // v295: each a list of wordings; a neighbour always uses the same one, and neighbours side by side differ.
  wed: ['The wedding yesterday! I have not cried like that since the last one.', 'What a day yesterday. The square still has petals in every corner.',
    'I danced at your wedding till my feet gave out. Worth it.', 'Yesterday was lovely. I hope you two are very happy.', 'Still thinking about the wedding. The vows got me. They always do.'],
  won: ['First prize at the {festival} yesterday! The whole square is still talking about it.', 'You won at the {festival}! I knew you would. Well, I hoped.',
    'Congratulations on the {festival}. The judges have taste, for once.', 'A prize at the {festival}. Do not let it go to your head. Let it go a little.'],
  helpedMe: ['Thank you again for yesterday. You did not have to, and you did.', 'About yesterday: thank you. I mean it.', 'You helped me out yesterday. I will not forget it.'],
  donated: {
    one: ['Word is you gave something to the museum yesterday. The curator has not stopped smiling.', 'Aldous was humming this morning. I hear you brought him a find.', 'Another case filled at the museum, I hear. Good of you.'],
    many: ['Word is you gave {n} things to the museum yesterday. The curator is beside themselves.', '{n} finds for the museum in one day! Aldous will need more cases.', 'I hear Aldous got {n} new things for the museum yesterday. He will be labelling for a week.'],
  },
  helpedFriend: ['{name} told me you helped out yesterday. That was kind of you.', 'You helped {name} yesterday. They have not stopped saying so.', '{name} says you were a great help. Thank you, from me too.'],
  shipped: ['Juno says your shipping bin was full to the lid last night. Good harvest?', 'Heard the shipping cart groaned at your bin last night. Busy farm.', 'Your bin was overflowing, they say. Somebody is working hard.'],
  // 137a: your house. Bram did the work, so he always says so; Juno carried the catalogue's parcels. Others heard it from them.
  // {reno}: the renovation or the farmhouse's new tier; {set}: the furniture set made whole.
  renovated: {
    bram: 'Your {reno} came out well yesterday, if I say so myself. And I do.',
    others: ['Bram says he finished your {reno} yesterday. He is very proud of it.', 'I hear your {reno} is done. Bram will not stop talking about it.',
      'Bram was hammering at your place all day yesterday, I hear. Your {reno}, was it?'],
  },
  set: {
    juno: 'That was the last parcel of your {set} set yesterday. My back is glad.',
    others: ['Juno says she carried a whole {set} set to your door. You must have room for it.', 'Word from Juno is your {set} set is complete. Very grand.',
      'Juno told me about all those parcels. A whole {set} set, she reckons.'],
  },
  skill: ['Getting good at {skill}, I hear. It shows.', 'People say you are coming on at {skill}. Good for you.', 'Your {skill} is improving. Even I have heard.'],
};
