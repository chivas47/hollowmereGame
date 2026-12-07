// Roadmap 137a: neighbours notice your home. Only people who have been inside talk about the rooms: your spouse or
// roommate, who lives there, and the guests at your birthday dinner (data/birthday.js). Everyone else hears of a
// renovation from Bram, who did it, and of a finished furniture set from Juno, who carried the parcels
// (data/topics.js NEWS). No Stardew counterpart for the remarks; nothing here pays, costs or changes a number.

// How settled the farmhouse is: one for each piece of furniture placed in it, `reno` for each renovation, `decor` when
// the wallpaper or the floor is no longer the bare one. The highest tier whose min is reached.
export const HOME = {
  reno: 2, decor: 2,
  tiers: [{ id: 'fine', min: 20 }, { id: 'cosy', min: 6 }, { id: 'bare', min: 0 }],
  every: 3,   // a spouse talks about the house about one day in three; the day after a new piece, always
};

// A spouse or roommate on the house, in their own words, by tier.
export const SPOUSE_HOME = {
  ines: {
    bare: 'The house echoes when I hum. A rug would soak some of that up, you know.',
    cosy: 'It smells of honey and woodsmoke in here now. That is what a home smells like.',
    fine: 'I stood in the doorway this morning just to look at it all. We made this.',
  },
  odile: {
    bare: 'Four walls and a bed. I have slept in boats with more in them. We could fix that.',
    cosy: 'Everything in here has a place now. I like knowing where things are.',
    fine: 'I went looking for something to mend this morning. Nothing in this house needs it. That has never happened to me.',
  },
  tavi: {
    bare: 'I tried to draw a plan of the house. It took one line. Give me more to draw.',
    cosy: 'I drew the house last night and it needed a legend. That is a good sign.',
    fine: 'The plan of our house has more in it than my map of the old wing. I keep it on the wall.',
  },
  esme: {
    bare: 'The walls are a blank canvas. I mean that kindly. Mostly.',
    cosy: 'There is finally something in every corner I would want to paint.',
    fine: 'I have painted this room eleven times. It keeps getting better, and that is not me.',
  },
  rook: {
    bare: 'A sound hull with no fittings. Nobody would want to sail in it yet.',
    cosy: 'The place is fitted out now. Snug as a good cabin.',
    fine: 'I have built boats for rich folk. Not one of them had a cabin like this house.',
  },
  pell: {
    bare: 'If this house were a pupil, its report would say: promising, needs more effort.',
    cosy: 'I put my books on the shelf this morning and they looked as if they had always been there.',
    fine: 'When the children ask what a home looks like, I am going to describe this one.',
  },
  juno: {
    bare: 'I deliver to every house in the valley. Ours is the emptiest inside. We can change that.',
    cosy: 'I come in from the round and the house feels warm before I have lit a thing.',
    fine: 'Folk on my round ask what our place is like inside. I tell them they will have to get invited.',
  },
  corvin: {
    bare: 'Hm. Bare walls. Honest, at least. Could use a chair that is not the bed.',
    cosy: 'Hm. The place has some weight to it now. Good.',
    fine: 'Hm. I made you a ring. You made us this house. Fair trade.',
  },
  lamp: {
    bare: 'The rooms are wide and quiet. Like the sewer, but drier. I do not mind. You might.',
    cosy: 'You have filled the rooms. It is easier to be quiet in a full house.',
    fine: 'I lived under the town a long time. I did not know a house could feel like this.',
  },
};

// A spouse on a piece you placed in the farmhouse yesterday. {piece}: its name. One wording each (by their seed).
export const NEW_PIECE = [
  'I saw the new {piece}. It looks right where you put it.',
  'The {piece} you set out yesterday: I have already stopped by it twice.',
  'A {piece}, in our house. I noticed. I notice everything in here.',
  'That {piece} was a good choice. I would have said so if it was not.',
];

// The guest with the most hearts at your birthday dinner, looking round the house, by tier. One wording by their seed.
export const DINNER_HOME = {
  bare: [
    'The food was lovely. The house could use a few more things in it, though. I will say no more.',
    'You have so much room in here. Have you thought about filling some of it?',
  ],
  cosy: [
    'I do like what you have done with the place. It feels lived in.',
    'This is a proper home now. I could sit here all night.',
  ],
  fine: [
    'I have been in every house in the valley, and this is the one I will remember.',
    'Who did your rooms? Nobody? You did all this yourself?',
  ],
};
