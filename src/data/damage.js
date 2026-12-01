// v396 (roadmap 126): damage types and status categories. A damage type belongs to one category; a status effect
// names its category, so a resistance can be to a kind of harm (fire) or a whole family of effects (elemental).
// Adding a type here is enough: its resistance attribute (resist_<type>) exists from then on (data/attributes.js).
const freezeAll = (o) => Object.freeze(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.freeze(v)])));

export const CATEGORIES = Object.freeze(['physical', 'elemental', 'magical', 'environmental', 'psychological']);

export const DAMAGE_TYPES = freezeAll({
  physical:      { name: 'physical', category: 'physical' },        // blades, claws, falling rock
  fire:          { name: 'fire', category: 'elemental' },           // lava, the Bellows' vents, bombs
  frost:         { name: 'frost', category: 'elemental' },          // the Necropolis' cold water
  poison:        { name: 'poison', category: 'elemental' },
  shock:         { name: 'lightning', category: 'elemental' },     // v397: the storm wing
  arcane:        { name: 'arcane', category: 'magical' },
  environmental: { name: 'environmental', category: 'environmental' },   // tremors, cave-ins, spikes
  psychic:       { name: 'psychic', category: 'psychological' },
});
export const isDamageType = (t) => Object.prototype.hasOwnProperty.call(DAMAGE_TYPES, t);
