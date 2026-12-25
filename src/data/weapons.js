// Combat expansion, part 1 (v36): weapons, rings and mine boots. Stardew by role, original names. The creatures are in data/monsters.js.
// Weapon damage is Stardew's average damage scaled to our old blade (Stardew's rusty sword, 2 to 5, is our 3).
// kind: sword (balanced), dagger (fast, weak, short reach), club (slow, strong, long reach, heavy knockback).
// name: the weapon slot's short label in the hotbar (the weapon's own name is too long for the slot).
export const WEAPON_KINDS = {
  sword:  { name: 'Sword',  cooldown: 0.3,  reach: 16, knock: 160 },
  dagger: { name: 'Dagger', cooldown: 0.16, reach: 13, knock: 90 },
  club:   { name: 'Club',   cooldown: 0.6,  reach: 18, knock: 260 },
  staff:  { name: 'Staff',  cooldown: 0.45, reach: 24, knock: 200 },   // v402 (roadmap 128d): two-handed, the longest reach; blunt like a club
};
// v227: each weapon kind's special move (systems/specials.js), Stardew's: the sword blocks (its cooldown 1.5 s), the
// dagger stabs fast (3 s), the club leaps and slams the ground around you (6 s).
// sword: block, seconds it holds; after, seconds you cannot be hurt once it turns a hit; knock, how hard it throws back.
// dagger: stabs, how many; every, seconds between them; mult, each stab's share of the weapon's damage; reach in px.
// club: windup, seconds in the air; radius in px; mult of the weapon's damage; stun, seconds the monsters stand dazed.
export const SPECIALS = {
  sword:  { name: 'Block',        cooldown: 1.5, block: 0.6, after: 0.5, knock: 220 },
  dagger: { name: 'Quick stab',   cooldown: 3,   stabs: 4, every: 0.08, mult: 0.6, reach: 18 },
  club:   { name: 'Ground slam',  cooldown: 6,   windup: 0.35, radius: 40, mult: 1, stun: 1 },
  staff:  { name: 'Sweep',        cooldown: 5,   radius: 30, mult: 0.8, knock: 1.8 },   // v402: a wide sweep that throws everything back
};

export const WEAPONS = {
  oldblade:   { name: 'Old blade',        kind: 'sword',  damage: 3 },    // rusty sword, the one you start with
  shortsword: { name: 'Steel shortsword', kind: 'sword',  damage: 5 },    // steel smallsword 4-8
  saber:      { name: 'Silver saber',     kind: 'sword',  damage: 10 },   // silver saber 8-15
  cutlass:    { name: 'Hollow cutlass',   kind: 'sword',  damage: 11 },   // cutlass 9-17
  greatsword: { name: 'Greatsword',       kind: 'sword',  damage: 22, slow: true },   // claymore 20-32, slower
  // v402 (roadmap 128d): staffs, two-handed with the longest reach (Stardew has none; damage between its clubs and swords at each depth)
  ashstaff:     { name: 'Ash staff',     kind: 'staff', damage: 7 },
  thornstaff:   { name: 'Thorn staff',   kind: 'staff', damage: 14 },
  crystalstaff: { name: 'Crystal staff', kind: 'staff', damage: 24 },
  knife:      { name: 'Paring knife',     kind: 'dagger', damage: 2 },    // carving knife 1-3
  dirk:       { name: 'Iron dirk',        kind: 'dagger', damage: 3 },    // iron dirk 2-4
  shank:      { name: 'Burrow shank',     kind: 'dagger', damage: 8 },    // burglar's shank 7-12
  club:       { name: 'Oak club',         kind: 'club',   damage: 11 },   // wood club 9-16
  mallet:     { name: 'Stone mallet',     kind: 'club',   damage: 17 },   // wood mallet 15-24
  duneblade:  { name: 'Dune blade',       kind: 'sword',  damage: 32 },   // v38: obsidian edge 30-45, from cavern chests and monsters
  sunbrand:   { name: 'Sunbrand',         kind: 'sword',  damage: 40 },   // 279: the Sunless King's, at the foot of the Sunless Stair: between Stardew's obsidian edge (30-45) and its lava katana (55-64)
  mitefang:   { name: 'Mite fang',        kind: 'dagger', damage: 13 },   // v37: insect head 10-20, the lodge's reward for 80 mites
  gravewarden: { name: 'Gravewarden blade', kind: 'sword', damage: 21, undead: 2 },   // 97a: bone sword 20-30, from Mournfield's crypt; 240: twice as hard against the dead (was half again), as the bug killer is against bugs, so it beats the dune blade there and nowhere else
};

// Each kill: a small chance of a weapon or ring from the floor's pool (Stardew: monsters rarely drop rings and weapons).
export const RARE_DROP = 0.01;

// Rings (Stardew's: ruby +10% attack, topaz +1 defense, aquamarine crits, jade crit power, vampire healing,
// slime charmer, burglar's double drops, glow ring light). Two worn at once. sell: Stardew's prices.
export const RINGS = {
  emberring: { name: 'Ember ring',  sell: 300, desc: 'Weapons hit 10% harder.' },
  stonering: { name: 'Stone ring',  sell: 300, desc: '1 more defense.' },
  tidering:  { name: 'Tide ring',   sell: 300, desc: 'A tenth more of your hits are critical (double damage).' },
  mossring:  { name: 'Moss ring',   sell: 300, desc: 'Critical hits do half again as much.' },
  leechring: { name: 'Leech ring',  sell: 500, desc: 'Each monster you defeat gives back 2 health.' },
  slimeward: { name: 'Slime ward',  sell: 350, desc: 'Slimes cannot hurt you.' },
  thiefring: { name: "Thief's ring", sell: 500, desc: 'Monsters drop twice as much.' },
  glowring:  { name: 'Glow ring',   sell: 100, desc: 'A wider pool of light in the Hollow.' },
  blastring: { name: 'Blast ring',  sell: 1000, desc: 'Monsters you defeat burst, hurting monsters and breaking rocks around them.' },   // v37: napalm ring
  savagering: { name: 'Savage ring', sell: 1000, desc: 'After each monster you defeat, you move faster for 3 seconds.' },   // v230: Stardew's savage ring, the lodge's reward for 150 Hollow chargers
  bracering:  { name: 'Brace ring',  sell: 750,  desc: 'Your sword holds a block twice as long.' },   // v230: the lodge's reward for 60 vent chargers
  shellring:   { name: 'Shell ring',  sell: 400,  desc: '3 more defense.' },   // v258: Stardew's crabshell ring (+5; ours fitted to the stone ring's +1), the lodge's reward for 60 shellbacks
  noonring:    { name: 'Noon ring',   sell: 1000, desc: 'From 6 am to 6 pm, your weapons hit 15% harder.' },   // 279: what the middle sister hid; Stardew's ruby ring (10%), more of it for half the day
  mournring:   { name: "Mourner's ring", sell: 500, desc: 'Your hits on the dead do a quarter more.' },   // 137d: the lodge's reward for 150 Duskmarch creatures; Stardew's crusader enchantment (half again on the undead) at half strength, as a ring
  guardring:   { name: 'Guardian ring', sell: 750, desc: 'Now and then when you are hit, a guard settles round you and soaks up the next 20 damage.' },   // 137i: Stardew's Yoba ring (sometimes shields the wearer), a deep rare drop
  umbriteband: { name: 'Umbrite band', sell: 1000, counts: ['emberring', 'glowring'], desc: 'Works as an ember ring and a glow ring at once.' },   // v251 (85b): Stardew's iridium band; counts: the rings it stands for
};
export const NOON = { from: 6 * 60, to: 18 * 60, mult: 1.15 };   // 279: the noon ring
export const MOURN = 1.25;   // 137d: the mourner's ring on the dead
export const GUARD = { chance: 0.1, status: 'guarded' };   // 137i: the guardian ring: a hit's chance to raise its guard (data/statuses.js)
export const RING_ITEMS = Object.fromEntries(Object.entries(RINGS).map(([k, r]) => [k, { name: r.name, sell: r.sell, material: true, ring: true }]));

// The first time you reach these floors you find something (Stardew: treasure on every tenth floor).
export const FLOOR_FINDS = {
  5: 'knife', 10: 'shortsword', 15: 'stonering', 20: 'club', 25: 'saber', 30: 'tunnelboots', 35: 'emberring',
  40: 'cutlass', 45: 'glowring', 55: 'mallet', 60: 'emberboots', 65: 'tidering', 70: 'greatsword', 80: 'deepboots',
};
// Rare drops by depth.
export const DROP_POOL = (f, zone) => (zone === 'cavern' || zone === 'vent' || zone === 'peak' ? ['duneblade', 'leechring', 'thiefring', 'guardring'] : [
  ...(f >= 3 ? ['dirk'] : []), ...(f >= 12 ? ['slimeward', 'mossring'] : []), ...(f >= 30 ? ['leechring', 'thiefring'] : []), ...(f >= 50 ? ['shank', 'guardring'] : []),
]);
