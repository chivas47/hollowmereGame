// Dating (v51). Stardew by role: twelve of its villagers can be married; ours are these eight. A candidate's
// friendship stops at 8 hearts until you give them a bouquet (Stardew: 200g at Pierre's once someone reaches
// 8 hearts), which starts dating and opens hearts 9 and 10 and the 10-heart scene. What partners say: data/partnerTalk.js.
export const CANDIDATES = ['ines', 'odile', 'tavi', 'esme', 'rook', 'pell', 'juno', 'corvin'];
export const HEART_CAP = 800;     // points (8 hearts) for a candidate you are not dating
export const BOUQUET = { cost: 200, hearts: 8 };
export const JEALOUSY = 20;       // points each other partner loses when you give a gift to one of them
export const ROMANCE_ITEMS = { bouquet: { name: 'Bouquet', sell: 100 } };

// 244: the two questions that matter most, answered in their own words (systems/npcs.js giveBouquet, givePendant).
// yes, again (a second bouquet), early (not enough hearts yet), taken (462: you have promised yourself to somebody else); marry, notYet (hearts), noRoom (the farmhouse is too small).
export const ANSWERS = {
  ines: { yes: 'Oh. Clover, and the blue ones. You asked somebody what the bees like. Yes, {name}. I have been hoping, very quietly, for weeks.', again: 'More flowers? The bees will think that it is them you are courting. You have me already.', early: 'They are lovely. I am going red, look. Not yet. Let us get to know each other a little more first.',
    taken: 'Oh, no. No, you have told the bees about somebody else. So have I. Go home to them, {name}, and take the flowers.',
    marry: 'I told the bees this morning that you might ask. You have to tell them first, or they leave. They stayed. So do I. Yes.', notYet: 'It is the colour of heather honey. Oh, {name}. Slowly. The good honey is always slow. Ask me again.', noRoom: 'Yes! Yes. But where would I put my boots? There is hardly room in there for yours. Talk to Bram about the house.' },
  odile: { yes: 'Flowers. For me. ...I am not good at this. Yes. There, I have said it. Do not make me say it twice.', again: 'I said yes the first time. I meant it. I do not need reminding.', early: 'No. Not no for ever. No for now. Keep them in water.',
    taken: 'You are spoken for. I can read a knot. Take those to the one who tied it.',
    marry: 'I had a speech. In case. I have forgotten it. Yes. That was the end of it, anyway.', notYet: 'Put it away. Not because of you. The tide is not right. You will know when.', noRoom: 'Yes. But I have eleven nets and you have one room. Get Bram. Then ask when.' },
  tavi: { yes: 'I had this marked as "unlikely"! In PENCIL! Yes! Yes. I need to go and find some ink.', again: 'You have already discovered this one. It is on all the maps. Look, there is a flag.', early: 'Oh! I have not surveyed this at all. I need more measurements. Of us, I mean. That came out strangely.',
    taken: 'But that is already on the map! You and them, in ink! I could never rub out ink. They are lovely flowers, though.',
    marry: 'Yes. Yes! All those maps, and I never knew what the middle was for. It is for where you live. Yes!', notYet: 'It is beautiful, and I want to say yes, and I also want to get this one right. A little further on. Please.', noRoom: 'YES. Wait, I have measured your house. It is one room, {name}. My maps are bigger than that. Bram first?' },
  esme: { yes: 'You picked these for the colours. I can tell. That yellow next to that violet, nobody does that by accident. Yes. Of course, yes.', again: 'I am still painting the first ones. They will not sit still. You have your answer. It is a yes in oils.', early: 'I would only be saying yes to the flowers. Let me look at you a while longer.',
    taken: 'Oh, they are beautiful, and they are not mine. Put them where your eyes go when nobody is watching.',
    marry: 'Hold it up to the light. No, higher. That green, right there, is what I am going to remember. Yes. I will.', notYet: 'It is not finished, what we are. I never sign a thing before it is finished. Soon.', noRoom: 'Yes, my love. But I need a wall with north light and you have one with a stove against it. See Bram.' },
  rook: { yes: 'Well, I will be... Flowers. I have tar on my hands. I will hold them anyway. Yes. Aye. Yes.', again: 'I have still got the last lot. Hung up in the boatshed. You do not launch the same boat twice.', early: 'That is a kind thing. We are still in the shallows, though, you and me. Give it time to get deep.',
    taken: 'No. You gave your word to somebody, and I would think less of us both. Take them home. They will like the yellow ones.',
    marry: 'My father gave my mother one off this same beach. I never thought... Yes. I will come home to you. That is a promise, and I do not make them to anyone.', notYet: 'You do not launch before the paint is dry. It is close, mind. It is ever so close.', noRoom: 'Aye. Yes! But that is a dinghy of a house, and we need something with a cabin. Go and see Bram.' },
  pell: { yes: 'I have marked nine thousand essays, and I have not got a single word. Yes. That is the one. Yes.', again: 'You have already passed, {name}. Full marks. You do not have to sit it again.', early: 'They are beautiful. We are only on chapter two, you and I. I never skip ahead. Well. I never do it twice.',
    taken: 'I am going to pretend that you are practising for somebody. They will be very touched. Off you go.',
    marry: 'I would like it noted that I am crying at a complete sentence. Yes. I will marry you. Full stop.', notYet: 'Oh. No, let me finish the chapter first. I want to enjoy it. Ask me again when we get there.', noRoom: 'Yes! With all my heart. And with four hundred and twelve books. You see the problem. Could Bram build shelves? And walls?' },
  juno: { yes: 'I carry everybody else\'s flowers. Nobody has ever... are these addressed to ME? Yes! Signed for! Yes!', again: 'Delivered already! You cannot send the same thing twice. I mean, you can. I like it. But it is still yes.', early: 'Oh, wrong address! Not wrong wrong. Early. Like post that comes before the parcel. Hold on to them for me?',
    taken: 'Oh! Oh, no, this one is misdirected! I know exactly whose door that goes to, and so do you!',
    marry: 'I have been to every door in this valley, {name}, and yours is the only one I ever wanted to be on the inside of. YES.', notYet: 'Oh, I want to. Look at me, I am standing still! But let us walk a bit more of the round first.', noRoom: 'Yes yes yes! But two pairs of boots will not fit in that hall. I know, I have stood in it. Go and get Bram!' },
  corvin: { yes: 'Hm. ... Yes. Give me a minute. It is the smoke. Yes.', again: 'Had some. Pressed them. In the iron ledger. Do not tell people.', early: 'Not hot enough yet. You strike too early and it cracks. Wait.',
    taken: 'No. You have a promise on you. I know what those weigh. Keep it.',
    marry: 'I made a ring in spring. It has been in the drawer with the rivets. I did not know how to ask. So. Yes.', notYet: 'Good work, that. Whoever made it knew. Not yet. Few more heats. Then ask.', noRoom: 'Yes. But I have seen your hinges, and I have seen your house. Room for one and a half. Bram. Then us.' },
};
// Anyone else hands them back, in their own manner (data/personality.js).
export const NOT_FOR_ME = {
  bouquet: { warm: 'A bouquet? Oh, you sweet thing. No, these are for somebody you cannot stop thinking about. Go and find them.', gruff: 'Flowers. No. You want somebody else for that. Go on, before they wilt.',
    lively: 'For me? Ha! No no no. I mean, thank you! But no! Who are they REALLY for?', proper: 'I am very touched, and I must decline. I believe you know perfectly well who ought to have these.' },
  pendant: { warm: 'Oh, my dear. That is not a present, here. It is a question. I am not the one to ask.', gruff: 'Put that away. You know what it means here. It does not mean me.',
    lively: 'Whoa! That is a PROMISE pendant! You cannot go waving that at people!', proper: 'That has a very particular meaning in this valley. I think that you should keep it safe for the right person.' },
};

// v52: marriage. Stardew: the Mermaid's Pendant, 5,000g from the Old Mariner on the beach on rainy days, given to a
// partner at 10 hearts once the house has its first upgrade; the wedding follows three days later; a spouse can reach
// 14 hearts and each morning may do a chore (water the crops, feed the animals, fill the pet's bowl) or make breakfast.
export const PENDANT = { cost: 5000, hearts: 10, houseTier: 1, seller: { map: 'beach', x: 7, y: 15 } };
export const WEDDING_DAYS = 3;
export const SPOUSE_CAP = 1400;   // 14 hearts
export const CHORE_CHANCE = 0.4;  // a morning chore, one at random among those that apply
export const BREAKFASTS = ['friedegg', 'omelet', 'pancakes', 'hashbrown'];
export const MARRIAGE_ITEMS = { pendant: { name: 'Sea-glass pendant', sell: 2500 } };
export const BOATMAN = { name: 'The old boatman', look: { skin: '#c99a74', hair: '#d0d0d0', shirt: '#3f4a5a', pants: '#2b2f36', shoes: '#1a1a1a', beard: true, hat: '#2b2f36', band: '#c9b083' } };

// 462: what he says besides, when he has no second one for you (asked, or living with somebody) and, before you buy, when
// more than one person is hoping for it. {names}: the people you are seeing.
export const BOATMAN_SAYS = {
  offer: 'Looking for something that says forever? Sea glass, worn smooth by a hundred years of tide.',
  have: 'You have one on you. I can hear it. It only works if you give it to somebody.',
  asked: 'You have asked, and you have been answered. Nobody needs two of these. Go home and get dry.',
  home: 'You have somebody waiting at home with the lamp lit. I do not sell these twice.',
  several: '{names}, is it? The valley talks. Mind, now: this is for one. The day somebody says yes to it, the rest will be your friends again, and no more than friends.',
};

// 461: what is worn to the wedding (data/people.js looks, over their own face and hair; no apron, bag or hat for the day):
// the candidates', each in colours of their own, and the farmer's, a gown or a suit (systems/wedding.js wedWear).
const WED = { sleeves: '', shirtPattern: '', pantsPattern: '', accPattern: '', scarf: null, bag: null, umbrella: null, mittens: false };
const gown = (shirt, band, leaves = '#5ca436') => ({ ...WED, outfit: 'sundress', jacket: '', shirt, pants: shirt, hat: leaves, band, hatStyle: 'garland' });
const suit = (acc, pants, shirt = '#f7f1e3') => ({ ...WED, outfit: '', jacket: 'vest', acc, pants, shirt, hat: null });
export const WEDDING_WEAR = {
  ines: gown('#fbf0cf', '#e9b43a'), odile: suit('#2f5f66', '#26363c'), tavi: suit('#6b7f4a', '#4a4030'), esme: gown('#efe4f4', '#8a5a8a'),
  rook: suit('#2f4a66', '#26303c'), pell: gown('#f4f0e6', '#c0443a'), juno: gown('#dfe9f2', '#e9c46a'), corvin: suit('#4a3a34', '#26221f'),
  gown: gown('#f7f1e3', '#e2707a'), suit: suit('#3f4a5a', '#2b2f36'),   // yours
};

// v248: each candidate's own vow at the wedding (data/cutscenes.js wedding), from their heart scenes: Ines's
// ledger, Odile's nets, Tavi's maps, Esme's paintings, Rook's boat with your name on it, Pell's lessons, Juno's round,
// Corvin's ring. WEDDING_VOW is said by anyone without one.
export const WEDDING_VOW = 'I will. I have been keeping you for a while now, if I am honest.';
export const WEDDING_VOWS = {
  ines: 'I will. I wrote your name in my mother\'s ledger last spring. Ink does not come out.',
  odile: 'I will. I have mended a thousand knots. This is the first one I ever meant to keep tied.',
  tavi: 'I will. Every map I draw from now on has the same place at the middle of it.',
  esme: 'I will. I stopped painting you alone. I am not going to start again.',
  rook: 'I will. I put your name on a hull. In my trade that is a promise, and I keep those.',
  pell: 'I will. It is the only question I have ever been sure of the answer to.',
  juno: 'I will. I asked for the short round. The one that ends at your door.',
  corvin: 'I will. I made the ring a long time ago. It just took me this long to finish.',
};
