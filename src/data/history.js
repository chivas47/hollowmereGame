// Roadmap 144: the history behind the artifacts. Every museum artifact (data/museum.js) has a line of its story, shown in
// the Journal once donated; the fifteen fall into four eras, and the donation that completes an era plays Aldous's scene
// for it at the museum (an era already complete on an older farm plays on the next visit). The last era settles the old
// argument between Hale and Aldous: the Hollow is a natural cave far older than people (Hale), and the valley's first
// people dug its upper floors as a sun shrine (Aldous's evidence). Nuno (December 2026): four eras, both were right.
// No Stardew counterpart by number: no gold, items or energy. Plain words, our own (PROJECT_INSTRUCTIONS rules 1 and 8).

// What each artifact tells, in the Journal once it is in the museum.
export const LORE = {
  coilfossil: 'A shell coiled like a snail\'s, from when the valley floor was the bottom of a warm sea.',
  fernfossil: 'A fern pressed into stone. The valley was a swamp once, long after the sea and long before anyone.',
  hornedskull: 'A beast with three horns that drank at the marsh edge. Nothing like it has walked here since.',
  elderegg: 'An egg turned to stone in its nest. Aldous will not say what laid it. He is not sure himself.',
  flintpoint: 'Chipped from flint that is not from here. The first people walked a long way to reach the mere.',
  claysherd: 'A piece of a cooking pot, with a thumbprint pressed into the rim by whoever made it.',
  bonewhistle: 'A whistle carved from a bird\'s bone. Blown softly it still sounds like a heron.',
  strawdoll: 'A doll of plaited straw, made at harvest and kept all winter. The village still makes them, without knowing why.',
  seaglass: 'Glass worn smooth by the sea. There was a harbour here once, and ships came up the river to it.',
  marshcoin: 'A coin stamped with a heron, the harbour\'s own money. It bought fish, salt and passage.',
  oldanchor: 'An anchor from a boat that never left. The mere was the harbour, and the river silted up.',
  bronzebell: 'The harbour bell. It rang for fog and for floods, and the last time for the flood that closed the river.',
  tinspoon: 'A spoon from the shrine keepers\' kitchen, worn thin by a hundred years of soup.',
  runetablet: 'Marks scratched in slate: a calendar of the sun, counting to the shortest day.',
  sunmask: 'A mask of beaten gold, worn on the shortest day at the mouth of the Hollow, to call the sun back.',
};

// The eras in the order the valley lived them. scene: the cutscene id (data/cutscenes.js takes SCENES below).
// page: what the Journal says of the era once it is complete.
export const ERAS = [
  { key: 'life', name: 'Before people', items: ['coilfossil', 'fernfossil', 'hornedskull', 'elderegg'], scene: 'era_life',
    page: 'Before anyone lived here the valley was a sea, then a swamp, then a marsh where great beasts drank. Water ate its way into the mountain and left the Hollow behind: a cave older than any people.' },
  { key: 'settlers', name: 'The first people', items: ['flintpoint', 'claysherd', 'bonewhistle', 'strawdoll'], scene: 'era_settlers',
    page: 'The first people came from far off and settled on the mere\'s edge. They hunted herons and eels, cooked in clay, and made straw dolls at harvest, as the village still does.' },
  { key: 'harbour', name: 'The drowned harbour', items: ['seaglass', 'marshcoin', 'oldanchor', 'bronzebell'], scene: 'era_harbour',
    page: 'The mere was a harbour, reached by a river from the sea. Its people stamped their own coins and rang a bell for fog. A great flood silted the river shut, and the boats never left again.' },
  { key: 'shrine', name: 'The sun shrine', items: ['tinspoon', 'runetablet', 'sunmask'], scene: 'era_shrine',
    page: 'After the flood, the people turned to the mountain. They dug the upper floors of the old cave into a shrine to the sun and kept its calendar on slate. On the shortest day a keeper wore the gold mask at the Hollow\'s mouth to call the sun back. Hale and Aldous were both right.' },
];

// Aldous's scenes at the museum, one an era (data/cutscenes.js format). You stand by his desk; he holds the last piece.
const AT = { map: 'inside_museum', x: 13, y: 12, dir: 'up' };
const opening = (title) => [
  { do: 'bars', on: true },
  { do: 'actor', id: 'aldous', x: 14, y: 10, dir: 'down' },
  { do: 'cam', x: 13, y: 11 },
  { do: 'title', text: title, sub: 'A chapter of the valley\'s past', secs: 2.2 },
];
export const SCENES = {
  era_life: { name: 'Before people', mood: 'wonder', at: AT, end: AT, steps: [...opening('Before people'),
    { do: 'emote', id: 'aldous', kind: 'happy' },
    { do: 'say', who: 'aldous', text: 'The egg. With the egg the case is whole. Look at them together: sea, swamp, marsh, beast.' },
    { do: 'say', who: 'aldous', text: 'This valley was under water before it was under anyone\'s feet. And water is patient. It cut its way into the mountain for longer than I can count.' },
    { do: 'say', who: 'aldous', text: 'Which means the Hollow is a cave the water made. Very old.' },
    { do: 'emote', id: 'aldous', kind: 'sigh' },
    { do: 'say', who: 'aldous', text: 'Do not tell Hale I said so. He will be unbearable.' },
  ] },
  era_settlers: { name: 'The first people', mood: 'wonder', at: AT, end: AT, steps: [...opening('The first people'),
    { do: 'say', who: 'aldous', text: 'A straw doll. My grandmother made these every harvest and could never say why.' },
    { do: 'say', who: 'aldous', text: 'Now we know. Somebody on the shore of the mere made one exactly like it, before there was a village, before there was a name for this place.' },
    { do: 'emote', id: 'aldous', kind: 'love' },
    { do: 'say', who: 'aldous', text: 'They walked from far away to live here. Flint from the coast, clay from the riverbank, a whistle for the herons. And a doll to see them through the winter.' },
    { do: 'say', who: 'aldous', text: 'We are still doing what they did. I find that very comforting. I am going to label it with care.' },
  ] },
  era_harbour: { name: 'The drowned harbour', mood: 'wonder', at: AT, end: AT, steps: [...opening('The drowned harbour'),
    { do: 'say', who: 'aldous', text: 'The bell. A harbour bell, here, in a valley with no sea.' },
    { do: 'say', who: 'aldous', text: 'The mere was a harbour. A river ran from it to the coast, and boats came and went. Coins with a heron on, glass from the sea, an anchor.' },
    { do: 'say', who: 'aldous', text: 'Then a flood. The river silted shut, and the boats stayed where they were. The anchor never came up again.' },
    { do: 'emote', id: 'aldous', kind: 'sigh' },
    { do: 'say', who: 'aldous', text: 'Odile has always said the mere smells of salt in a storm. I told her it was her imagination. I owe her an apology.' },
  ] },
  era_shrine: { name: 'The sun shrine', mood: 'wonder', at: AT, end: AT, steps: [...opening('The sun shrine'),
    { do: 'say', who: 'aldous', text: 'The mask. Gold, beaten thin, with rays round the face. And the tablet counts the days to midwinter.' },
    { do: 'say', who: 'aldous', text: 'After the flood they turned to the mountain. They dug the top of the old cave into a shrine, and on the shortest day someone wore this at its mouth to call the sun back.' },
    { do: 'say', who: 'aldous', text: 'Every tool mark, every step in the upper Hollow: that was them. That is what my drawer of evidence says.' },
    { do: 'actor', id: 'hale', x: 10, y: 12, dir: 'right' },
    { do: 'walk', id: 'hale', path: [[12, 12], [12, 11]] },
    { do: 'face', id: 'hale', dir: 'right' },
    { do: 'say', who: 'hale', text: 'I heard you found the mask. I came to hear you admit it is ancient.' },
    { do: 'face', id: 'aldous', dir: 'left' },
    { do: 'say', who: 'aldous', text: 'The cave is older than people, Hale. The water made it. You were right.' },
    { do: 'emote', id: 'hale', kind: 'surprise' },
    { do: 'say', who: 'aldous', text: 'And people carved the top of it into a shrine, which is what I have been saying for twenty years. I was right too.' },
    { do: 'say', who: 'hale', text: 'Both of us.' },
    { do: 'say', who: 'aldous', text: 'Both of us. I think that calls for tea. You can open the drawer, if you like. Finally.' },
    { do: 'emote', id: 'hale', kind: 'happy' },
  ] },
};
