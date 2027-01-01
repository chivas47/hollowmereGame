// Clothing (v25). Tailoring follows Stardew's: one cloth plus one item at the sewing machine makes
// the piece that item belongs to (CLOTHES[k].from). Cloth is woven there from 5 fiber (Stardew weaves
// it from wool; sheep come later). Shirts and trousers can be dyed at the dye pots with any item that
// has a colour. Shoes give defense (Stardew's boots: 1 to 4): each point takes 1 off a hit, to a minimum of 1.
// slot: shirt, pants, hat or shoes. color: the piece's own colour. style: hat shape (render/sprites.js drawPerson);
// 249: on a shirt, its cut (data/people.js TOPS), drawn in the piece's colour.
// v225: accessories (slot accessory): kind is the look field the piece fills in its colour (scarf or bag, data/people.js).
// 180e1: jackets (slot jacket) are worn over the shirt and whatever is on the legs, style a data/people.js JACKETS key.
// On trousers, style is a garment in their place (overalls, a skirt, shorts) in the piece's colour; a dress colours the
// shirt too, as one piece.
export const CLOTH = { item: 'cloth', fiber: 5 };
export const CLOTH_ITEMS = { cloth: { name: 'Cloth', sell: 470, material: true } };   // Stardew's cloth sells for 470g; ours is a material, never shipped

// Nothing from the wardrobe on, slot by slot: the look alone.
export const BARE = { shirt: null, jacket: null, pants: null, hat: null, shoes: null, accessory: null };

export const CLOTHES = {
  // Shirts
  linen:     { name: 'Linen shirt',      slot: 'shirt', color: '#e2c89a', style: 'linen', from: 'cloth' },
  smock:     { name: 'Berry smock',      slot: 'shirt', color: '#aa4a8a', style: 'smock', from: 'berry' },
  jumper:    { name: 'Harvest jumper',   slot: 'shirt', color: '#a6542c', style: 'jumper', from: 'pumpkin' },
  greenshirt:{ name: 'Fern-green shirt', slot: 'shirt', color: '#5a8046', style: 'greenshirt', from: 'leek' },
  sailor:    { name: 'Sailor shirt',     slot: 'shirt', color: '#384a78', style: 'sailor', from: 'carp' },
  frostknit: { name: 'Frost knit',       slot: 'shirt', color: '#b8d4e4', style: 'frostknit', from: 'icemoss' },
  blouse:    { name: 'Rose blouse',      slot: 'shirt', color: '#be3a4c', style: 'blouse', from: 'rosehip' },
  vest:      { name: 'Honey vest',       slot: 'shirt', color: '#e8ac4e', style: 'vest', from: 'melon' },
  wispsilk:  { name: 'Wisp-silk shirt',  slot: 'shirt', color: '#eee0d0', style: 'wispsilk', from: 'wispsilk' },   // v257 (85f): the lantern wisp's silk
  // Jackets (180e1: the cardigan was a shirt worn over your own; old saves move it, core/migrations.js v20)
  cardigan:  { name: 'Wool cardigan',    slot: 'jacket', color: '#e4c89c', style: 'cardigan', from: 'wool' },
  downcoat:  { name: 'Down coat',        slot: 'jacket', color: '#be6834', style: 'downcoat', from: 'feather' },
  workapron: { name: 'Work apron',       slot: 'jacket', color: '#b88c58', style: 'apron', from: 'potato' },
  waistcoat: { name: 'Plum waistcoat',   slot: 'jacket', color: '#64366a', style: 'vest', from: 'plum' },
  // Trousers
  canvas:    { name: 'Canvas trousers',  slot: 'pants', color: '#be9460', style: 'trousers', from: 'wood' },
  denim:     { name: 'Blue work trousers', slot: 'pants', color: '#3a68a8', style: 'trousers', from: 'cucumber' },
  mossy:     { name: 'Moss trousers',    slot: 'pants', color: '#556d44', style: 'trousers', from: 'thyme' },
  rust:      { name: 'Rust trousers',    slot: 'pants', color: '#9d4b34', style: 'trousers', from: 'iron' },
  cream:     { name: 'Cream trousers',   slot: 'pants', color: '#e6d6b8', style: 'trousers', from: 'egg' },
  overalls:  { name: 'Kale overalls',    slot: 'pants', color: '#486a44', style: 'overalls', from: 'kale' },   // 180e1: garments on the legs
  sundress:  { name: 'Cream sundress',   slot: 'pants', color: '#e8dcc2', style: 'sundress', from: 'goatmilk' },
  skirt:     { name: 'Hazel skirt',      slot: 'pants', color: '#825638', style: 'skirt', from: 'hazelnut' },
  shorts:    { name: 'Corn shorts',      slot: 'pants', color: '#e0a830', style: 'shorts', from: 'corn' },
  // Hats (you start with the straw hat)
  straw:     { name: 'Straw hat',        slot: 'hat', color: '#d9a052', band: '#cf5020', style: 'straw' },
  cap:       { name: 'Red cap',          slot: 'hat', color: '#d0302c', band: '#be2828', style: 'cap', from: 'radish' },
  // 180i: festival looks, bought at a festival's stall (data/festivals.js stall wear), never sewn.
  beret:       { name: 'Wool beret',       slot: 'hat', color: '#b64a3c', band: '#702824', style: 'beret', found: true },
  lanternhat:  { name: 'Lantern hat',      slot: 'hat', color: '#4a4880', band: '#e9b65c', style: 'pointed', found: true },
  ribbondress: { name: 'Ribbon dress',     slot: 'pants', color: '#ceb6d4', style: 'ribbondress', found: true },
  frostcoat:   { name: 'Frostlight coat',  slot: 'jacket', color: '#c6dae8', style: 'frostcoat', found: true },
  beanie:    { name: 'Hollow beanie',    slot: 'hat', color: '#a66a40', band: '#925a36', style: 'beanie', from: 'mushroom' },
  eggwreath: { name: 'Egg-hunt wreath',  slot: 'hat', color: '#ec96b2', band: '#f0c454', style: 'wreath' },   // v54: the egg hunt's prize
  garland:   { name: 'Sorrel garland',   slot: 'hat', color: '#5ca436', band: '#e2602c', style: 'garland', from: 'sorrel' },
  tophat:    { name: 'Gel top hat',      slot: 'hat', color: '#3c5258', band: '#76c23a', style: 'top', from: 'gel' },
  bucket:    { name: 'Bucket hat',       slot: 'hat', color: '#6c924e', band: '#4a6c38', style: 'bucket', from: 'snappea' },
  ranger:    { name: 'Ranger hat',       slot: 'hat', color: '#704a2a', band: '#3a2820', style: 'ranger', from: 'hardwood' },
  fishhat:   { name: 'Angler hat',       slot: 'hat', color: '#ceb282', band: '#9c7a50', style: 'fishing', from: 'trout' },
  veilhat:   { name: 'Desert veil',      slot: 'hat', color: '#d6bc8e', band: '#967240', style: 'veil', found: true },   // v38: 100 sand wraiths
  crestedhelm: { name: 'Crested helm',   slot: 'hat', color: '#8e9298', band: '#b2262a', style: 'crested', found: true },   // v38: 50 scorch rex
  islandhat: { name: 'Palm-leaf hat',    slot: 'hat', color: '#80a24a', band: '#ceaa6e', style: 'palm', found: true },   // v66: the island trader, 10 tide nuts
  dealerhat: { name: 'Dealer\'s hat',    slot: 'hat', color: '#804a96', band: '#409e54', style: 'visor', found: true },   // v64: the casino, 8,000 coins
  sablemask: { name: 'Sable\'s mask',     slot: 'hat', color: '#505260', band: '#707282', style: 'mask', found: true },   // v62: Sable's shop, 25 moonstones
  hornhelm:  { name: 'Horned helm',      slot: 'hat', color: '#7a6c66', band: '#decea6', style: 'horned', found: true },   // v230: the lodge's reward for 60 cavern chargers
  diggercap: { name: "Digger's cap",     slot: 'hat', color: '#e9b238', band: '#4a4442', style: 'hardhat', found: true },   // v258: Stardew's hard hat, the lodge's reward for 30 burrowers
  bonemask:  { name: 'Bone helm',        slot: 'hat', color: '#e2d4b0', band: '#4a3a2c', style: 'skull', found: true },   // v37: the lodge's reward for 50 bone walkers
  // v225: accessories, one at a time: scarves and satchels, sewn like the rest and dyeable
  beetscarf:  { name: 'Beet scarf',        slot: 'accessory', kind: 'scarf', color: '#a03050', from: 'beet' },
  emberscarf: { name: 'Ember scarf',       slot: 'accessory', kind: 'scarf', color: '#c8452f', from: 'pepper' },
  frostscarf: { name: 'Frost scarf',       slot: 'accessory', kind: 'scarf', color: '#9fc8e0', from: 'frostkale' },
  satchel:    { name: 'Canvas satchel',    slot: 'accessory', kind: 'bag', color: '#c9b68e', from: 'wheat' },
  creel:      { name: 'Angler\'s satchel', slot: 'accessory', kind: 'bag', color: '#6e5a3a', from: 'pike' },
  // Shoes (defense)
  sandals:   { name: 'Rope sandals',     slot: 'shoes', color: '#be9660', style: 'sandals', def: 1, from: 'fiber' },
  boots:     { name: 'Work boots',       slot: 'shoes', color: '#764628', style: 'boots', def: 2, from: 'copper' },
  fieldboots:{ name: 'Field boots',      slot: 'shoes', color: '#746e2c', style: 'fieldboots', def: 3, from: 'stone' },
  ironboots: { name: 'Iron-toe boots',   slot: 'shoes', color: '#3e3e46', style: 'ironboots', def: 4, from: 'stormcell' },
  // v36: boots found deep in the Hollow (Stardew's mine boots: defense 3 to 5), not sewn.
  tunnelboots: { name: 'Tunnel boots',   slot: 'shoes', color: '#7a5e48', style: 'tunnelboots', def: 3, found: true },
  emberboots:  { name: 'Ember boots',    slot: 'shoes', color: '#46363c', style: 'emberboots', def: 4, found: true },
  deepboots:   { name: 'Deepstone boots', slot: 'shoes', color: '#4a5e86', style: 'deepboots', def: 5, found: true },
  // v369 (roadmap 120d): on a peg by the Frozen Lake (Hollow floor 50): grip, no sliding on ice, at the cost of defense
  // (Terraria's ice skates by role; Stardew has no ice).
  icecleats:   { name: 'Ice cleats',      slot: 'shoes', color: '#364e62', style: 'icecleats', def: 1, found: true, grip: true },
};
export const SLOTS = { shirt: 'Shirt', jacket: 'Jacket', pants: 'Trousers', hat: 'Hat', shoes: 'Shoes', accessory: 'Accessory' };   // v225: accessory; 180e1: jacket
export const DYEABLE = ['shirt', 'jacket', 'pants', 'accessory'];   // the slots the dye pots take
