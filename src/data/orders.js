// v61: special orders (Stardew's special orders board, which goes up outside Pierre's on Fall 2 of year 1).
// Each Monday two orders are offered on the quest board; you take one at a time and hand in what it asks for
// before its time runs out, a few at a time if you like. Stardew's orders pay 1,000g to 3,000g or so and last a week
// or two; completing one earns the asker's thanks (ours: a heart, 100 points).
// item: one item; kind: any item of a kind (systems/festivals.js grangeKind: crop, fruit, forage, fish, animal,
// artisan, dish, mineral).
export const ORDERS = {
  pierfry:   { npc: 'odile',  name: 'Fish for the pier supper', kind: 'fish', n: 10, days: 7, gold: 1500, text: 'The pier supper is in a week. I need ten fish, any kind, and I am not catching them all myself.', mark: { menu: 'bakedfish', said: 'Odile has Hob put her oven fish on the Lantern\'s menu, for good.' } },
  honey:     { npc: 'ines',   name: 'Honey for the market', item: 'honey', n: 10, days: 7, gold: 1800, text: 'A buyer from the city wants ten jars of meadow honey. My bees are slow this year.', mark: { kit: 'skep', said: 'Ines gives you one of her old straw bee skeps to keep.' } },
  timber:    { npc: 'bram',   name: 'Hardwood for the bridge', item: 'hardwood', n: 50, days: 14, gold: 2500, text: 'The old footbridge needs new boards. Fifty hardwood, and I will owe you.', mark: { kit: 'bench', said: 'Bram made a bench from the last of the hardwood. It is yours.' } },
  barstock:  { npc: 'corvin', name: 'Iron for the forge', item: 'ironbar', n: 10, days: 7, gold: 2500, text: 'Big order from the coast. Ten iron bars. I cannot smelt fast enough alone.', mark: { kit: 'weathervane', said: 'Corvin forged you a weathervane from the spare iron.' } },
  omelets:   { npc: 'hob',    name: 'Eggs for the kitchen', item: 'egg', n: 20, days: 7, gold: 1200, text: 'Omelet week at the Lantern. Twenty eggs, please, and fresh.', mark: { menu: 'omelet', said: 'Hob puts a farm omelette on the Lantern\'s menu, for good, and names it after your hens.' } },
  remedies:  { npc: 'maren',  name: 'Herbs for the clinic', kind: 'forage', n: 10, days: 7, gold: 1500, text: 'I make my tonics from wild things. Ten of anything you forage, please.', mark: { recipe: 'brooksoup', said: 'Maren teaches you her brook soup. Good for the chest, she says.' } },
  samples:   { npc: 'tavi',   name: 'Stones for the survey', kind: 'mineral', n: 5, days: 14, gold: 2500, text: 'I am mapping the Hollow\'s seams. Five gems, any kind, so I can mark where they come from.', mark: { kit: 'surveymap', said: 'Tavi gives you a copy of the survey map, your gem seams marked in red.' } },
  garden:    { npc: 'pell',   name: 'Vegetables for the school', kind: 'crop', n: 30, days: 7, gold: 1500, text: 'The children are learning to cook. Thirty vegetables, whatever you grow.', mark: { recipe: 'medley', said: 'The children teach you their garden medley. Pell made them write it out neatly.' } },
  stilllife: { npc: 'esme',   name: 'Fruit for a still life', kind: 'fruit', n: 15, days: 7, gold: 1500, text: 'I want a table heaped with fruit to paint. Fifteen pieces. I promise to eat them after.', mark: { kit: 'stilllife', said: 'Esme gives you the still life, the fruit you brought painted on an easel.' } },
  hull:      { npc: 'rook',   name: 'Gel for the hull', item: 'gel', n: 50, days: 7, gold: 1500, text: 'Slime gel makes a fine seal for a boat. Fifty of it, if you can stand the smell.', mark: { kit: 'modelboat', said: 'Rook carved you a model of the boat your gel sealed.' } },
};
// 145: mark: what an order leaves behind the first time it is done, besides the gold: a dish on the Lantern's menu for
// good (menu), a recipe (recipe) or a keepsake to place (kit: data/crafting.js PLACEABLES, from MARK_DECOR below).
// Stardew's town special orders often unlock something lasting besides their gold; ours each leave one thing.
export const MARK_DECOR = {
  skep:        { short: 'Skep', name: 'Straw bee skep',   blurb: 'One of Ines\'s old straw hives. Empty now, but a bee comes to look now and then.' },
  bench:       { short: 'Bench', name: 'Hardwood bench',   blurb: 'Bram\'s bench, from the last of the bridge hardwood. Solid as the bridge.' },
  weathervane: { short: 'Vane', tall: 8, name: 'Iron weathervane', blurb: 'Corvin\'s weathervane, a heron in iron. It points where the wind comes from, mostly.' },
  surveymap:   { short: 'Map', name: 'Survey map',       blurb: 'Tavi\'s map of the Hollow\'s seams on a stand, with your gems marked in red.' },
  stilllife:   { short: 'Painting', name: 'Still life',       blurb: 'Esme\'s painting of the fruit you brought her, still on its easel. She did eat the fruit.' },
  modelboat:   { short: 'Boat', name: 'Model boat',       blurb: 'Rook\'s carving of the boat your gel sealed, on a little stand.' },
};
// 145: a mark in a few words, for the quest board.
export const markLabel = (m) => (m.menu ? 'a dish on the Lantern\'s menu' : m.recipe ? 'a recipe' : `a keepsake: ${MARK_DECOR[m.kit]?.name.toLowerCase()}`);
export const ORDER_POINTS = 100;   // friendship with the asker
export const ORDERS_FROM = 57;     // Autumn 1 of year 1: the board's orders start (Stardew: Fall 2)
export const ORDERS_OFFERED = 2;
