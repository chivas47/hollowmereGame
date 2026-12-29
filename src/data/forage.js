// Forage spawned daily in the wilds. Each day's spots pick at random among
// the items whose season matches; art lives in FORAGE_ART (render/sprites.js).
export const FORAGE = {
  leek:      { name: 'Wild leek',   sell: 60, season: 'Spring' },
  sorrel:    { name: 'Wood sorrel', sell: 40, season: 'Spring' },
  berry:     { name: 'Sunberry',    sell: 80, season: 'Summer' },
  thyme:     { name: 'Wild thyme',  sell: 50, season: 'Summer' },
  mushroom:  { name: 'Hollow cap',  sell: 40, season: 'Autumn' },
  rosehip:   { name: 'Rosehip',     sell: 80, season: 'Autumn' },
  frostroot: { name: 'Frost root',  sell: 70, season: 'Winter' },
  icemoss:   { name: 'Ice moss',    sell: 100, season: 'Winter' },
  // v43: beach and forest forage (area: where it grows; season 'all': any season). Stardew's beach: clam 50g,
  // cockle 50g, coral 80g, sea urchin 160g (summer, autumn), nautilus shell 120g (winter); the forest: morel 150g
  // (spring), fiddlehead fern 90g (summer), chanterelle 160g and hazelnut 90g (autumn), holly 80g (winter).
  clam:       { name: 'Ridge clam',     sell: 50,  season: 'all', area: 'beach' },
  cockle:     { name: 'Sand cockle',    sell: 50,  season: 'all', area: 'beach' },
  coral:      { name: 'Sea coral',      sell: 80,  season: 'all', area: 'beach' },
  urchin:     { name: 'Purple urchin',  sell: 160, season: 'Summer', area: 'beach' },
  spiralshell:{ name: 'Spiral shell',   sell: 120, season: 'Winter', area: 'beach' },
  // 211: what the tide leaves on the bay's far shore (tide; data/beach.js TIDE): Stardew's oyster 40g and mussel 30g.
  oyster:     { name: 'Bay oyster',     sell: 40,  season: 'all', area: 'beach', tide: true },
  mussel:     { name: 'Rock mussel',    sell: 30,  season: 'all', area: 'beach', tide: true },
  // Only on the shell tide (data/traditions.js). Stardew's rainbow shell, 300g. No season, so no request, pet or farm
  // wood asks for it or brings it; the brine crock will not take it (whole).
  moonshell:  { name: 'Moonbow shell',  sell: 300, season: null, area: 'beach', whole: true },
  morel:      { name: 'Honeycomb morel', sell: 150, season: 'Spring', area: 'forest' },
  fiddlehead: { name: 'Curled fern',    sell: 90,  season: 'Summer', area: 'forest' },
  chanterelle:{ name: 'Gold chanterelle', sell: 160, season: 'Autumn', area: 'forest' },
  hazelnut:   { name: 'Wild hazelnut',  sell: 90,  season: 'Autumn', area: 'forest' },
  holly:      { name: 'Winter holly',   sell: 80,  season: 'Winter', area: 'forest' },
  // Stardew's forest also has daffodils (30g, spring), sweet peas (50g, summer) and crystal fruit (150g, winter).
  narcissus:  { name: 'Wood narcissus', sell: 30,  season: 'Spring', area: 'forest' },
  vetch:      { name: 'Sweet vetch',    sell: 50,  season: 'Summer', area: 'forest' },
  frostberry: { name: 'Frost berry',    sell: 150, season: 'Winter', area: 'forest' },
  // v44: mountain forage (Stardew's mountain: dandelion 40g, spice berry 80g, wild plum 80g, snow yam 100g, crocus 60g).
  dandelion:  { name: 'Hill dandelion', sell: 40,  season: 'Spring', area: 'mountain' },
  fireberry:  { name: 'Fire berry',     sell: 80,  season: 'Summer', area: 'mountain' },
  wildplum:   { name: 'Wild plum',      sell: 80,  season: 'Autumn', area: 'mountain' },
  snowyam:    { name: 'Snow yam',       sell: 100, season: 'Winter', area: 'mountain' },
  crocus:     { name: 'Snow crocus',    sell: 60,  season: 'Winter', area: 'mountain' },
  // Stardew's mountain also has leeks (60g), grapes (80g) and blackberries (20g).
  cragleek:   { name: 'Crag leek',      sell: 60,  season: 'Spring', area: 'mountain' },
  hillgrape:  { name: 'Hill grape',     sell: 80,  season: 'Summer', area: 'mountain' },
  bramble:    { name: 'Bramble berry',  sell: 20,  season: 'Autumn', area: 'mountain' },
  // v45: the grove (Stardew's secret woods: mushrooms, moss) and the railway (Stardew's railroad: wild flowers and berries).
  woodear:    { name: 'Wood ear',       sell: 70,  season: 'all', area: 'grove' },
  glademint:  { name: 'Glade mint',     sell: 60,  season: 'all', area: 'grove' },
  trackpoppy: { name: 'Track poppy',    sell: 45,  season: 'all', area: 'railway' },
  cinderberry:{ name: 'Cinder berry',   sell: 60,  season: 'Summer', area: 'railway' },
  // 274: the island's jungle, all year (Stardew's island: coconut 100g, ginger 60g; the orchid by its summer flowers, 80g).
  milkhusk:   { name: 'Milk husk',      sell: 100, season: 'all', area: 'island' },
  firewort:   { name: 'Firewort root',  sell: 60,  season: 'all', area: 'island' },
  moonorchid: { name: 'Moon orchid',    sell: 80,  season: 'all', area: 'island' },
  // 276: the Dunes (Stardew's desert: cactus fruit 75g, coconut 100g).
  pricklefruit:{ name: 'Prickle fruit', sell: 75,  season: 'all', area: 'desert' },
  dunedate:   { name: 'Dune date',      sell: 100, season: 'all', area: 'desert' },
  // Only on Silvermist days (systems/weather.js), never in the daily spawn.
  mistlily:  { name: 'Mist lily',   sell: 90,  season: null },
};
// v33: weeds in the Wilds, cut for fiber with any tool (Stardew: weeds give fiber all over the valley).
export const WILD_WEEDS = { perDay: 6, fiber: 1 };
// 362: Stardew lays 1 to 4 a map, most mornings nearer 2 or 3. Six here, and as many in every other area, out-earned a first field.
export const FORAGE_PER_DAY = 3;
