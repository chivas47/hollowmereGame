// Festivals in the village square (v54: two a season). kind 'contest': enter one item, judged by its sell value.
// kind 'market': a stall with festival-only goods. kind 'hunt' (v54): a timed egg hunt. kind 'pot' (v55): add one
// item to the communal soup; how good it is changes everyone's friendship. kind 'maze' (v56): a hedge maze at night.
// kind 'exchange' (v57): a gift for your secret friend, and one back. kind 'dance' (v58): ask someone to dance.
// kind 'grange' (v59): a display of nine items, scored for variety, quality and price.
// Neighbours spend the
// festival moving about the square (v145, data/crowd.js).
export const FESTIVALS = [
  {
    key: 'blossom', name: 'Blossom Show', season: 'Spring', day: 9, kind: 'contest', accepts: 'produce',
    intro: 'Bring your finest fresh crop or forage. The judges look at quality, which here means price.',
    ranks: [{ min: 100, label: 'First prize', gold: 600 }, { min: 45, label: 'Second prize', gold: 250 }, { min: 0, label: 'A kind mention', gold: 80 }],
    // 180i: festival looks at 1,000g each (Stardew's egg festival sells its straw hat for 1,000g). style: a style card
    // for Esme's mirror (G.S.looksOwned); wear: a piece for the wardrobe. Each once.
    stall: [{ key: 'card_pigtails', label: 'Style card: pigtails', cost: 1000, desc: 'Esme cuts it at her mirror, on the east road.', style: 'hair:pigtails' }],
    lines: {
      ines: 'The bees are drunk on blossom this week. So is half the village.',
      bram: 'I judged this once. Never again. Everyone has a cousin.',
      odile: 'I only come for the bread stall. Do not tell the judges.',
      tavi: 'I mapped every flower bed in the square. Twenty-three. Nobody asked.',
      hester: 'Forty years I have judged the children\'s posies. They never let me judge the real show.', // v177 (roadmap 75v)
      aldous: 'I enter a pressed flower every year. It is a hundred years old. It never wins.',
      sabine: 'I brought flowers from the embankment. They grow wild along the line. Nobody plants them.', // v178 (roadmap 75w)
    },
  },
  // v54. Stardew's Egg Festival (Spring 13): find 9 eggs in 50 seconds to win, a straw hat the first time.
  {
    key: 'egghunt', name: 'Egg Hunt', season: 'Spring', day: 13, kind: 'hunt',
    intro: 'Painted eggs are hidden all over the village. Find nine before the whistle blows to win.',
    hunt: { eggs: 18, need: 9, seconds: 50, prize: 'eggwreath', gold: 1000 },
    // v335 (roadmap 117a): strawberry seeds, only here (Stardew's Egg Festival sells them, 100g each). seeds: the crop,
    // pack: how many a buy gives (cost is for the pack).
    stall: [{ key: 'strawberry', label: 'Strawberry seeds (5)', cost: 500, desc: 'Plant them this spring: ripe in 8 days, then again every 4.', seeds: 'strawberry', pack: 5 }],
    lines: {
      ines: 'I painted half the eggs. The bees helped with the yellow ones.',
      bram: 'I hid one in the fountain once. Nobody found it for a week.',
      odile: 'I never win. I stop to look at the ducks.',
      tavi: 'I know where every egg is. I am not allowed to play any more.',
      kit: 'This year I am winning. I have a system.',
      lio: 'I play a little tune when someone finds one. Listen for it!',
      wilmot: 'I hid the eggs when I was young enough to bend. Now I just know where they are.', // v177 (roadmap 75v)
    },
  },
  // v55. Stardew's Luau (Summer 11): one item into the soup; the taster's verdict moves everyone's friendship
  // (best +120, good +60, neutral 0, poor -50, and a disgusting item -100). Judged by the item's value with quality.
  {
    key: 'potluck', name: 'Summer Potluck', season: 'Summer', day: 11, kind: 'pot',
    intro: 'A giant pot bubbles in the square. Everyone adds one thing, and Hob tastes it in front of the whole village.',
    pot: {
      tiers: [
        { min: 300, pts: 120, label: 'Magnificent', text: 'Hob tastes, closes his eyes, and raises the ladle to the sky. "Magnificent!" The square cheers.' },
        { min: 160, pts: 60, label: 'Very good', text: 'Hob smacks his lips. "Very good. Very good indeed." People nod at you.' },
        { min: 60, pts: 0, label: 'Fine', text: 'Hob shrugs. "It is soup." Nobody says anything.' },
        { min: 0, pts: -50, label: 'Thin', text: 'Hob frowns. "Thin. Very thin." A few people glance your way.' },
      ],
      gross: { pts: -100, label: 'Disgusting', text: 'Hob tastes, coughs, and turns a strange colour. The square goes very quiet.' },
    },
    lines: {
      ines: 'I put honey in last year. It was not a soup any more, but nobody complained.',
      bram: 'I just stir. Stirring is a skill.',
      odile: 'A good fish makes a good soup. Bring a good fish.',
      tavi: 'Someone put a boot in once. We do not talk about it.',
      hob: 'I taste whatever goes in. Whatever. Please be kind.',
      nell: 'In my day we put in what we grew. Simple is best.',
      ferran: 'I put in an eel. Hob said "interesting". I am taking that as a win.',   // v167
      tamsin: 'A jug of cream makes any soup better. That is not an opinion.',
      pip: 'I put in a sweet. Mum says it does not count. Hob ate it anyway.',
      aldous: 'I brought a soup from a very old recipe. Hob says it tastes very old.', // v177 (roadmap 75v)
      wilmot: 'Hester made the pie. I carried it. That is my contribution, and I am proud of it.',
      thorne: 'Mushrooms. From the mountain. Hob looked at them for a long time before he put them in.', // v178 (roadmap 75w)
      emmet: 'I brought bread. Mum made it. I carried it. That counts.',
    },
  },
  // v58. Stardew's Flower Dance (Spring 24): ask a marriage candidate to dance; they say yes from 4 hearts (or as
  // your partner or spouse), and dancing together is worth 250 points there, one heart. Here a heart is 100 points.
  {
    key: 'ribbondance', name: 'Ribbon Dance', season: 'Spring', day: 24, kind: 'dance',
    intro: 'A ribbon pole stands in the meadow by the square. Couples dance around it, weaving the ribbons as they go.',
    dance: { hearts: 4, pts: 100 },
    stall: [{ key: 'ribbondress', label: 'Ribbon dress', cost: 1000, desc: 'Only sold at the Ribbon Dance. Worn in the trousers slot.', wear: 'ribbondress' },   // 180i
      { key: 'beret', label: 'Wool beret', cost: 1000, desc: 'A soft hat, tipped to one side.', wear: 'beret' }],
    lines: {
      ines: 'The ribbons are dyed with my own flowers. The blue is from cornflowers. Mostly.',
      bram: 'I set the pole. Straight as a plumb line. The dancing I leave to others.',
      odile: 'I dance like I row. Steady, and nobody gets wet.',
      tavi: 'The ribbon pattern makes a map, if you look from above. I checked from the roof.',
      pell: 'The children practised for weeks. Please clap whatever happens.',
      lio: 'I play the dance tune. Two fiddles, one of them borrowed.',
    },
  },
  {
    key: 'catch', name: 'Midsummer Catch', season: 'Summer', day: 20, kind: 'contest', accepts: 'fish',
    intro: 'Enter one fish. The heaviest purse wins: the judges go by what it would fetch at market.',
    ranks: [{ min: 150, label: 'First prize', gold: 800 }, { min: 60, label: 'Second prize', gold: 300 }, { min: 0, label: 'A kind mention', gold: 80 }],
    lines: {
      ines: 'Odile has won three years running. Nobody says it, but we are all hoping.',
      bram: 'Fish. In a square. In summer. Stand upwind.',
      odile: 'Golden carp rise at noon when it is hot. That is all I am saying.',
      tavi: 'I made a map of where everyone fishes. It is mostly arrows pointing at Odile.',
    },
  },
  // v59. Stardew's Fair (Fall 16), its grange display: nine items scored from 14 points, plus quality (silver 1,
  // gold 2, best 3) and price (20g+ 1, 90g+ 2, 200g+ 3, 300g+ 4) for each item, plus 5 for each kind of item up to
  // six kinds, less 2 for each empty slot. 90+ wins first, 75+ second, 60+ third. Stardew pays 1,000, 500, 200 and
  // 50 star tokens; we pay the same in gold (Nuno: no new currency). Your items come back after the judging.
  {
    key: 'grangefair', name: 'Grange Fair', season: 'Autumn', day: 16, kind: 'grange',
    intro: 'Every farm sets out a display of its best. Nine slots, and the judges like variety as much as quality.',
    stall: [{ key: 'card_swept', label: 'Style card: swept', cost: 1000, desc: 'A long fringe swept to one side. Esme cuts it at her mirror.', style: 'hair:swept' }],   // 180i
    grange: {
      slots: 9, base: 14, kinds: 6, perKind: 5, empty: 2,
      quality: [0, 1, 2, 3], price: [[300, 4], [200, 3], [90, 2], [20, 1]],
      ranks: [{ min: 90, label: 'First prize', gold: 1000 }, { min: 75, label: 'Second prize', gold: 500 }, { min: 60, label: 'Third prize', gold: 200 }, { min: 0, label: 'Fourth place', gold: 50 }],
    },
    lines: {
      ines: 'I put honey in every slot once. The judges said "variety". I said "honey".',
      bram: 'I built the display stands. Nine slots. Not ten. Do not ask for ten.',
      odile: 'A fish in a display. It is allowed. It is not always wise in the sun.',
      tavi: 'I mapped last year\'s winning display. Item by item. It is framed in my kitchen.',
      hale: 'I judge, but only the knots on the ribbons.',
      nell: 'I won this fair thirty years ago with a marrow. They still talk about the marrow.',
      tamsin: 'My mother took the ribbon here nine years running. I have taken it twice. I count those.',   // v167
      ysolde: 'I wove the baskets half the displays sit in. Nobody judges the baskets.',
      aurel: 'I built the stone plinth by the gate. It will be here long after the marrow.',
      hester: 'I write down every winner in the almanac. Nell is in it eleven times.', // v177 (roadmap 75v)
      aldous: 'I would display the oldest seed in the valley, but the judges want them alive.',
      thorne: 'I do not enter. I come to look at what people grow when they try very hard.', // v178 (roadmap 75w)
    },
  },
  {
    key: 'weighin', name: 'Harvest Weigh-in', season: 'Autumn', day: 21, kind: 'contest', accepts: 'crop',
    intro: 'Bring one crop from your field. Biggest market value takes the ribbon.',
    ranks: [{ min: 200, label: 'First prize', gold: 900 }, { min: 100, label: 'Second prize', gold: 350 }, { min: 0, label: 'A kind mention', gold: 80 }],
    lines: {
      ines: 'Pumpkin soup for everyone after the judging. I made far too much.',
      bram: 'Built the scales myself. If they are off, they are off in your favour.',
      odile: 'I brought a grayling. They said it is not a crop. Rules are rules.',
      tavi: 'The square looks better in autumn. Even the map ink seems warmer.',
    },
  },
  // v56. Stardew's Spirit's Eve (Autumn 27, 22:00 to 23:50): a haunted maze with a golden pumpkin at its heart,
  // there for whoever reaches it first each year.
  {
    key: 'mazenight', name: 'Maze Night', season: 'Autumn', day: 27, kind: 'maze', hours: { from: 22 * 60, to: 23 * 60 + 50 },
    intro: 'Lanterns lead to a hedge maze on the edge of the village. Something gilded waits at its heart.',
    maze: { prize: 'gildedgourd' },
    stall: [{ key: 'lanternhat', label: 'Lantern hat', cost: 1000, desc: 'Tall and pointed, with a gold band. Only sold on Maze Night.', wear: 'lanternhat' }],   // 180i
    lines: {
      ines: 'I went in once and came out at dawn. Do not tell anyone.',
      bram: 'I planted those hedges forty years ago. Even I get lost.',
      odile: 'I follow the left wall. It works on boats too.',
      tavi: 'I drew a map of the maze. They moved the hedges. On purpose.',
      esme: 'The lanterns make the leaves look like fire. I have to paint this.',
      kit: 'I heard there is a ghost in the middle. Probably Lio with a sheet.',
    },
  },
  {
    key: 'frostlight', name: 'Frostlight Market', season: 'Winter', day: 12, kind: 'market',
    intro: 'Lanterns hang over the square. One stall sells frost lanterns and warm cider.',
    stall: [
      { key: 'lantern', label: 'Frost lantern', cost: 350, desc: 'Decoration for the farm. Glows at night.', placeable: true },
      { key: 'cider', label: 'Warm cider', cost: 60, desc: 'Drink it now: restores 60 energy.', energy: 60 },
      { key: 'frostcoat', label: 'Frostlight coat', cost: 1000, desc: 'A pale blue winter coat with a white fur hood, only sold at the market. Worn over your shirt.', wear: 'frostcoat' },   // 180i
      // v35: one wishfruit, once (Stardew's fair sells a stardrop for 2,000 star tokens).
      { key: 'wishfruit', label: 'Wishfruit', cost: 50000, desc: 'Eat it for 34 more max energy, for good. Only one.', item: 'wishfruit', once: 'market' },
    ],
    lines: {
      ines: 'The hives are asleep. So I get to stay up late for once.',
      bram: 'I carved the lantern frames. Every one of them. My hands ache.',
      odile: 'Too cold to fish. Not too cold for cider.',
      tavi: 'I am drawing the square by lantern light. The shadows keep moving.',
      wilmot: 'The lanterns at the market used to be lit by hand, one by one. I lit half of them for thirty years.', // v177 (roadmap 75v)
    },
  },
  // v57. Stardew's Feast of the Winter Star (Winter 25): a secret friend is named a week before; your gift to them
  // counts five times, and someone gives you a present in return.
  {
    key: 'longnight', name: 'Longnight Feast', season: 'Winter', day: 25, kind: 'exchange',
    intro: 'Long tables in the square, candles in the snow. Everyone brings a gift for their secret friend.',
    exchange: { reveal: 18, mult: 5, presents: ['heartstone', 'tidestone', 'frosttear', 'honeycake', 'wine_fig', 'biscuit', 'bk_stars', 'jar_berry'] },
    lines: {
      ines: 'I knitted my gift. It has a hole in it. That is part of the charm.',
      bram: 'I carved something. Do not shake it.',
      odile: 'Best night of the year. Nobody works, everybody eats.',
      tavi: 'I mapped who gave what to whom for ten years. Do not ask to see it.',
      juno: 'Every gift in this square passed through my mailbag at some point.',
      pell: 'The children made decorations. Please admire every one of them.',
      hester: 'Fifty-two Longnights we have sat through together, Wilmot and I. He still falls asleep before the end.', // v177 (roadmap 75v)
      aldous: 'The longest night of the year. I spend it cataloguing. It is very peaceful.',
      sabine: 'The longest night. At the halt you notice it; the lamp is lit by four.', // v178 (roadmap 75w)
      emmet: 'Mum says the train will come on Longnight one year. It never runs on a festival. She knows that.',
    },
  },
];

// v56: the maze's prize. Stardew's golden pumpkin: sells for 2,500g and everyone loves it.
export const FESTIVAL_ITEMS = { gildedgourd: { name: 'Gilded gourd', sell: 2500 } };

export const FESTIVAL_HOURS = { from: 9 * 60, to: 22 * 60 };
export const hoursOf = (f) => f?.hours || FESTIVAL_HOURS;   // v56: a festival may keep its own hours (maze night)

// v145: where neighbours go during a festival is data/crowd.js.

// 231: homes and shops are dressed for a festival from two days before it, through the day itself.
export const DRESS_DAYS = 2;
export const dressedFor = ({ season, d }) => FESTIVALS.find((f) => f.season === season && d <= f.day && d >= f.day - DRESS_DAYS) || null;
export const festivalOn = ({ season, d }) => FESTIVALS.find((f) => f.season === season && f.day === d) || null;

// 371: whether festival f is open at this minute of its day, and where a year's entry in it is kept (G.S.festivals).
export const openAt = (f, time) => { const h = hoursOf(f); return !!f && time >= h.from && time < h.to; };
export const entryKey = (f, year) => `${f.key}-${year}`;
