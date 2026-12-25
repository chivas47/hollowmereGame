// Roadmap 272: the Dunes' weather and their story (systems/dunewinds.js).
// The wind: one day in each week it gets up. The sand hides the sun (the Mirror Court has no beam), the dead walk by
// day, and it lays bare what it buried: more dig marks, and a lost caravan's wagon with its goods still in it.
// The pages: a surveyor's, eight of them, found in order wherever the Dunes give something up. They say who the Three
// Sisters were, and why the middle one's stone lies. Whoever has read them all knows where to dig again.
export const WIND = {
  digs: 4,             // more dig marks than on a still day
  slow: 0.1,           // you walk this much slower in it
  wagons: [[12, 20], [44, 38], [64, 24]],   // where the wagon may lie (its left tile; it is two wide), one a storm
  goods: [{ goldbar: 4, bronzebell: 1 }, { frostgeode: 5, ambergem: 3 }, { umbritebar: 1, runetablet: 1 }, { emberquartz: 3, goldbar: 2 }],
};
const mix = (n) => { let t = (n * 2654435761) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); return (t ^ (t >>> 14)) >>> 0; };
const weekOf = (day) => Math.floor((day - 1) / 7);
// The day of the week the wind gets up, 1 (Tuesday) to 6 (Sunday): known to whoever asks at the Oasis.
export const windDay = (week) => 1 + (mix(week + 269) % 6);
export const windy = (day) => (day - 1) % 7 === windDay(weekOf(day));
export const wagonAt = (day) => WIND.wagons[mix(weekOf(day) + 31) % WIND.wagons.length];
export const wagonGoods = (day) => WIND.goods[mix(weekOf(day) + 77) % WIND.goods.length];

export const PAGES = [
  'The company has sent me to find water and count what else there is. So far: sand, one bench, and a woman named Salma who says there was a city. I said there is no sign of one. She said, "That is how you know it was a good one."',
  'The bones in the south-west. Not a dragon, whatever the driver says. There are harness sores worn into the ribs. It was a pack animal, a very old one, and somebody buried it with its bells on.',
  'Salma knows the story. The city had a king who was afraid of the dark. He had mirrors made to bring the sun down to his bed, and he did not sleep, and nobody near him was let to either.',
  'When he died they put him under the hill with one beam of sun, as he had made them swear. Three sisters built the tomb. The eldest drew it, the youngest cut it, and the middle one kept the accounts.',
  'I have measured the vault from above. It goes down much further than one beam can light. So they knew. They gave him his sun, as they had sworn, and under it they built twelve halls for the dark.',
  'He would not lie still in it. The sisters went down with mirrors and turned the light on him, and only then would he fall. It has to find him FIRST. I have underlined that. Then they came up, and shut the gate behind them.',
  'The three discs were the key. They fell out over where to hide it, and each put up a stone to say so. The middle one\'s says "at my feet", and everybody knows she lied. She kept the accounts for forty years. I do not think she could.',
  'I asked Salma what a bookkeeper would do with something that had to stay hidden. She laughed until she had to sit down. "Tell everyone exactly where it is," she said, "and make sure they never believe you." I am too old to dig. You are not. At her feet.',
];
export const TRUTH = { at: [55, 39], prize: 'noonring' };   // the ground before the middle sister, once all the pages are read
export const PAGE_DIG = 0.3;   // the chance a dig mark gives one
