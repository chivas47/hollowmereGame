// 134c: what each neighbour wears through the year, written from who they are. Each season's look is drawn over
// their own (data/npcs.js pal): colours, and the parts (data/people.js): outfit, hat and hatStyle, scarf, short
// sleeves, mittens. null or '' takes a thing off (lio's hat in summer). A season left out is their own look (spring,
// for most). Summer: short sleeves and sun hats, no scarves or knits. Winter: something warm on every one of them,
// a scarf or a coat at least, knit hats and mittens for most. Autumn: a cardigan or a scarf for some.
//   rest      { days: weekdays (0 Monday), look }: their day off, out of work clothes (Bram's overalls, Wren's apron)
//   festival  their look on a festival day; with none, work aprons and overalls come off (FESTIVAL_OFF)
// v50's seasonal colours (the old OUTFITS) are folded in here.
const SUN = { hat: '#d9c48a', band: '#a07a4a', hatStyle: 'straw' };   // a straw sun hat
const KNIT = (hat, band = hat) => ({ hat, band, hatStyle: 'beanie' });   // a knit hat

export const WARDROBE = {
  ines:   { Summer: { shirt: '#f4e3a0', sleeves: 'short', ...SUN }, Autumn: { scarf: '#c98a3a' },
    Winter: { shirt: '#8a4a2a', ...KNIT('#e8e0d0', '#c0443a'), scarf: '#c0443a', mittens: true }, rest: { days: [6], look: { outfit: '' } } },
  bram:   { Summer: { sleeves: 'short' }, Autumn: { scarf: '#8a5a32' },
    Winter: { shirt: '#4a3a2a', ...KNIT('#6b5a48', '#3f3226'), scarf: '#8a3a2a', mittens: true }, rest: { days: [1], look: { outfit: 'cardigan', acc: '#7a6a4a' } } },
  odile:  { Summer: { shirt: '#e8eef2', sleeves: 'short', hatStyle: 'bucket' }, Autumn: { outfit: 'cardigan', acc: '#5f7a8a' },
    Winter: { shirt: '#2b4352', outfit: 'coat', ...KNIT('#c9c4bc', '#2b4352'), scarf: '#c9c4bc', mittens: true } },
  tavi:   { Summer: { shirt: '#e2a33a', sleeves: 'short', ...SUN }, Autumn: { scarf: '#a5432f' },
    Winter: { shirt: '#5d7a4a', outfit: 'coat', ...KNIT('#a5432f', '#f4ead2'), scarf: '#f4ead2', mittens: true } },
  wren:   { Summer: { sleeves: 'short' }, Autumn: { scarf: '#c0443a' },
    Winter: { shirt: '#7a2f2a', ...KNIT('#f4ead2', '#c0443a'), scarf: '#f4ead2', mittens: true }, rest: { days: [2], look: { outfit: 'cardigan', acc: '#b0763a' } } },
  corvin: { Summer: { sleeves: 'short' }, Winter: { shirt: '#3a3f46', scarf: '#6e4626' } },   // the forge keeps the smith warm
  hob:    { Summer: { sleeves: 'short' }, Winter: { shirt: '#c9b68e', ...KNIT('#5a3a22', '#3a2f28'), scarf: '#7a3a2a' } },
  maren:  { Summer: { sleeves: 'short' }, Winter: { shirt: '#c9d4dc', ...KNIT('#5a6a7a', '#3f4a5a'), scarf: '#5a6a7a', mittens: true } },
  hale:   { Summer: { outfit: '', sleeves: 'short', hat: '#6b6a52', band: '#4a4838', hatStyle: 'bucket' },
    Winter: { shirt: '#3f5a2e', ...KNIT('#5f5a52', '#3f3226'), scarf: '#8a6a3a', mittens: true } },
  lio:    { Summer: { shirt: '#e8862a', hat: null, scarf: null, sleeves: 'short' }, Autumn: { outfit: 'cardigan', acc: '#7a4a2a' },
    Winter: { shirt: '#4a2f5a', ...KNIT('#c0443a', '#f4ead2'), mittens: true } },
  pell:   { Summer: { shirt: '#f4ead2', sleeves: 'short', ...SUN }, Winter: { shirt: '#3d6a8f', ...KNIT('#e8e0d0', '#5f8fb5'), scarf: '#e8e0d0', mittens: true } },
  juno:   { Summer: { scarf: null, sleeves: 'short', hatStyle: 'cap' }, Winter: { shirt: '#2b4352', band: '#e8e0d0', outfit: 'coat', mittens: true } },
  nell:   { Summer: { sleeves: 'short', ...SUN }, Autumn: { scarf: '#8a5a32' },
    Winter: { shirt: '#5a6a3a', outfit: 'cardigan', acc: '#7a6a4a', ...KNIT('#8a5a32', '#e8e0d0'), scarf: '#e8e0d0', mittens: true } },
  rook:   { Summer: { shirt: '#e8e0d0', sleeves: 'short' }, Winter: { shirt: '#2b3f4a', ...KNIT('#3f3a36', '#2b211a'), scarf: '#3f3a36' } },
  esme:   { Summer: { shirt: '#c9b0d9', sleeves: 'short', ...SUN }, Autumn: { scarf: '#c98a3a' },
    Winter: { shirt: '#5a3a5a', ...KNIT('#c98a3a', '#8a5a8a'), scarf: '#8a5a8a', mittens: true } },
  kit:    { Summer: { sleeves: 'short', hat: '#c98a3a', band: '#8a5a2a', hatStyle: 'cap' }, Winter: { shirt: '#8a5a2a', ...KNIT('#3f4a5a', '#c98a3a'), scarf: '#c98a3a' } },
  garrow: { Summer: { outfit: '', sleeves: 'short', hatStyle: 'bucket' }, Winter: { hatStyle: 'beanie', scarf: '#8a3a2a', mittens: true } },
  ysolde: { Summer: { sleeves: 'short', ...SUN }, Autumn: { scarf: '#8a6a3a' }, Winter: { ...KNIT('#7a5a3a'), scarf: '#c9a35a', mittens: true } },
  ferran: { Summer: { sleeves: 'short' }, Winter: { outfit: 'coat', hatStyle: 'beanie', scarf: '#5a6a3a' } },
  tamsin: { Summer: { sleeves: 'short' }, Autumn: { outfit: 'cardigan', acc: '#a5753f' }, Winter: { outfit: 'coat', hatStyle: 'beanie', scarf: '#c0443a', mittens: true } },
  aurel:  { Summer: { sleeves: 'short' }, Winter: { hatStyle: 'beanie', scarf: '#5a5048' }, rest: { days: [6], look: { outfit: 'cardigan', acc: '#6a7a5a' } } },
  bryn:   { Summer: { sleeves: 'short' }, Autumn: { outfit: 'cardigan', acc: '#7a9aa8' }, Winter: { outfit: 'coat', ...KNIT('#7a9aa8'), scarf: '#e8e0d0', mittens: true } },
  pip:    { Summer: { hat: '#e2a33a', band: '#c0443a', hatStyle: 'cap' }, Winter: { ...KNIT('#c0443a', '#f4ead2'), scarf: '#c0443a' } },
  aldous: { Summer: { outfit: '', sleeves: 'short' }, Winter: { scarf: '#7a3a3a', mittens: true } },
  hester: { Summer: { sleeves: 'short', ...SUN }, Autumn: { scarf: '#a5435a' }, Winter: { ...KNIT('#e8e0d0', '#a5435a'), scarf: '#a5435a', mittens: true } },
  wilmot: { Summer: { outfit: '', sleeves: 'short', ...SUN }, Winter: { outfit: 'coat', scarf: '#8a6a4a', mittens: true } },
  thorne: { Summer: { scarf: null, sleeves: 'short' }, Winter: { outfit: 'coat', hatStyle: 'beanie', mittens: true } },
  sabine: { Summer: { outfit: '', scarf: null, sleeves: 'short' }, Winter: { hatStyle: 'beanie', mittens: true }, rest: { days: [6], look: { outfit: '' } } },   // Sundays at the hot spring
  emmet:  { Summer: { sleeves: 'short' }, Winter: { outfit: 'coat', scarf: '#c0443a', hatStyle: 'beanie', mittens: true } },
  lamp:   { Winter: { scarf: '#3a3f46' } },   // the coat stays: the sewer is cold all year
};

// Coats worn even in summer, for a reason: Doctor Maren's clinic coat, the Lamplighter's (the sewer is never warm).
export const COAT_ALL_YEAR = ['maren', 'lamp'];
// What comes off on a festival day for anyone without a festival look: work clothes.
export const FESTIVAL_OFF = ['apron', 'overalls'];

// 134d: dressed for the weather, out under the sky (indoors they take it off). What each neighbour reaches for in rain,
// from who they are:
//   umbrella  '#canopy'  held overhead, rain bouncing off it (a hood instead while their hands are busy with a doing)
//   raincoat  '#oilskin' a long coat with its hood up, in one colour
//   hood      '#colour'  a hood up over their own clothes
//   none                  never bothers (Odile has fished in worse; Corvin runs between the forge and the Lantern)
const U = (c) => ({ umbrella: c }), COAT = (c) => ({ raincoat: c }), HOOD = (c) => ({ hood: c }), NONE = {};
export const RAINWEAR = {
  ines: HOOD('#8a6a3a'), bram: U('#3f3a36'), odile: NONE, tavi: COAT('#d9b23a'), wren: U('#a5432f'), corvin: NONE,
  hob: U('#2b211a'), maren: U('#2b3f4a'), hale: COAT('#4f5a3a'), lio: HOOD('#4a2f5a'), pell: U('#3d6a8f'),
  juno: COAT('#2b4352'), nell: HOOD('#5a6a3a'), rook: COAT('#d9b23a'), esme: U('#c9b0d9'), kit: HOOD('#3f4a5a'),
  garrow: COAT('#4f5a3a'), ysolde: HOOD('#8a6a3a'), ferran: COAT('#4f5a3a'), tamsin: COAT('#6b4a2a'), aurel: HOOD('#5f5a52'),
  bryn: U('#7a9aa8'), pip: HOOD('#e2b33a'), aldous: U('#2b211a'), hester: U('#a5435a'), wilmot: U('#3f3226'),
  thorne: NONE, sabine: COAT('#2b3f4a'), emmet: COAT('#d9b23a'), lamp: HOOD('#3a3f46'),
};
// In snow, anyone without a scarf winds one on (in their trousers' colour unless they own one). Breath shows on
// every Winter day out of doors. In wind, a hat that can blow off is held on (WIND_HATS) past WEATHERWEAR.holdHat of lean.
export const WIND_HATS = ['straw', 'top', 'bucket', 'cap', 'ranger', 'fishing', 'palm', 'visor'];   // 253: the last four were drawn as a straw or a bucket hat
export const WEATHERWEAR = { holdHat: 0.8, breathEvery: 3.2, breathFor: 1.1, drops: 3 };
