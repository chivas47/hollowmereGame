// v111: small stories outdoors, like the line on each piece in a cottage (data/interiors.js), but out in the
// world: things the neighbours left lying about that say something about them. Drawn only by systems/vignettes.js
// but solid (their tile gets VIGNETTE when a game loads, only where the tile is open grass or sand). Facing one and
// pressing Use reads it. `seasons` swaps the words (and art draws its own season look). None on the farm: that
// ground is the player's.
// 205: one may be wider than a tile (w), or stand only on the tiles it names (feet: an arch you walk under); on: 'P'
// stands it on a path. lines: more to read, one at a time, by: 'day', 'week' or 'hour' (parts of the daylight). night: its words after dark. does: what it does when used (systems/sights.js); use: its prompt, else Look. log: a page of the old pilot's log (269).
import { TILE } from './tiles.js';
export const VIGNETTE = TILE.vignette;
export const VIGNETTE_PATH = TILE.vignettePath;   // 205: the same, on a path
export const feetOf = (v) => v.feet || Array.from({ length: v.w || 1 }, (_, i) => [v.x + i, v.y]);

export const VIGNETTES = {
  village: [
    { x: 21, y: 12, art: 'gocart', text: 'A go-cart with three wheels and a sign: DO NOT TOUCH, NEARLY DONE. The fourth wheel leans against it. It came off a wheelbarrow.' },
    { x: 1, y: 13, art: 'barrow', text: 'A wheelbarrow with one enormous marrow in it, polished. A tag on the handle says: NOT FOR THE FAIR. FOR ME.',
      seasons: { Winter: 'A wheelbarrow under a sack, tied down against the wind. Something marrow-shaped is underneath, waiting for spring.' } },
    { x: 5, y: 7, art: 'bucket', text: 'The fountain bucket. Someone has filled it with soil and planted geraniums in it. The notice by the square has not been taken down.' },
  ],
  town: [
    { x: 3, y: 11, art: 'saucer', text: 'Two saucers by the tavern wall: one licked clean, one full. The full one is fresh every morning. Pudding has not come home. Yet.' },
    { x: 36, y: 6, art: 'barrel', text: 'The smith\'s quenching barrel. A horseshoe at the bottom, cracked clean through. Corvin keeps it there to remember to be patient.' },
    { x: 16, y: 3, art: 'slates', text: 'A row of school slates drying on a bench. One says: WHEN I GROW UP I WILL BE A SHIP. Pell has given it a gold star.' },
    // 205: the sights of the town. The market square, the lanes and the back lane:
    { x: 12, y: 10, on: TILE.path, art: 'cross', text: 'The market cross. Its steps are worn into bowls by four hundred years of people sitting down for just a minute.',
      seasons: { Winter: 'The market cross, with a knitted scarf round it. Nobody has owned up. It is a very good scarf.' } },
    { x: 17, y: 11, art: 'tinydoor', text: 'In the gap by the museum wall, a door four inches high, with a brass knob and a swept step. Aldous says it is a vent. Vents do not have doormats.',
      night: 'The tiny door by the museum wall. There is a light on inside. As you bend down, it goes out.' },
    { x: 25, y: 10, w: 3, art: 'bone', text: 'A great bone on two trestles, on the museum\'s lawn. The label has been corrected twice: GIANT, then WHALE, then LARGE COW, SEE MAREN.' },
    { x: 32, y: 11, w: 2, art: 'wall', text: 'A stretch of the old town wall, half mended. Aurel sets one stone a day, and takes out yesterday\'s if it still looks wrong.' },
    { x: 35, y: 10, w: 3, art: 'coach', text: 'The first coach to the Dunes, retired where it stopped. A hen has raised three broods on the back seat. The timetable in the window is still, technically, correct.' },
    { x: 31, y: 9, art: 'trough', text: 'A stone trough, brim full. Carved along the edge: FOR HORSES. Below it, smaller: AND DOGS. Below that, in chalk: AND PIP.',
      seasons: { Winter: 'The stone trough, frozen across. Somebody has frozen a leaf into the middle on purpose, and it is beautiful.' } },
    { x: 30, y: 6, art: 'grindstone', text: 'The town grindstone. Free to use, says the plate, provided you sharpen one thing for a neighbour as well.' },
    { x: 26, y: 13, art: 'bookbox', by: 'day', text: 'A cupboard on a post, full of books. TAKE ONE, LEAVE ONE.', lines: [
      'Today\'s top book: Knots for the Nervous. Every page has been practised on.',
      'Today\'s top book: The Orchard Murders. Someone has written the culprit inside the cover, and someone else has written NO IT ISN\'T.',
      'Today\'s top book: Soup, Volume Four. Volumes one to three are not explained.',
      'Today\'s top book: a child\'s own work, A HISTRY OF MY CAT, in crayon. It is the most borrowed thing in the box.',
      'Today\'s top book: Tides and How to Argue With Them. There is sand in it.'] },
    { x: 24, y: 3, w: 2, art: 'swing', does: 'sway', use: 'Push the swing', text: 'You give the swing a push. The rope creaks, and the whole apple tree seems to nod along.' },
    { x: 27, y: 3, art: 'snails', by: 'day', text: 'A plank marked into lanes, with a chalked board: SNAIL DERBY, ALL WELCOME, NO SALT.', lines: [
      'Today\'s winner: Thunderbolt, by a horn.', 'Today\'s winner: nobody yet. They are at the second bend.', 'Today\'s winner: Mrs Pemberton, who started yesterday.', 'Today\'s race was abandoned. The favourite ate the finish line.'] },
    { x: 12, y: 19, art: 'scarecrow', text: 'A scarecrow in Bram\'s old wedding waistcoat. It frightens no crows. It has, however, been wished good morning by Garrow every day since spring.',
      seasons: { Winter: 'The scarecrow has been brought a hat, mittens and a hot water bottle. The bottle is warm.' } },
    { x: 30, y: 13, art: 'mittens', by: 'day', text: 'A post for lost gloves, each one on its own peg, waving.', lines: [
      'Today: one red mitten, small, chewed.', 'Today: a gardening glove. The other one is on the scarecrow.', 'Today: a pair, tied together. Someone is not lost, only forgetful.', 'Today: a very fine kid glove with a note inside: I SAW YOU DROP THIS AND WAS TOO SHY.'] },
    // the tavern's yard and the garden through the arch
    { x: 6, y: 15, w: 3, art: 'longtable', text: 'The Lantern\'s long table. Names are cut into it end to end, some of them twice, with a heart between, and one of those crossed out and cut again.' },
    { x: 2, y: 15, w: 2, art: 'skittles', does: 'bowl', use: 'Bowl', text: 'Nine skittles and a wooden ball on a string.' },
    { x: 7, y: 17, art: 'weathercock', text: 'The town hall\'s old weathercock, blown down in the great storm and never put back. It points at the tavern. Hob says it always did.' },
    { x: 4, y: 18, art: 'arch', feet: [[4, 18], [6, 18]], text: 'What is left of the old abbey: one arch, all ivy. Over the keystone, almost gone: COME IN AND BE QUIET.' },
    { x: 5, y: 21, art: 'sundial', by: 'hour', text: 'A sundial, half swallowed by thyme. Round the rim: I COUNT ONLY THE BRIGHT ONES.', night: 'The sundial, by moonlight, says it is about a quarter past nothing.' },
    // the park
    { x: 27, y: 17, w: 3, art: 'bandstand', does: 'tune', use: 'Wind the music box', text: 'You wind the bandstand\'s music box. It plays eight bars of a waltz, misses the ninth, and starts again as if nothing had happened.' },
    { x: 30, y: 19, art: 'duckhouse', text: 'A duck house with a shingled roof and a letterbox. There is post in it.', night: 'The duck house. Someone inside says a single, sleepy, very final quack.' },
    { x: 37, y: 17, art: 'telescope', by: 'hour', text: 'A brass telescope on a post, a penny a look. The slot was jammed long ago, so everybody looks for nothing.', lines: [
      'You can see the ridge path, and one goat who can see you.', 'You can see your own chimney, small as a thimble.', 'You can see Aurel on a ladder, being told by Bryn to come down.', 'You can see the first lamps being lit, one by one, along the lanes.'],
      night: 'You turn the telescope up. More stars than you were expecting. You stay longer than you meant to.' },
    { x: 26, y: 21, art: 'chess', by: 'week', text: 'Two stools and a chessboard, a game in progress. Hester and Wilmot make one move a week each.', lines: [
      'This week Hester has the better of it.', 'This week a bishop is missing. An acorn is standing in for him.', 'This week Wilmot has moved a pawn, and left a note: I AM THINKING.', 'This week it is a draw, says one note. IT IS NOT, says the other.'] },
  ],
  // 269: the island (data/isle.js). log: which page of the old pilot's log lies in this tin (systems/isle.js); it is not a sight.
  island: [
    { x: 29, y: 8, w: 2, art: 'stonehead', text: 'A stone face as tall as you, half swallowed by roots, a little way off the road. It is smiling. Whatever the joke was, it has kept for a thousand years.',
      night: 'The stone face in the roots. There are fireflies in both its eyes, and it seems to be enjoying it.' },
    { x: 38, y: 18, art: 'totem', by: 'hour', text: 'A carved post, five birds one on top of the other.', lines: ['The sun is on the bottom one, which looks smug.', 'The sun has got as far as the third bird. It must be some kind of clock.', 'The sun is on the top bird, and all the others look put out.', 'The whole post is in shadow. The birds have closed their eyes. Were they always like that?'],
      night: 'The post of birds, black against the stars. From up there, somebody real says goodnight.' },
    { x: 30, y: 3, w: 2, art: 'orchids', text: 'A fallen giant, soft with moss, and every inch of it in flower. Nobody has told you about this place. You decide to keep that up.',
      night: 'By night the orchids shine, blue and very faint, each one lighting the next. You find that you are whispering.' },
    { x: 39, y: 25, w: 2, art: 'swing', does: 'sway', use: 'Push the swing', text: 'A swing, hung from a bough with ship\'s rope. The knots are Rook\'s, but small, from when his hands were.' },
    { x: 56, y: 13, art: 'spyglass', by: 'hour', text: 'A pilot\'s spyglass, fixed so that it only looks one way.', lines: ['The valley, over the water. A thread of smoke. That might be your chimney.', 'The point, the light, and something small on the pier that is probably Rook, asleep.', 'A whale, blowing, much too far out for anybody to believe you.', 'The light on the point has just come on. It winks at you.'],
      night: 'Through the pilot\'s spyglass, the light on the point: nine seconds, dark, nine seconds, dark. Somebody stood here and waited for that.' },
    { x: 26, y: 35, w: 2, art: 'turtle', by: 'day', text: 'An old turtle, the size of a table, asleep in the sand she was born in.', lines: ['She opens one eye, decides that you will do, and shuts it.', 'A small crab has made itself at home on her shell. She has decided that it will do.', 'She sighs. It takes nearly a minute.', 'Somebody has drawn a chalk line round her, dated last spring. She has moved four feet.'] },
    { x: 34, y: 40, w: 5, feet: [[34, 40], [35, 40], [37, 40], [38, 40]], art: 'wreck', text: 'A ship\'s ribs, all barnacles. No name left, but there is a brass plate by the keel: PILOT REFUSED. THREE TIMES.' },
    { x: 50, y: 37, w: 2, art: 'rockpool', by: 'day', text: 'A rock pool, as warm as a bath.', lines: ['Two blue starfish are holding hands. They have five to choose from.', 'A tiny octopus turns the exact colour of your boot.', 'Something in there is singing, very quietly. No, it has stopped.', 'A shoal of fish no longer than eyelashes, all turning at once.'] },
    { x: 56, y: 5, art: 'logtin', log: 'log1', text: 'A tin with a page in it. "Day 1. Tied up at last, in as sweet a harbour as I ever saw. There is a stone gull at the landing, and somebody has taught it manners: face to the sea, south, as a gull should be."' },
    { x: 33, y: 18, art: 'logtin', log: 'log2', text: 'A tin with a page in it. "Day 9. Found the pool under the falls. The heron there has eyes for nothing but the falling water, all the day long. The water is east of it. I sat down too, and lost an afternoon."' },
    { x: 28, y: 4, art: 'logtin', log: 'log3', text: 'A tin with a page in it. "Day 23. On the long strand a stone dove looks where the sun goes down. She is waiting for somebody, and she has the patience for it. I have a boy at home who has not."' },
    { x: 54, y: 32, art: 'logtin', log: 'log4', text: 'A tin with a page in it. "Day 40. Walked out to the islet at low water. The parrot there looks north, home, to the valley. I told it that I do too. We talked so long that I nearly swam back."' },
  ],
  digsite: [
    { x: 22, y: 12, w: 5, art: 'oldbones', text: 'The bones of something enormous, laid bare rib by rib with a very small brush. The label says: LIZARD? Under it, in Maren\'s hand: LIZARD!',
      night: 'The great bones, white in the dark. You count the ribs twice, and get one more the second time.' },
    { x: 5, y: 6, w: 3, art: 'digtent', text: 'An awning, a trestle and a teapot, still laid for two. The day book says: MONDAY, SAND. TUESDAY, SAND. WEDNESDAY, A SPOON! THURSDAY, SAND.' },
    { x: 28, y: 9, art: 'logtin', log: 'log5', text: 'A tin with a page in it. "Last day. My boy has asked for his own oars. I leave this log in five tins, for whoever is nosy enough. If you have read all of it, tell Rook that his father never took a penny from the passengers he liked."' },
  ],
  beach: [
    { x: 16, y: 3, w: 2, art: 'castle', text: 'A sandcastle with a moat, three towers and a shell flag. The tide has taken one wall. Whoever built it built the wall back twice.',
      seasons: { Autumn: 'What is left of a sandcastle after the autumn storms: a lump, a shell flag, and footprints that came back to look.', Winter: 'A sandcastle frozen solid. It will last longer than any summer one ever did.' } },
    // 210: Rook's end of the strand
    { x: 1, y: 5, w: 4, art: 'boatshed', text: 'Rook\'s shed, open to the sea. The hull on the blocks is the seventh. Six pegs on the wall hold six launching ribbons, and there is a seventh peg.',
      night: 'Rook\'s shed, a lantern still burning under the roof. The hull creaks on its blocks, as if it can hear the water.' },
    { x: 9, y: 6, w: 2, art: 'nets', text: 'Nets hung to dry over two poles, and crab pots under them. A tag in Odile\'s hand says MENDED. Under it, in Ferran\'s: MENDED PROPERLY.' },
    { x: 19, y: 4, w: 2, art: 'rowboat', text: 'An upturned rowboat on trestles, half painted. Rook paints one plank a day and talks to the boat while he does it.' },
    { x: 18, y: 7, w: 2, art: 'parasol', text: 'A striped parasol, a towel and a book left face down. Chapter nine: THE TIDE. You move the book up the beach a little.',
      seasons: { Autumn: 'A parasol, tied shut and leaning into the wind. The book is still here, twice as thick as it used to be.', Winter: 'A parasol under snow. Nobody has come back for it. Nobody has given up on it either.' } },
    // the bay
    { x: 26, y: 6, w: 3, art: 'bonfire', text: 'A ring of stones and two driftwood logs, pulled up for sitting. The ashes are still warm. Someone lights it every dry evening, and nobody has ever seen who.',
      night: 'The driftwood fire. Salt in the wood makes the flames burn green and blue at the edges. There is room on the log.',
      out: 'The driftwood fire is out, and the stones are cold. Tomorrow evening, if it is dry, somebody will light it again.' },
    { x: 22, y: 10, w: 5, feet: [[22, 10], [23, 10], [25, 10], [26, 10]], art: 'wreck', text: 'The ribs of the PATIENCE, driven ashore before the pier was built. You can walk through her where the cargo went. Children have. So have their grandparents.',
      seasons: { Winter: 'The ribs of the PATIENCE, each one iced on its seaward side. When the wind is right she hums.' } },
    { x: 28, y: 13, w: 2, art: 'rockpool', by: 'day', text: 'A rock pool, clear to the bottom.', lines: ['A crab the size of a coin is guarding a pebble from you.', 'Three red anemones, open like flowers. You put a finger near one and it shakes hands.',
      'A hermit crab is trying on a new shell. It does not fit. It goes back to the old one.', 'A starfish has moved a full inch since yesterday.', 'A small green fish looks at you, thinks it over, and becomes a small green weed.', 'Your own face, and behind it the whole sky, and a shrimp swimming through both.'] },
    // the point
    { x: 36, y: 14, w: 2, art: 'lighthouse', text: 'The light on the point. No keeper has lived in it for thirty years. Rook oils the gears on Mondays and says the light does the rest.',
      night: 'The light on the point, turning. Nine seconds, dark, nine seconds, dark. Out past the rocks a boat you cannot see answers with one short blast.' },
    { x: 37, y: 19, art: 'spyglass', by: 'hour', text: 'A brass spyglass on a post, pointed at the sea.', lines: ['Mist on the water, and the island floating on top of it with nothing underneath.', 'The island: a green hump, a white beach, a thread of smoke that may be a cloud.', 'A gull, very close, looking the other way down the glass.', 'The sun is on the water and the island has gone. Only its birds are left.'],
      night: 'A brass spyglass on a post. Through it the stars are no bigger, but there are a great many more of them.' },
    { x: 33, y: 18, art: 'bottle', by: 'week', text: 'A bottle in the tide line with a paper in it.', lines: ['"IF FOUND PLEASE WRITE BACK. I am seven. Do you have dogs there?"', '"Lost overboard: one hat, brown. Reward: the other hat."', '"To whoever finds this: I counted nineteen days of waves and then I stopped counting, and it was better."', '"This is the fourth bottle. Did you get the other three?"'] },
  ],
  wilds: [
    { x: 4, y: 10, art: 'campfire', text: 'A ring of stones round cold ashes, and a dented pot. Scratched on the pot: H. Somebody sat here a long time before going down into the Hollow.' },
    { x: 7, y: 7, art: 'skep', text: 'A straw beehive on a stand. The bees know you now; they go round you like water round a stone.',
      seasons: { Winter: 'A straw beehive wrapped in sacking for the winter, with a little roof of bark. Ines checks on it every week, and whispers to it.' } },
  ],
  forest: [
    { x: 15, y: 4, art: 'easel', text: 'An easel with a half-painted forest. The real one has turned a season since. The painting has not.' },
    { x: 17, y: 10, art: 'stake', text: 'A surveyor\'s stake with a red ribbon. A note pinned to it: PATH? NO PATH. CHECK AGAIN IN SPRING. (T.)' },
  ],
  mountain: [
    { x: 12, y: 9, art: 'stool', text: 'A folding stool facing the lake, and a flask of tea still warm. Whoever was here only just left, and will be back.',
      seasons: { Winter: 'A folding stool by a hole in the ice, a flask of tea and a pair of mittens. The hole has frozen over again.' } },
    { x: 17, y: 12, art: 'orecart', text: 'A rusted ore cart on a stub of rail going nowhere. Painted on the side: NELL\'S. DO NOT BORROW. Nobody has borrowed it in thirty years.' },
  ],
  railway: [
    { x: 8, y: 5, art: 'suitcase', text: 'A battered suitcase by the track, its label: HOLD FOR COLLECTION. The date on the label is nine years old. Somebody still dusts it.' },
  ],
  grove: [
    { x: 15, y: 6, art: 'cairn', text: 'A small cairn of stones. On top: a button, a shell, a dried flower and a fishing hook. Someone comes here, and leaves something each time.' },
  ],
};
