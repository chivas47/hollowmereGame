// v111: small stories outdoors, like the line on each piece in a cottage (data/interiors.js), but out in the
// world: things the neighbours left lying about that say something about them. Drawn only by systems/vignettes.js
// but solid (their tile gets VIGNETTE when a game loads, only where the tile is open grass or sand). Facing one and
// pressing Use reads it. `seasons` swaps the words (and art draws its own season look). None on the farm: that
// ground is the player's.
// 205: one may be wider than a tile (w), or stand only on the tiles it names (feet: an arch you walk under); on: 'P'
// stands it on a path. lines: more to read, one at a time, by: 'day', 'week' or 'hour' (parts of the daylight). night: its words after dark. does: what it does when used (systems/sights.js); use: its prompt, else Look.
export const VIGNETTE = 'Ѫ';
export const VIGNETTE_PATH = 'ѫ';   // 205: the same, on a path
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
    { x: 12, y: 10, on: 'P', art: 'cross', text: 'The market cross. Its steps are worn into bowls by four hundred years of people sitting down for just a minute.',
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
  beach: [
    { x: 16, y: 3, art: 'castle', text: 'A sandcastle with a moat, three towers and a shell flag. The tide has taken one wall. Whoever built it built the wall back twice.',
      seasons: { Autumn: 'What is left of a sandcastle after the autumn storms: a lump, a shell flag, and footprints that came back to look.', Winter: 'A sandcastle frozen solid. It will last longer than any summer one ever did.' } },
    { x: 19, y: 4, art: 'rowboat', text: 'An upturned rowboat on trestles, half painted. Rook paints one plank a day and talks to the boat while he does it.' },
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
