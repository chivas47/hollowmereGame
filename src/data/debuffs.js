// v397 (roadmap 127): the creatures' debuffs, as status definitions (systems/status, docs/STATUS.md), and which
// creature gives which (AFFLICTIONS, read by systems/afflictions.js). Nuno's table (December 2026), fitted to what
// the game has: there is no mana (read as energy), no stamina regeneration (read as a gentle energy drain: about
// 1 every 4 s), no dodge (dropped; knocked down stops swings and tools instead), and swings never missed (a miss
// chance, shown as "Miss"). Ordinary creatures give theirs on a share of the hits that land; bosses on every hit.
// Numbers: short and readable, Stardew's way (its slimed, weakness, darkness, burnt, frozen last seconds, not
// minutes). A health point is Stardew's: the farmer starts with 100.
const d = (name, icon, category, duration, behaviors, more = {}) => ({ name, icon, kind: 'debuff', category, duration, save: false, stack: { policy: 'refresh' }, behaviors, ...more });
const mod = (...mods) => ({ type: 'modify', mods });
const bleed = (every, amount, more = {}) => ({ type: 'periodic', every, resource: 'health', amount: -amount, damage: 'physical', ...more });
const burn = (every, amount) => ({ type: 'periodic', every, resource: 'health', amount: -amount, damage: 'fire' });
const drain = (every = 4) => ({ type: 'periodic', every, resource: 'energy', amount: -1 });
const interrupt = (every) => ({ type: 'periodic', every, apply: 'interrupted' });
const slow = (v) => ['moveSpeed', 'addPct', -v];
const slowHands = (v) => ['attackSpeed', 'addPct', -v];
const armour = (v) => ['defense', 'flat', -v];
const miss = (v) => ['missChance', 'flat', v];
const lessHealing = (v) => ['healReceived', 'addPct', -v];

export const DEBUFFS = {
  // Helpers other debuffs apply. Too short to show on the HUD.
  interrupted: d('Interrupted', 'daze', 'physical', 0.5, [{ type: 'control', flags: { noAttack: true } }], { hidden: true }),
  rooted: d('Rooted', 'root', 'physical', 1.5, [{ type: 'control', flags: { immobile: true } }], { hidden: true }),
  frozensolid: d('Frozen solid', 'cold', 'elemental', 2, [{ type: 'control', flags: { immobile: true, noAttack: true } }], { tags: ['cold'] }),

  // The Hollow
  slimed: d('Slimed', 'slow', 'physical', 3, [mod(slow(0.3))]),
  wounded: d('Wounded', 'bleed', 'physical', 3, [bleed(1, 1)]),
  disoriented: d('Disoriented', 'blind', 'psychological', 4, [mod(miss(0.25))]),
  bonefracture: d('Bone fracture', 'break', 'physical', 6, [mod(armour(2))]),
  offbalance: d('Off balance', 'daze', 'physical', 3, [mod(slowHands(0.3))]),
  knockeddown: d('Knocked down', 'daze', 'physical', 1, [{ type: 'control', flags: { noAttack: true } }]),
  crushed: d('Crushed', 'break', 'physical', 5, [mod(slow(0.2), armour(2))]),
  ripped: d('Ripped', 'bleed', 'physical', 4, [bleed(1, 1, { perStack: true })], { stack: { policy: 'stack', max: 3 } }),
  bruised: d('Bruised', 'break', 'physical', 5, [mod(armour(1))]),
  dazed: d('Dazed', 'daze', 'physical', 0.6, [{ type: 'control', flags: { noAttack: true } }]),
  choked: d('Choked', 'drain', 'environmental', 8, [drain()]),
  mossbound: d('Mossbound', 'root', 'environmental', 4, [mod(slow(0.2), slowHands(0.2))]),
  venom: d('Venom', 'poison', 'elemental', 5, [{ type: 'periodic', every: 1, resource: 'health', amount: -1, damage: 'poison' }]),
  corroded: d('Corroded', 'break', 'elemental', 6, [mod(['defense', 'addPct', -0.5])]),
  souldrained: d('Soul drained', 'drain', 'magical', 20, [mod(['maxEnergy', 'flat', -20])]),
  // The Sunken Cavern
  sandblind: d('Sandblind', 'blind', 'environmental', 5, [mod(miss(0.25), ['vision', 'addPct', -0.35])]),
  scorched: d('Scorched', 'fire', 'elemental', 4, [burn(1, 2)]),
  lacerated: d('Lacerated', 'bleed', 'physical', 3, [bleed(1, 2)]),
  trampled: d('Trampled', 'slow', 'physical', 6, [mod(slow(0.2)), drain()]),
  brittle: d('Brittle', 'break', 'physical', 8, [mod(['heavyDamageTaken', 'addPct', 0.5])]),
  haunted: d('Haunted', 'curse', 'magical', 15, [mod(lessHealing(0.5))]),
  // The Ember Vent
  burning: d('Burning', 'fire', 'elemental', 3, [burn(1, 2)]),
  overheated: d('Overheated', 'fire', 'elemental', 10, [mod(['energyCost', 'addPct', 0.5])]),
  ignited: d('Ignited', 'fire', 'elemental', 4, [burn(1, 2), mod(lessHealing(0.5))]),
  moltenwound: d('Molten wound', 'fire', 'elemental', 4, [burn(1, 2), mod(['defense', 'addPct', -0.3])]),
  // The Smoke Peak
  electrified: d('Electrified', 'shock', 'elemental', 4, [{ type: 'periodic', every: 2, resource: 'energy', amount: -1 }, interrupt(2)]),
  // Nights on the farm
  thorned: d('Thorned', 'bleed', 'physical', 5, [bleed(1, 1, { when: 'moving' })]),
  dazzled: d('Dazzled', 'blind', 'psychological', 3, [mod(miss(0.3))]),
  frightened: d('Frightened', 'curse', 'psychological', 5, [mod(['attackMult', 'addPct', -0.25])]),
  frostbite: d('Frostbite', 'cold', 'elemental', 4, [mod(slow(0.25), slowHands(0.25))], { tags: ['cold'] }),
  // Duskmarch
  rootbound: d('Rootbound', 'root', 'environmental', 3, [mod(slow(0.6))]),
  rot: d('Rot', 'curse', 'magical', 15, [mod(lessHealing(0.5))]),
  // Bosses: longer, stronger, and each its own
  rootinfection: d('Root infection', 'poison', 'environmental', 10, [drain(3), bleed(2, 1)]),
  overgrown: d('Overgrown', 'root', 'environmental', 5, [{ type: 'chain', statuses: ['rooted'] }, mod(slowHands(0.3))]),
  drowning: d('Drowning', 'drain', 'environmental', 9, [drain(3), interrupt(3)]),
  ancientcurse: d('Ancient curse', 'curse', 'magical', 15, [mod(lessHealing(0.5), ['maxHpMult', 'addPct', -0.25])]),
  deathmark: d('Death mark', 'mark', 'magical', 8, [mod(['damageTaken', 'addPct', 0.3])]),
  soulshackled: d('Soul shackled', 'curse', 'magical', 10, [drain(3), mod(['resist_arcane', 'flat', -0.25])]),
  deepfreeze: d('Deep freeze', 'cold', 'elemental', 6, [{ type: 'modify', perStack: true, mods: [slow(0.15)] }, { type: 'threshold', at: 4, becomes: 'frozensolid' }],
    { tags: ['cold'], stack: { policy: 'stack', max: 4 } }),
  prismatic: d('Prismatic fracture', 'mark', 'magical', 10, [{ type: 'pick', choices: [[['resist_fire', 'flat', -0.5]], [['resist_frost', 'flat', -0.5]], [['resist_poison', 'flat', -0.5]], [['resist_shock', 'flat', -0.5]]] }]),
  infernalburn: d('Infernal burn', 'fire', 'elemental', 5, [burn(1, 4), mod(lessHealing(0.5))]),
};

// Which creature gives which, and how: chance per landed hit (bosses 1), charge: only a charge's hit,
// type: the damage type of its blows (data/damage.js; physical if not given).
const c = (status, chance = 0.3, more = {}) => ({ status, chance, ...more });
export const AFFLICTIONS = {
  slime: c('slimed'), mite: c('wounded', 0.15), bat: c('disoriented'), skeleton: c('bonefracture'),
  beetle: c('offbalance', 1, { charge: true }), boar: c('knockeddown', 0.25), ram: c('crushed'), gloomhound: c('ripped', 0.5),
  crab: c('bruised'), mole: c('dazed'), puff: c('choked'), mossslime: c('mossbound'), serpent: c('venom', 0.35, { type: 'poison' }),
  spitter: c('corroded'), wisp: c('souldrained', 0.25, { type: 'arcane' }), shellback: c('bruised'),
  wraith: c('sandblind'), rex: c('scorched', 0.35, { type: 'fire' }), scuttler: c('lacerated'), bull: c('trampled'),
  dustdevil: c('sandblind'), sandspitter: c('brittle'), shade: c('haunted', 0.3, { type: 'arcane' }),
  sprite: c('burning', 0.35, { type: 'fire' }), golem: c('overheated', 0.3, { type: 'fire' }), hound: c('ignited', 0.35, { type: 'fire' }),
  magmaram: c('crushed'), lurker: c('moltenwound', 0.35, { type: 'fire' }), emberslime: c('burning', 0.35, { type: 'fire' }),
  ashswarm: c('choked'), cragspitter: c('brittle'), cragshell: c('crushed'), stormwing: c('electrified', 0.35, { type: 'shock' }),
  bramble: c('thorned'), moth: c('dazzled'), gourd: c('frightened'), frostwisp: c('frostbite', 0.3, { type: 'frost' }),
  bristle: c('knockeddown', 0.25), wasp: c('venom', 0.35, { type: 'poison' }), stump: c('rootbound'), rattler: c('bonefracture'),
  shambler: c('rot'), haunt: c('souldrained', 0.25, { type: 'arcane' }),
  rootgnawer: c('rootinfection', 1), mossmother: c('overgrown', 1), drownedregent: c('drowning', 1), tombking: c('ancientcurse', 1, { type: 'arcane' }),
  thornback: c('thorned', 1),   // 203
  sunlessking: c('frightened', 1, { type: 'arcane' }),   // 279
  gravewarden: c('deathmark', 1, { type: 'arcane' }), boneabbot: c('soulshackled', 1, { type: 'arcane' }), rimehorn: c('deepfreeze', 1, { type: 'frost' }),
  prismgolem: c('prismatic', 1, { type: 'arcane' }), emberwyrm: c('infernalburn', 1, { type: 'fire' }),
};
