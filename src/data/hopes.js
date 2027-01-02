// Roadmap 209: the valley's hopes: the big things a farm can bring back, what each one opens, and Tavi's map scene that
// shows them and asks which you want (systems/hopes.js). Not a checklist: you pick one to aim for, or none.
// short: its name on the HUD's Goal line. gives: what it opens, said before you pay for it. parts and progress are read from the save in systems/hopes.js.
// covers: steps of the story (data/journal.js STORY) the hope stands in for in the journal's list, so nothing shows twice.
import { CAVERN } from './cavern.js';

export const HOPES_DAY = 8;   // the first morning Tavi can come: the first week is over

export const HOPES = [
  { id: 'wing', name: 'Bring the old wing back', short: 'The old wing', map: 'town', covers: ['room', 'wing'],
    gives: 'The coach to the Dunes and the picture house. On the way, single rooms open the quarry bridge and free mine carts.',
    where: 'Town hall, 9 am to 5 pm: ask for the old wing.',
    pick: 'The boarded windows in town',
    answer: 'Then start at the town hall, nine to five, and ask for the old wing. Some of those baskets want nothing fancier than a turnip.' },
  { id: 'boat', name: 'Mend Rook\'s boat', short: 'Rook\'s boat', map: 'beach', covers: ['boat'],
    gives: 'The island past the bay: a second field where any crop grows in any season, a jungle to explore, and a mountain to climb.',
    where: 'The pier on Saltreach Beach, south of the village.',
    pick: 'The boat that never sails',
    answer: 'That is the long road, and a good one. Get yourself a copper axe first: the big stumps are where the hardwood is. The rest is written in your journal.' },
  { id: 'deep', name: 'Open the sealed door', short: 'The sealed door', map: 'wilds', covers: ['deep'],
    gives: `The Sunken Cavern, a second mine under the Hollow, with gold and umbrite in its walls.`,
    where: 'The cave in the Ashgrove Wilds, east of the farm.',
    pick: 'The door under the Hollow',
    answer: 'Floor by floor, then. Every fifth floor keeps your place, so come up when you are hurt and go again. Take food.' },
  { id: 'greenhouse', name: 'Raise the old greenhouse', short: 'The greenhouse', map: 'farm', covers: [],
    gives: 'Any crop, any season, even in the snow.',
    where: 'Order it from Bram at the workbench by your house.',
    pick: 'The greenhouse with no glass',
    answer: 'Bram still has the drawings. It is only gold that is missing. Well. A lot of gold.' },
];
export const HOPES_LATER = { pick: 'No hurry. I like it here.', answer: 'Good. A map is no use to somebody in a hurry. The pencil marks are in your journal when you want them.' };

// Where each thing the boat needs comes from (data/island.js BOAT.repair).
export const BOAT_FROM = {
  hardwood: 'Large stumps, with a copper axe or better.',
  umbritebar: 'Smelt umbrite from the Sunken Cavern, below the Hollow. The trader in the Dunes swaps gold bars for them on Fridays.',
  stormcell: 'A lightning rod on the farm catches one when a storm strikes.',
};
export const DOOR_FLOOR = CAVERN.doorFloor;

const say = (text) => ({ do: 'say', who: 'tavi', text });
const cut = (map, x, y, cam) => [{ do: 'fade', to: 1, secs: 0.5 }, { do: 'goto', map, x, y, unseen: true }, { do: 'cam', x: cam[0], y: cam[1] }, { do: 'bars', on: false }, { do: 'fade', to: 0, secs: 0.7 }, { do: 'wait', secs: 1.3 }];   // no bars and a moment of quiet: the words would cover what is shown
const pan = (x, y, secs = 2.6) => ({ do: 'pan', x, y, secs });

// What Tavi shows for each hope: the broken thing, then the place behind it (unseen: you are not there, and the visit
// finds nothing on your map: systems/cutscene.js, systems/journal.js).
const SHOWN = {
  wing: [
    ...cut('town', 10, 8, [10, 5]),
    say('The town hall. See the boards on the windows? That is the old wing. When it shut, everything it paid for shut with it.'),
    ...cut('desert', 10, 8, [5, 6]), pan(15, 6),
    say('This, for one. The Dunes. There used to be a coach every morning. Mend the wing and there will be again.'),
  ],
  boat: [
    ...cut('beach', 8, 7, [6, 10]),
    say('Rook\'s boat. She has been tied to that pier as long as I have been drawing it.'),
    ...cut('island', 11, 10, [11, 11]), pan(11, 5),
    say('And this is where she used to go. An island where things grow all year, winter too. I have only ever drawn its outline.'),
  ],
  deep: [
    ...cut('wilds', 9, 5, [9, 4]),
    say(`And the Hollow. ${DOOR_FLOOR} floors down there is a door, sealed shut. Nell has put her hand on it. Nobody I know has seen the other side.`),
  ],
};

const farm = [{ do: 'fade', to: 1, secs: 0.5 }, { do: 'bars', on: true }, { do: 'goto', map: 'farm', x: 3, y: 4, dir: 'right' }, { do: 'actor', id: 'tavi', x: 5, y: 4, dir: 'left' }, { do: 'fade', to: 0, secs: 0.7 }];
const ask = (text, options) => [say(text), { do: 'choice', options }];

// The scene for the hopes still open. first: the tour; else a short visit the morning after one came true (done: its name).
export function hopesScene(open, options, done = null) {
  const start = [{ do: 'fade', to: 1, secs: 0 }, { do: 'bars', on: true }, ...farm.slice(1)];
  const steps = done ? [
    ...start,
    say(`I inked it in last night. "${done}." That part of the map is real now, {name}, and you did that.`),
    ...ask('These are still in pencil. Which one do you keep thinking about?', options),
  ] : [
    ...start,
    say('{name}! Good, you are up. I have wanted to show you this. It is my map of the valley.'),
    say('Everything in ink, you can walk to. The pencil is what the valley used to have, before it all stopped.'),
    ...open.flatMap((h) => SHOWN[h.id] || []),
    ...farm,
    ...ask('Any one of them could go back in ink. It would take somebody stubborn. Which one do you keep thinking about?', options),
  ];
  return { name: 'The pencil marks', mood: 'warm', steps: [...steps, { do: 'fade', to: 1, secs: 0.6 }] };
}
