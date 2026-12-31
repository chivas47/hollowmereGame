// Every creature you can fight: its stats, where it lives, how it moves and what it drops, one entry each.
// Stardew by role, original names. A balance patch edits the numbers here and nothing else.
//
// Stats (hp, dmg, speed) are plain numbers so they can be read, diffed and tuned:
//   n                 the same on every floor
//   [base, every]     base + 1 for every `every` floors (floor 30 with [12, 3] is 12 + 10 = 22); every 1 is +1 a
//                     floor, 0.5 is +2 a floor
//   [base, every, cap] the same, the growth stopping at `cap`
//   v365: damage follows Stardew by role and stops growing: a Hollow kind's [base, every, cap] runs from Stardew's
//   mine numbers at its first floor (5 for a slime) to 10-22 at most by floor 120; the Cavern, Vent and Peak kinds are
//   [0, every, cap] on their strength (100-190), Stardew's Skull Cavern and volcano, 15-32. Before, +1 a floor with no
//   cap made floor 50 hit for 30-65.
// `floor` is the Hollow-floor strength: a Hollow floor's number, or the Cavern's, Vent's or Peak's eff (data/cavern.js,
// forge.js, nuts.js). statsAt() is the one place they are worked out. A charger's health is multiplied by its
// `tough` (CHARGE.tough).
//
// zones: where it spawns (ZONES below). from / to: the Hollow floors it lives on (only with 'hollow').
// move: how it fights (systems/monsters.js; the Bestiary's data/bestiary.js HOW). xp: combat XP a defeat gives.
// gait: how it carries itself on foot (data/gaits.js): a zombie lurches, a skeleton rattles. None: an even walk.
// color: its body colour (slimes take theirs from the floor); glow: a second colour (a spitter's glob, a wisp's light).
// weight: how often it is picked among the kinds of a floor (default 1, all equal; 2 is twice as often, 0.25 a
//   quarter as often). A number, or one per zone ({ hollow: 1, vent: 0.3 }; zones left out count 1). v353: any of
//   those can instead be bands by depth, [[from, w], ...] in rising order: from that floor of its zone down (a Hollow,
//   Cavern, Vent or Peak floor number, not the strength), w applies, so { hollow: [[1, 2], [30, 1], [60, 0.5]] } is
//   common early and rare deep; floors above the first band take the first band's weight. spawnShare() gives the
//   resulting odds, and tools/monster_stats.mjs prints them.
// boss: a named guardian (systems/monsters.js spawnBoss): drawn in its own art (266, data/sprites.js GUARDIANS; until it loads,
//   as `shape` `scale` times as big), with a health bar, boss music; body (267): px either side of its middle that your blows
//   land on, only to overrule the width measured from its art (data/guardianSheet.js; what it touches is no wider for it);
//   while it lives; each time its health falls past a share in `marks` it calls up `calls` [kind, n] round it; below
//   `rage` of its health it moves at `rageSpeed`. callLines: what you are told at each mark (264: each begins a stage of the fight, systems/lairs.js).
// notice: how near you come (px) before it notices you: it chases (or keeps its distance, or comes up from under
//   the floor), cries its alert and is heard fading in and out. Default NOTICE; a balance patch can give a kind its
//   own (Stardew's bats and ghosts sense you from further off than its slow crawlers).
// knockback: how far a blow pushes it, times the usual (default 1; 0.5 half as far, 0 not at all: Stardew's heavy
//   golems and guardians barely move). Every push it takes is scaled: swings, bombs, the blast ring, a sword's block.
// mound: what a burrower's mound looks like, 'earth' (the default) or 'lava'.
// loot: rows of [item, chance, min, max], each rolled on its own at every defeat (data/loot.js rollLoot); Stardew by
// role: each kind drops a material of its own and sometimes the ore of its floors.
// statuses: what it is born with (data/statuses.js), put on when it appears (137i: the Prism Golem reflects, a haunt drains).
// tags: the families rules read (TAGS below), so a ring or an enchantment covers every kind of a family, new ones too.
// voice: the family of sounds it makes (VOICES below; its cries are the `<voice>Alert` and `<voice>Death` effects in
// data/audio.js).

// ---- how each way of fighting works (systems/monsters.js) ----

// v228 (roadmap 80b): chargers (move 'charge'). Within `range` px and rested, a charger stops and winds up (it flashes
// and shakes: the tell) for `windup` s, then rushes the way you were at `rush` px/s for `time` s, hurting CHARGE.hit
// times as much on contact, `times` rushes in a row. Then it stands winded for `recover` s, open to hits; one that hits
// a wall, or is blocked by the sword, stands dazed for `stun` s. Between charges it walks after you at its speed and
// rests CHARGE.rest s. v266 (88a, Nuno): a rush steers after you at up to `turn` radians a second; chargers have `tough`
// times the health of a walker of their floors (not blade resistance, which is the shellbacks' trait). A charger with
// `burrow` (the burrow beetle) travels under the floor between rushes like a burrower and winds up as soon as it is up.
export const CHARGE = { range: 72, hit: 1.5, rest: 2, stun: 1.6, turn: 2.4, tough: 2 };
const charger = (o) => ({ move: 'charge', range: CHARGE.range, times: 1, stun: CHARGE.stun, tough: CHARGE.tough, ...o });

// v253 (85d1):
// mimic: sits as a rock until you step within MIMIC.wake px or hit it; the first hit only cracks its shell (Stardew's
//   rock crab). disguise: its colour asleep (the gourd lurker is a pumpkin); 423: with a tip of its own, as the shared
//   line for a mimic speaks of rocks.
// burrow: moves under the floor as a mound (no hits either way), comes up within BURROW.rise px or after BURROW.under s
//   with a BURROW.tell s shake, stays up BURROW.up s, then sinks for BURROW.sink s (Stardew's duggy).
// swarm: a pack of `pack` [min, max] in one spawn slot, weak and quick, weaving as it comes (Stardew's dust sprites).
//   fly: true lets a swarm pass over walls.
export const MIMIC = { wake: 20 };
export const BURROW = { rise: 14, under: 4, tell: 0.5, up: 1.6, rest: 2.5, sink: 0.45 };
// v255 (85e1): shooters keep between SHOOT.near and SHOOT.far px from you; every SHOOT.every s they glow for SHOOT.tell s,
// then spit a glob at SHOOT.speed px/s that lasts SHOOT.life s and hurts as the shooter's own damage. The sword's block
// sends it back, and a glob sent back hits monsters for SHOOT.back times its damage.
export const SHOOT = { near: 48, far: 96, every: 2.4, tell: 0.45, speed: 95, life: 2, hit: 7, back: 0.75 };
// v256 (85e2): splitters (Stardew's big slimes) hop like slimes, drawn SPLIT.scale times as big; a defeat splits one into
// SPLIT.n small ones with SPLIT.hp of its health and SPLIT.xp of its XP, which do not split again. Each rolls its loot.
export const SPLIT = { n: 2, hp: 0.4, xp: 0.5, scale: 1.5, spread: 8 };
// 283: the room creatures leave each other (systems/bodies.js giveWay): share of their two bodies' widths side by side,
// deep: how much of that one behind the other (they overlap on screen as they would on the ground), speed: px a second.
export const CROWD = { share: 0.9, deep: 0.6, speed: 60 };
// v257 (85f): phase (Stardew's ghosts): drifts through walls, PHASE.solid s solid then PHASE.faint s faded, when nothing
// touches it either way; it flickers in the last PHASE.flicker s. armored (Stardew's armored bug): swords and daggers do
// ARMOR of their damage (Nuno: a quarter); clubs, bombs, the blast ring and globs sent back do it all.
export const PHASE = { solid: 2.2, faint: 1.6, flicker: 0.4 };
export const ARMOR = 0.25;

// ---- where they live ----
// hollow: the Hollow, floors from..to. cavern: the Sunken Cavern. vent: the Ember Vent and the Smoke Peak.
// wildfarm: the wild farm after dark (systems/farmPerks.js). night: the seasonal night creatures on every farm and the
// Wilds, one a season (systems/nightfolk.js). duskmarch: Gloamwood, the Tangle and Mournfield (data/duskmarch.js
// DUSK_CREATURES and NIGHT); `lives` is its Bestiary line.
// v347: lair: a boss's own room, where its place sets it (never drawn by a floor's spawns); `lives` is its line.
export const ZONES = ['hollow', 'cavern', 'vent', 'peak', 'wildfarm', 'night', 'duskmarch', 'lair'];   // v390 (roadmap 123a): the Smoke Peak has its own creatures
const WOODS_LINE = 'Lives in Gloamwood, the Tangle and the Briarwild, west of the village, by day and night.';
const GRAVE_LINE = 'Rises from the graves of Mournfield, west of the town, after dark.';

// v346: families for rules. slime: the slime ward keeps them off you. bug: the bug killer enchantment doubles damage
// to them (Stardew's bug killer works on every insect). undead: the crusader's enchantment and the gravewarden blade
// hurt them more. A kind can have several tags, or none.
export const TAGS = ['slime', 'bug', 'undead'];
// v346: the families of creature sounds. Each needs an `<voice>Alert` (it notices you) and a `<voice>Death` (its cry as
// it falls, under the defeat chime) in data/audio.js and audio/sfx.js.
export const VOICES = ['slime', 'bug', 'beast', 'bone', 'ghost', 'ember', 'plant'];

// v352: spawn weights and notice distances set by role (Nuno). Weights: swarms 0.4 (a pack is 4 to 5 bodies in
// one pick, so even weights made them a third of a floor), signature and tanky kinds 0.5, mid-difficulty 0.6 to 0.7,
// everyday kinds 1; the pebble crab 0.5 so floors 1 and 2 are not half mimics. Notice: flyers 160, ghosts, wasps and
// spitters 140 (beyond SHOOT.far), chargers 128 (before CHARGE.range), burrowers 96 (they ambush), slow crawlers and
// tanks 80, the Gravewarden 200 (its chamber); the rest NOTICE.
// 323: a guardian shut in with you knows where you are from any corner of its room (LAIRWIDE: further than any lair is
// across); at 200 to 220 px it stood idle as soon as you backed off. The Gravewarden's crypt goes on past its chamber.
const LAIRWIDE = 640;
// v354: weights by depth in the Hollow (Stardew's mines change their mix as you go down): the first floors' kinds
// fade deeper (slimes 2 to 0.3, mites, burrow beetles, tusk boars), and kinds that arrive deep start rare on their
// first floors and grow commoner (bone walkers, serpents, gloom hounds, spitters, shellbacks).
// v355: knockback by weight (scripted duels, a standing farmer, checked each): light flyers and swarms 1.3; the
// beetle, boars, pebble crab and sand wraith 0.7; rams, the sand bull, shellbacks and the barrow shambler 0.5; the
// magma ram and crag shellback 0.4; the ember golem 0.3; the lava lurker 0 (it sits in its pool). The hounds keep 1:
// a strong blow drives a charging hound into a wall, which dazes it, and lighter knockback made their fights three
// times as long. The Gravewarden keeps 1 until its fight is played through.
// The order here is the Bestiary's within a zone (data/bestiary.js sorts by zone, then by first floor).
export const MONSTERS = {
  // v36: the Hollow by floor (Stardew: slimes and bugs early, bats from 30, skeletons around 70, serpents deep).
  slime:    { name: 'Slime', zones: ['hollow', 'wildfarm'], tags: ['slime'], voice: 'slime', weight: { hollow: [[1, 2], [20, 1], [50, 0.5], [80, 0.3]] }, from: 1, move: 'hop', hp: [3, 3], dmg: [5, 10, 8], speed: [18, 0.5, 20], xp: 3,
    loot: [['gel', 0.75, 1, 2], ['copper', 0.05, 1, 1]] },
  mite:     { name: 'Hollow mite', zones: ['hollow'], tags: ['bug'], voice: 'bug', weight: [[3, 1.2], [30, 0.7], [60, 0.4]], notice: 80, from: 3, move: 'crawl', hp: [2, 5], dmg: [4, 12, 6], speed: 14, xp: 2, color: '#6b4a2b',
    loot: [['chitin', 0.5, 1, 1], ['fiber', 0.2, 1, 1]] },
  bat:      { name: 'Cave bat', zones: ['hollow', 'cavern'], tags: [], voice: 'beast', knockback: 1.3, notice: 160, from: 12, move: 'fly', hp: [4, 4], dmg: [6, 8, 10], speed: [34, 1, 16], xp: 6, color: '#4a3b5a',
    loot: [['leatherwing', 0.5, 1, 1], ['coal', 0.15, 1, 1]] },
  skeleton: { name: 'Bone walker', zones: ['hollow', 'cavern'], tags: ['undead'], voice: 'bone', weight: { hollow: [[30, 0.6], [45, 1]] }, from: 30, move: 'walk', gait: 'rattle', hp: [12, 3], dmg: [10, 15, 6], speed: 22, xp: 15, color: '#e8e0d0',
    loot: [['boneshard', 0.6, 1, 2], ['iron', 0.2, 1, 1]] },
  // v38: the Sunken Cavern's own (Stardew's mummies and pepper rex). v39: the Ember Vent's (magma sprites and golems).
  wraith:   { name: 'Sand wraith', zones: ['cavern'], tags: ['undead'], voice: 'bone', knockback: 0.7, move: 'walk', gait: 'sway', hp: [30, 3], dmg: [0, 5, 30], speed: 18, xp: 25, color: '#d9c39a',
    loot: [['boneshard', 0.4, 1, 1], ['cloth', 0.1, 1, 1], ['wispsilk', 0.05, 1, 1]] },
  rex:      { name: 'Scorch rex', zones: ['cavern', 'peak'], tags: [], voice: 'beast', weight: 0.7, notice: 160, move: 'fly', gait: 'swoop', hp: [22, 4], dmg: [0, 7, 24], speed: 40, xp: 30, color: '#c8352f',
    loot: [['sunmote', 0.25, 1, 1], ['coal', 0.4, 1, 1]] },
  sprite:   { name: 'Magma sprite', zones: ['vent'], tags: [], voice: 'ember', notice: 160, move: 'fly', hp: [30, 4], dmg: [0, 8, 22], speed: 46, xp: 35, color: '#e9862a',
    loot: [['cinder', 0.5, 1, 1], ['sunmote', 0.1, 1, 1]] },
  golem:    { name: 'Ember golem', zones: ['vent'], tags: [], voice: 'ember', knockback: 0.3, weight: 0.6, notice: 80, move: 'walk', gait: 'stomp', hp: [60, 2], dmg: [0, 7, 26], speed: 14, xp: 45, color: '#5a3a30',
    loot: [['cinder', 0.8, 1, 2], ['gold', 0.1, 1, 1]] },
  // v251: sunmote too, so the Hollow has one (Stardew: solar essence from its mines' ghosts).
  serpent:  { name: 'Hollow serpent', zones: ['hollow', 'cavern', 'peak'], tags: [], voice: 'beast', weight: { hollow: [[50, 0.4], [70, 0.7]], cavern: 0.6, peak: 0.5 }, notice: 160, from: 50, move: 'fly', gait: 'slither', hp: [20, 2], dmg: [12, 12, 12], speed: 44, xp: 20, color: '#5f8a4a',
    loot: [['gloommote', 0.1, 1, 1], ['sunmote', 0.1, 1, 1], ['violet', 0.05, 1, 1]] },

  // v228: chargers, their stats beside the walkers of the same floors.
  beetle:     { name: 'Burrow beetle', zones: ['hollow'], tags: ['bug'], voice: 'bug', knockback: 0.7, weight: [[6, 1], [50, 0.6]], notice: 128, from: 6, ...charger({ burrow: true, windup: 0.5, rush: 110, time: 0.4, recover: 0.8 }), hp: [4, 4], dmg: [5, 12, 7], speed: 16, xp: 4, color: '#5a4a6a',
    loot: [['chitin', 0.4, 1, 1], ['copper', 0.2, 1, 1]] },
  boar:       { name: 'Tusk boar', zones: ['hollow'], tags: [], voice: 'beast', knockback: 0.7, weight: [[15, 1], [70, 0.7]], notice: 128, from: 15, ...charger({ windup: 0.6, rush: 140, time: 0.6, recover: 0.9 }), hp: [8, 3], dmg: [7, 10, 9], speed: 18, xp: 8, color: '#7a5a3a',
    loot: [['coal', 0.25, 1, 1], ['boneshard', 0.2, 1, 1]] },
  ram:        { name: 'Stone ram', zones: ['hollow'], tags: [], voice: 'beast', knockback: 0.5, weight: 0.6, notice: 128, from: 35, ...charger({ windup: 0.7, rush: 150, time: 0.7, recover: 0.9, stun: 2 }), hp: [18, 3], dmg: [10, 12, 8], speed: 16, xp: 16, color: '#9a928a',
    loot: [['iron', 0.3, 1, 1], ['stone', 0.5, 2, 3]] },
  gloomhound: { name: 'Gloom hound', zones: ['hollow'], tags: [], voice: 'beast', weight: [[60, 0.3], [75, 0.5]], notice: 128, from: 60, ...charger({ windup: 0.45, rush: 160, time: 0.45, recover: 0.9, times: 2 }), hp: [26, 2], dmg: [12, 12, 8], speed: 24, xp: 22, color: '#3a3550',
    loot: [['gloommote', 0.15, 1, 1], ['gold', 0.2, 1, 1]] },
  scuttler:   { name: 'Dune scuttler', zones: ['cavern'], tags: ['bug'], voice: 'bug', notice: 128, ...charger({ windup: 0.35, rush: 150, time: 0.35, recover: 0.6 }), hp: [20, 4], dmg: [0, 6, 24], speed: 20, xp: 20, color: '#c9a36a',
    loot: [['chitin', 0.4, 1, 1], ['copper', 0.4, 1, 1]] },
  bull:       { name: 'Sand bull', zones: ['cavern'], tags: [], voice: 'beast', knockback: 0.5, weight: 0.5, notice: 128, ...charger({ windup: 0.8, rush: 170, time: 0.9, recover: 1.1 }), hp: [40, 3], dmg: [0, 5, 32], speed: 16, xp: 32, color: '#a5753f',
    loot: [['boneshard', 0.3, 1, 1], ['iron', 0.3, 1, 1]] },
  hound:      { name: 'Cinder hound', zones: ['vent'], tags: [], voice: 'beast', notice: 128, ...charger({ windup: 0.4, rush: 170, time: 0.5, recover: 0.8, times: 2 }), hp: [28, 4], dmg: [0, 7, 26], speed: 26, xp: 34, color: '#5a2a22',
    loot: [['cinder', 0.4, 1, 1], ['gloommote', 0.1, 1, 1]] },
  magmaram:   { name: 'Magma ram', zones: ['vent'], tags: [], voice: 'beast', knockback: 0.4, weight: 0.5, notice: 128, ...charger({ windup: 0.8, rush: 150, time: 0.8, recover: 1, stun: 2.2 }), hp: [70, 2], dmg: [0, 6, 30], speed: 14, xp: 48, color: '#4a3430',
    loot: [['cinder', 0.8, 1, 1], ['umbrite', 0.03, 1, 1]] },

  // v253 (85d1): mimic, burrow and swarm, kept to bands of floors (Stardew's rock crabs, duggies and dust sprites).
  crab:  { name: 'Pebble crab', zones: ['hollow'], tags: [], voice: 'bug', knockback: 0.7, weight: 0.5, from: 1, to: 40, move: 'mimic', gait: 'sidle', hp: [6, 3], dmg: [5, 15, 3], speed: 16, xp: 4, color: '#8a7a6a',
    loot: [['chitin', 0.4, 1, 1], ['stone', 0.6, 2, 4], ['copper', 0.15, 1, 1]] },
  mole:  { name: 'Burrow mole', zones: ['hollow'], tags: [], voice: 'beast', weight: 0.7, notice: 96, from: 8, to: 35, move: 'burrow', hp: [5, 4], dmg: [6, 15, 3], speed: 34, xp: 5, color: '#6a5040',
    loot: [['fiber', 0.3, 1, 1], ['copper', 0.25, 1, 1], ['geode', 0.03, 1, 1]] },
  puff:  { name: 'Soot puffs', zones: ['hollow'], tags: [], voice: 'ember', knockback: 1.3, weight: 0.4, from: 40, to: 80, move: 'swarm', pack: [4, 5], hp: [2, 10], dmg: [5, 20, 3], speed: 42, xp: 3, color: '#3d3833',
    loot: [['coal', 0.3, 1, 1], ['quartz', 0.03, 1, 1]] },
  // v254 (85d2): the same three in the deep dungeons, beside their dungeon's other kinds (Stardew: lava lurks).
  lurker:    { name: 'Lava lurker', zones: ['vent'], tags: [], voice: 'ember', knockback: 0, weight: 0.7, notice: 96, move: 'burrow', mound: 'lava', hp: [40, 4], dmg: [0, 8, 22], speed: 40, xp: 40, color: '#a8352a',
    loot: [['cinder', 0.5, 1, 1], ['sunmote', 0.15, 1, 1]] },
  dustdevil: { name: 'Dust devils', zones: ['cavern'], tags: [], voice: 'ghost', knockback: 1.3, weight: 0.4, move: 'swarm', pack: [4, 5], hp: [8, 10], dmg: [0, 10, 16], speed: 46, xp: 8, color: '#c9a36a',
    loot: [['stone', 0.3, 1, 2], ['copper', 0.1, 1, 1]] },
  ashswarm:  { name: 'Ash swarm', zones: ['peak'], tags: [], voice: 'ember', knockback: 1.3, weight: 0.4, move: 'swarm', pack: [4, 5], hp: [12, 10], dmg: [0, 9, 18], speed: 46, xp: 10, color: '#6a5a58',
    loot: [['cinder', 0.2, 1, 1], ['sunmote', 0.03, 1, 1]] },

  // v255 (85e1): shooters (Stardew's shooting mages and squid kids).
  spitter:     { name: 'Hollow spitter', zones: ['hollow'], tags: [], voice: 'ghost', weight: [[70, 0.4], [85, 0.6]], notice: 140, from: 70, move: 'shoot', hp: [18, 3], dmg: [10, 15, 6], speed: 20, xp: 18, color: '#5a4a6a', glow: '#b07ae0',
    loot: [['sunmote', 0.2, 1, 1], ['gold', 0.1, 1, 1]] },
  sandspitter: { name: 'Sand spitter', zones: ['cavern'], tags: [], voice: 'bug', weight: 0.6, notice: 140, move: 'shoot', hp: [26, 4], dmg: [0, 6, 24], speed: 22, xp: 26, color: '#b08a5a', glow: '#e9c46a',
    loot: [['sunmote', 0.25, 1, 1], ['gold', 0.15, 1, 1]] },
  cragspitter: { name: 'Crag spitter', zones: ['peak'], tags: [], voice: 'ember', weight: 0.6, notice: 140, move: 'shoot', hp: [32, 4], dmg: [0, 6, 26], speed: 22, xp: 32, color: '#4a3a36', glow: '#e9862a',
    loot: [['sunmote', 0.3, 1, 1], ['gloommote', 0.15, 1, 1]] },

  // v256 (85e2): splitters (Stardew's big slimes).
  mossslime:  { name: 'Moss slime', zones: ['hollow'], tags: ['slime'], voice: 'slime', weight: 0.6, from: 20, to: 60, move: 'split', hp: [14, 2], dmg: [6, 12, 4], speed: 22, xp: 8, color: '#6a9a3a',
    loot: [['gel', 0.8, 1, 3], ['fiber', 0.25, 1, 1]] },
  emberslime: { name: 'Ember slime', zones: ['vent'], tags: ['slime'], voice: 'slime', weight: 0.5, move: 'split', hp: [50, 4], dmg: [0, 7, 24], speed: 24, xp: 30, color: '#e07a3a',
    loot: [['gel', 0.6, 1, 2], ['cinder', 0.3, 1, 1]] },

  // v257 (85f): phasers and the armored. The lantern wisp is wisp silk's own source.
  wisp:      { name: 'Lantern wisp', zones: ['hollow'], tags: [], voice: 'ghost', weight: 0.5, notice: 140, from: 50, to: 80, move: 'phase', gait: 'drift', hp: [16, 4], dmg: [9, 15, 4], speed: 26, xp: 16, color: '#cfe6f0', glow: '#ffe08a',
    loot: [['wispsilk', 0.15, 1, 1], ['sunmote', 0.05, 1, 1]] },
  shade:     { name: 'Tomb shade', zones: ['cavern'], tags: [], voice: 'ghost', weight: 0.5, notice: 140, move: 'phase', gait: 'drift', hp: [28, 4], dmg: [0, 6, 24], speed: 28, xp: 28, color: '#5a5070', glow: '#b07ae0',
    loot: [['gloommote', 0.25, 1, 1], ['boneshard', 0.3, 1, 1]] },
  shellback: { name: 'Shellback', zones: ['hollow'], tags: ['bug'], voice: 'bug', knockback: 0.5, weight: [[85, 0.3], [100, 0.5]], notice: 80, from: 85, move: 'armored', armored: true, hp: [30, 3], dmg: [12, 15, 6], speed: 14, xp: 24, color: '#7a8a6a',
    loot: [['chitin', 0.6, 2, 3], ['umbrite', 0.05, 1, 1]] },
  cragshell: { name: 'Crag shellback', zones: ['peak'], tags: ['bug'], voice: 'bug', knockback: 0.4, weight: 0.5, notice: 80, move: 'armored', armored: true, hp: [70, 3], dmg: [0, 6, 28], speed: 14, xp: 45, color: '#5a4a44',
    loot: [['chitin', 0.6, 2, 3], ['umbrite', 0.08, 1, 1]] },
  stormwing: { name: 'Storm wing', zones: ['peak'], tags: [], voice: 'beast', knockback: 1.3, weight: 0.4, notice: 160, move: 'swarm', fly: true, pack: [3, 4], hp: [14, 10], dmg: [0, 8, 20], speed: 50, xp: 12, color: '#3a4a6a',
    loot: [['leatherwing', 0.5, 1, 1], ['gloommote', 0.1, 1, 1]] },

  // v261 (85j): the seasonal night creatures, one a season. Stats beside the Hollow's first floors; Stardew has no
  // counterpart beyond the wilderness farm's night monsters.
  bramble:   { name: 'Bramble sprites', zones: ['night'], tags: [], voice: 'plant', knockback: 1.3, season: 'Spring', move: 'swarm', pack: [3, 4], hp: 4, dmg: 5, speed: 40, xp: 3, color: '#6a8a3a',
    loot: [['fiber', 0.4, 1, 1], ['wood', 0.1, 1, 2]] },
  moth:      { name: 'Firefly moth', zones: ['night'], tags: ['bug'], voice: 'bug', knockback: 1.3, notice: 160, season: 'Summer', move: 'fly', hp: 6, dmg: 6, speed: 36, xp: 4, color: '#e9d27a',
    loot: [['leatherwing', 0.3, 1, 1], ['sunmote', 0.05, 1, 1]] },
  gourd:     { name: 'Gourd lurker', zones: ['night'], tags: [], voice: 'plant', season: 'Autumn', move: 'mimic', disguise: '#e8862a', hp: 10, dmg: 6, speed: 16, xp: 5, color: '#c86a2a',
    tip: 'Sits among the leaves looking like any ripe pumpkin. Step beside it or hit it to wake it; the first hit only cracks its rind.',
    loot: [['chitin', 0.3, 1, 1], ['pumpkin', 0.1, 1, 1]] },
  frostwisp: { name: 'Frost wisp', zones: ['night'], tags: [], voice: 'ghost', notice: 140, season: 'Winter', move: 'phase', gait: 'drift', hp: 8, dmg: 7, speed: 22, xp: 6, color: '#bfe0f2', glow: '#9fd8f0',
    loot: [['wispsilk', 0.1, 1, 1], ['gloommote', 0.05, 1, 1]] },

  // v303: the Duskmarch. By day the woods: a charger, a flying swarm and a mimic that sleeps as a stump. After dark in
  // Mournfield: a walker, a slow tough one and a phaser. Stardew's Secret Woods and Wilderness night monsters by role;
  // stats beside the Hollow's floors 10 to 25; bone fragments from its skeletons, essences from its ghosts.
  bristle:  { name: 'Bristle hog', zones: ['duskmarch'], tags: [], voice: 'beast', knockback: 0.7, notice: 128, lives: WOODS_LINE, ...charger({ windup: 0.7, rush: 120, time: 0.5, recover: 1 }), hp: 7, dmg: 8, speed: 18, xp: 7, color: '#6a4a32',
    loot: [['boneshard', 0.3, 1, 1], ['fiber', 0.4, 1, 2]] },
  wasp:     { name: 'Thorn wasps', zones: ['duskmarch'], tags: ['bug'], voice: 'bug', knockback: 1.3, notice: 140, lives: WOODS_LINE, move: 'swarm', fly: true, pack: [2, 3], hp: 4, dmg: 5, speed: 44, xp: 3, color: '#d9a83a',
    loot: [['chitin', 0.5, 1, 1], ['honey', 0.05, 1, 1]] },
  stump:    { name: 'Stump lurker', zones: ['duskmarch'], tags: [], voice: 'plant', lives: WOODS_LINE, move: 'mimic', disguise: '#7a5a3a', hp: 12, dmg: 7, speed: 18, xp: 6, color: '#8a6a44',
    tip: 'Stands in the woods looking like any old stump. Step beside it or hit it to wake it; the first hit only splits its bark.',
    loot: [['wood', 0.8, 2, 4], ['hardwood', 0.1, 1, 1], ['mushroom', 0.1, 1, 1]] },
  rattler:  { name: 'Grave rattler', zones: ['duskmarch'], tags: ['undead'], voice: 'bone', lives: GRAVE_LINE, move: 'walk', gait: 'rattle', hp: 18, dmg: 12, speed: 22, xp: 10, color: '#ddd4bc',
    loot: [['boneshard', 0.6, 1, 2], ['iron', 0.1, 1, 1]] },
  shambler: { name: 'Barrow shambler', zones: ['duskmarch'], tags: ['undead'], voice: 'bone', knockback: 0.5, notice: 80, lives: GRAVE_LINE, move: 'walk', gait: 'lurch', hp: 30, dmg: 15, speed: 12, xp: 14, color: '#7a9a6a',
    loot: [['boneshard', 0.3, 1, 1], ['cloth', 0.12, 1, 1], ['gloommote', 0.05, 1, 1]] },
  haunt:    { name: 'Mourning haunt', zones: ['duskmarch'], statuses: ['gravethirst'], tags: ['undead'], voice: 'ghost', notice: 140, lives: GRAVE_LINE, move: 'phase', gait: 'drift', hp: 16, dmg: 10, speed: 26, xp: 12, color: '#b8c8e0', glow: '#8ae0d0',
    loot: [['wispsilk', 0.08, 1, 1], ['gloommote', 0.1, 1, 1], ['sunmote', 0.04, 1, 1]] },

  // v367 (roadmap 120b): the Rootgnawer, guardian of the Rootways (Hollow floor 20, data/hollow.js). A burrow beetle
  // grown huge in the roots, a charger. Stardew by role: a named guardian, about ten of its band's creatures in one
  // (health about ten floor-20 beetles, XP and chitin about ten), hitting a little harder than they do; it calls
  // two beetles at each health mark.
  rootgnawer: { name: 'The Rootgnawer', zones: ['lair'], tags: ['bug'], voice: 'bug', knockback: 0.2, notice: LAIRWIDE, lives: 'Guards the bottom of the Rootways, Hollow floor 20, until it falls.',
    ...charger({ windup: 0.6, rush: 150, time: 0.6, recover: 1.1, stun: 2 }), hp: 90, dmg: 12, speed: 18, xp: 60, color: '#9a7050',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['beetle', 2], rage: 0.33, rageSpeed: 26, callLines: ['The Rootgnawer shrieks, and beetles burrow up through the floor!', 'The Rootgnawer splits from end to end, amber pouring out, and it digs in a frenzy! More beetles burrow up!'] },
    loot: [['chitin', 1, 3, 5], ['copper', 1, 4, 8], ['geode', 0.5, 1, 1]] },

  // v388 (roadmap 122h): the Drowned Regent, guardian of the Drowned Necropolis (Sunken Cavern floor 40, strength 180:
  // past the Tomb King's 140, so tougher again). A tomb shade grown huge and dripping; it calls two tomb shades at each
  // health mark. Beaten once, the Cavern offers floor 41 as a start. 262: near the Ember Wyrm's pace (20 before, 30 in its
  // rage): its hall has no pillars to back into, and at 20 it did not touch a farmer who stepped back between swings.
  drownedregent: { name: 'The Drowned Regent', zones: ['lair'], tags: ['undead'], voice: 'ghost', knockback: 0.1, notice: LAIRWIDE, lives: 'Guards the end of the Drowned Necropolis, Sunken Cavern floor 40, until it falls.',
    move: 'walk', gait: 'sway', hp: 1100, dmg: 30, speed: 28, xp: 300, color: '#3f6a70', glow: '#8ae0d0',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['shade', 2], rage: 0.33, rageSpeed: 39, callLines: ['The Drowned Regent lifts its pearl, and shades rise out of the water!', 'The Drowned Regent lifts its arms, and the black water climbs the walls!'] },
    loot: [['umbrite', 1, 6, 10], ['gold', 1, 8, 12], ['magmageode', 0.5, 1, 2]] },

  // v386 (roadmap 122f): the Tomb King, guardian of the Buried Streets (Sunken Cavern floor 20, strength 140: between the
  // Ember Wyrm's 100 and the Prism Golem's 120 in the Hollow and past both, so a little tougher than either). A crowned
  // sand wraith; it calls two sand wraiths at each health mark. Beaten once, the Cavern offers floor 21 as a start.
  tombking: { name: 'The Tomb King', zones: ['lair'], tags: ['undead'], voice: 'bone', knockback: 0.15, notice: LAIRWIDE, lives: 'Guards the end of the Buried Streets, Sunken Cavern floor 20, until it falls.',
    move: 'walk', gait: 'sway', hp: 900, dmg: 26, speed: 18, xp: 240, color: '#e8c870',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['wraith', 2], rage: 0.33, rageSpeed: 28, callLines: ['The Tomb King raises its sceptre, and the dead of its court climb out of the sand!', 'The Tomb King casts down its sceptre, and the whole tomb wakes!'] },
    loot: [['umbrite', 1, 4, 8], ['gold', 1, 6, 10], ['boneshard', 0.5, 4, 8]] },

  // 279: the Sunless King, at the foot of the Sunless Stair (systems/sunstair.js runs his fight: the light, the mirrors,
  // the dead he calls). Not a `boss`: he has no lair, statue or gear roll; what he leaves is the Sunbrand and a chest.
  // About half a guardian's health, because he can be struck only while the light is on him (data/sunstair.js king.open).
  sunlessking: { name: 'The Sunless King', zones: ['lair'], tags: ['undead'], voice: 'bone', knockback: 0.15, notice: 260, lives: 'Lies at the foot of the Sunless Stair, under the Dunes. Not still.',
    tip: 'No blade touches him in the dark. Turn the mirrors until the sun finds him: he sinks to his knees, and for a few seconds he can be struck. Then he strikes a mirror round and throws his dark over the one by the sun: clear it, and find him another way. When the dark closes in round you, step out of it, or stand in the light, where it cannot reach.',
    move: 'walk', gait: 'sway', hp: 450, dmg: 25, speed: 27, xp: 300, color: '#443888', loot: [['umbrite', 1, 6, 10], ['gold', 1, 8, 12], ['boneshard', 0.5, 4, 8]] },

  // v372 (roadmap 120g): the Prism Golem, guardian of the Crystal Hollows (Hollow floor 120, the bottom of the old
  // maps' Hollow). A golem of crystal, light moving inside it. Stardew by role: a named guardian, about ten of its
  // band's creatures in one, hitting a little harder; it calls two shellbacks at each health mark.
  prismgolem: { name: 'The Prism Golem', zones: ['lair'], statuses: ['prismsheen'], tags: [], voice: 'ember', knockback: 0.1, notice: LAIRWIDE, lives: 'Guards the bottom of the Crystal Hollows, Hollow floor 120, until it falls.',
    move: 'walk', gait: 'hover', hp: 800, dmg: 24, speed: 16, xp: 220, color: '#b8a8e8', glow: '#f0e8ff',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['shellback', 2], rage: 0.33, rageSpeed: 28, callLines: ['The Prism Golem flares, and shellbacks crawl out of the crystal!', 'Cracks of light run through the Prism Golem! Shellbacks crawl out of the crystal!'] },
    loot: [['gold', 1, 4, 8], ['magmageode', 1, 1, 2], ['heartstone', 0.3, 1, 1]] },

  // v371 (roadmap 120f): the Ember Wyrm, guardian of the Magma Rifts (Hollow floor 100). A Hollow serpent grown long
  // and burning, flying over the lava you must walk round. Stardew by role: a named guardian, about ten of its band's
  // creatures in one, hitting a little harder than they do; it calls two spitters at each health mark.
  emberwyrm: { name: 'The Ember Wyrm', zones: ['lair'], tags: [], voice: 'ember', knockback: 0.2, notice: LAIRWIDE, lives: 'Guards the bottom of the Magma Rifts, Hollow floor 100, until it falls.',
    move: 'fly', gait: 'slither', hp: 650, dmg: 22, speed: 30, xp: 180, color: '#d8552a', glow: '#ffd98a',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['spitter', 2], rage: 0.33, rageSpeed: 42, callLines: ['The Ember Wyrm shrieks, and spitters crawl up out of the cracks!', 'The Ember Wyrm burns white, and the rifts roar back! Spitters crawl out of the fire!'] },
    loot: [['cinder', 1, 4, 8], ['gold', 1, 3, 6], ['magmageode', 0.5, 1, 1]] },

  // v370 (roadmap 120e): the Bone Abbot, guardian of the Bone Crypts (Hollow floor 80). A bone walker grown twice your
  // height in a rotted robe. Stardew by role: a named guardian, about ten of its band's creatures in one, hitting a
  // little harder than they do; it raises two bone walkers at each health mark.
  boneabbot: { name: 'The Bone Abbot', zones: ['lair'], tags: ['undead'], voice: 'bone', knockback: 0.2, notice: LAIRWIDE, lives: 'Guards the bottom of the Bone Crypts, Hollow floor 80, until it falls.',
    move: 'walk', gait: 'sway', hp: 500, dmg: 20, speed: 18, xp: 150, color: '#d8ccb0',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['skeleton', 2], rage: 0.33, rageSpeed: 30, callLines: ['The Bone Abbot strikes its staff down, and the dead climb out of the floor!', 'The Bone Abbot throws back its hood, and every candle gutters! The dead climb out!'] },
    loot: [['boneshard', 1, 8, 12], ['iron', 1, 4, 8], ['gold', 0.5, 2, 4]] },

  // v369 (roadmap 120d): the Rimehorn, guardian of the Frost Halls (Hollow floor 60). A horned beast of frost (286) as tall as a
  // door. Stardew by role: a named guardian, about ten of its band's creatures in one, hitting a little harder than
  // they do; on its rink its rushes skid, so baiting it into a pillar dazes it. It calls two bats at each health mark.
  rimehorn: { name: 'The Rimehorn', zones: ['lair'], tags: [], voice: 'beast', knockback: 0.1, notice: LAIRWIDE, lives: 'Guards the bottom of the Frost Halls, Hollow floor 60, until it falls.',
    ...charger({ windup: 0.8, rush: 160, time: 0.7, recover: 1.2, stun: 2.4 }), hp: 200, dmg: 18, speed: 16, xp: 120, color: '#b8c8d8',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['bat', 2], rage: 0.33, rageSpeed: 24, callLines: ['The Rimehorn bellows, and bats pour down from the frozen roof!', 'The Rimehorn lowers its horn and stamps, and the frozen roof begins to give way!'] },
    loot: [['iron', 1, 5, 10], ['frostgeode', 1, 1, 2], ['coal', 1, 3, 6]] },

  // v368 (roadmap 120c): the Mossmother, guardian of the Flooded Galleries (Hollow floor 40). A moss slime grown as big
  // as a cart. Stardew by role: a named guardian, about ten of its band's creatures in one (health and XP about ten
  // floor-40 moss slimes, their gel), hitting a little harder; it calls two moss slimes at each health mark.
  mossmother: { name: 'The Mossmother', zones: ['lair'], tags: ['slime'], voice: 'slime', knockback: 0.2, notice: LAIRWIDE, lives: 'Guards the bottom of the Flooded Galleries, Hollow floor 40, until it falls.',
    move: 'hop', hp: 300, dmg: 14, speed: 20, xp: 90, color: '#7aaa4a',
    boss: { scale: 2.5, marks: [0.66, 0.33], calls: ['mossslime', 2], rage: 0.33, rageSpeed: 28, callLines: ['The Mossmother shudders, and moss slimes slough off her sides!', 'The Mossmother\'s sides tear open! The whole gallery shakes as she leaps!'] },
    loot: [['gel', 1, 8, 12], ['fiber', 1, 3, 6], ['tidestone', 0.25, 1, 1]] },

  // Roadmap 203: the Thornback, guardian of the Briarwild's heart (data/briarwild.js). A bristle hog grown old and huge,
  // the briar rooted in its back; a charger, dazed when it is baited into a standing stone. Stardew by role: a named
  // guardian, about ten of its wood's creatures in one, hitting harder than they do; it guards one of the three pieces
  // of the key to the Gravewarden, so it sits between the Rootgnawer and it. It calls two hogs at each health mark.
  thornback: { name: 'The Thornback', zones: ['lair'], tags: [], voice: 'beast', knockback: 0.1, notice: LAIRWIDE, lives: 'Sleeps at the heart of the Briarwild, west of the Tangle, until it falls.',
    ...charger({ windup: 0.65, rush: 155, time: 0.75, recover: 1.0, stun: 2.2 }), hp: 110, dmg: 16, speed: 20, xp: 70, color: '#5a3a30',
    boss: { scale: 2.25, marks: [0.66, 0.33], calls: ['bristle', 2], rage: 0.33, rageSpeed: 32, callLines: ['The Thornback bellows, and its young come crashing out of the briar!', 'The Thornback\'s hide bursts into thorn! The briar thrashes all round you!'] },
    loot: [['boneshard', 1, 3, 5], ['hardwood', 1, 4, 8], ['geode', 0.5, 1, 1]] },

  // v347: the Gravewarden, the chapel catacombs' guardian (data/catacombs.js CATA.boss sets where). A grave rattler
  // grown huge. Stardew by role: a dungeon's named guardian, about ten of its floor's creatures in one, so ten times a
  // rattler's XP and bone shards, with a void essence's chance (its ghosts' drop); the sarcophagus behind it holds the
  // gravewarden blade.
  gravewarden: { name: 'The Gravewarden', zones: ['lair'], tags: ['undead'], voice: 'bone', notice: 200, lives: 'Guards the sarcophagus at the heart of the chapel catacombs, under Mournfield\'s chapel.',
    move: 'walk', gait: 'sway', hp: 320, dmg: 18, speed: 20, xp: 100, color: '#cfc4a8',
    boss: { scale: 2, marks: [0.66, 0.33], calls: ['rattler', 2], rage: 0.33, rageSpeed: 30, callLines: ['The Gravewarden strikes the floor, and the dead answer!', 'The Gravewarden breaks its spade across its knee, and the graves open wide!'] },
    loot: [['boneshard', 1, 6, 10], ['iron', 1, 1, 2], ['gloommote', 0.5, 1, 1]] },
};

// ---- reading the table ----

// One stat of a kind on a floor (the formats at the top).
// v404: creature health on Stardew's scale. The table above was written at about an eighth of it (a floor-1 slime had
// 3 health and the old blade hits for 3: one blow), while weapons, creatures' own blows and the farmer's 100 health are
// Stardew's. A kind's own health (its base, or a fixed number) is multiplied by HP_SCALE; its growth with depth only by
// HP_GROWTH, since Stardew's creatures differ by kind and barely grow with depth. Anchors: a floor-1 slime 21
// (Stardew's green slime 24) and a bat 28 (24), so the starter blade needs about seven hits, as the rusty sword does; at
// floor 100 a bat 78 (lava bat 80) and a bone walker 150 (skeleton 140). Anything that hurts creatures by a fixed
// amount (bombs, the blast ring, a deflected shot) is sized against this too; the toad charm's limit is data/forge.js.
export const HP_SCALE = 7, HP_GROWTH = 2;
export function statAt(kind, stat, floor) {
  const d = MONSTERS[kind], s = d[stat];
  const base = typeof s === 'number' ? s : s[0], grown = typeof s === 'number' ? 0 : Math.min(s[2] ?? Infinity, Math.floor(floor / s[1]));
  if (stat !== 'hp') return base + grown;
  return (base * HP_SCALE + grown * HP_GROWTH) * (d.tough || 1);
}
export const statsAt = (kind, floor) => ({ hp: statAt(kind, 'hp', floor), dmg: statAt(kind, 'dmg', floor), speed: statAt(kind, 'speed', floor) });

// 257: a creature as a sentence about it starts: "The bone walker"; one with a name of its own keeps it: "The Tomb King".
export const theCreature = (kind) => { const n = MONSTERS[kind]?.name || 'creature'; return /^The /.test(n) ? n : `The ${n.toLowerCase()}`; };

export const livesIn = (kind, zone) => MONSTERS[kind].zones.includes(zone);
// The Smoke Peak shares the Ember Vent's creatures.
const zoneOf = (zone) => zone;   // v390: the Smoke Peak has its own kinds (it shared the Vent's until roadmap 123a)
// Each zone's kinds, worked out once (the table does not change while the game runs).
const BY_ZONE = Object.fromEntries(ZONES.map((z) => [z, Object.keys(MONSTERS).filter((k) => livesIn(k, z))]));
// The kinds that can spawn on a dungeon floor: the Hollow's by floor band, the other dungeons' all at once.
export function kindsFor(zone, floor) {
  const list = BY_ZONE[zoneOf(zone)] || [];
  if (zoneOf(zone) !== 'hollow') return list;
  return list.filter((k) => floor >= MONSTERS[k].from && floor <= (MONSTERS[k].to ?? Infinity));
}
export const kindsIn = (zone) => BY_ZONE[zoneOf(zone)] || [];
// v348: how near you come before a kind notices you (notice above), in px: about seven tiles.
export const NOTICE = 110;
export const noticeOf = (kind) => MONSTERS[kind]?.notice ?? NOTICE;
// v350: how far a blow pushes a kind, times the usual (knockback above).
export const knockbackOf = (kind) => MONSTERS[kind]?.knockback ?? 1;
// v350: the dungeons, for a query that means "in the Hollow, the Sunken Cavern or the Ember Vent".
export const DUNGEONS = ['hollow', 'cavern', 'vent', 'peak'];   // v390: the Smoke Peak's own kinds count toward the lodge's goals as they did
// v350: the kinds a query picks, in MONSTERS order: { kind } one kind; or any of { move, zones (lives in any of
// them), tag } together. A Guild goal is a query (data/guild.js), so a new kind that fits counts with no list to edit.
export function kindsWhere(q) {
  if (q.kind) return MONSTERS[q.kind] ? [q.kind] : [];
  return Object.keys(MONSTERS).filter((k) => (!q.move || MONSTERS[k].move === q.move)
    && (!q.zones || q.zones.some((z) => livesIn(k, z))) && (!q.tag || hasTag(k, q.tag)));
}
// v346: a kind's spawn weight in a zone (weight above); v353: on floor n of that zone, for weights in bands by depth.
export function weightIn(kind, zone, n = 1) {
  const w = MONSTERS[kind].weight, v = typeof w === 'number' || Array.isArray(w) ? w : w?.[zoneOf(zone)] ?? 1;
  if (!Array.isArray(v)) return v;
  let out = v[0][1];
  for (const [from, x] of v) if (n >= from) out = x;
  return out;
}
// v346: one kind drawn from `kinds` by their weights in `zone`, with one roll of R (a floor's seeded rng). With every
// weight 1 it picks exactly what an even draw did, so floors stay as they were until a weight changes.
// v353: n, the floor of its zone (for weights in bands by depth).
export function pickKind(kinds, zone, R = Math.random, n = 1) {
  const total = kinds.reduce((a, k) => a + weightIn(k, zone, n), 0);
  let t = R() * total;
  for (const k of kinds) if ((t -= weightIn(k, zone, n)) < 0) return k;
  return kinds[kinds.length - 1];
}
// v346: each kind's chance to be picked on a floor ({ kind: share }, summing to 1). floor: the floor of its zone.
export function spawnShare(zone, floor) {
  const kinds = kindsFor(zone, floor), total = kinds.reduce((a, k) => a + weightIn(k, zone, floor), 0);
  return Object.fromEntries(kinds.map((k) => [k, total ? weightIn(k, zone, floor) / total : 0]));
}

// v346: whether a kind belongs to a family (TAGS).
export const hasTag = (kind, tag) => !!MONSTERS[kind]?.tags.includes(tag);
// The crusader's enchantment and the gravewarden blade hurt these more.
export const UNDEAD = Object.keys(MONSTERS).filter((k) => hasTag(k, 'undead'));

// ---- spawning rules ----

// When the seasonal night creatures come out (game minutes), and how many: bodies on a farm, on the Wilds.
export const NIGHTFOLK = { from: 20 * 60, farm: [2, 3], wilds: [3, 4] };
// Bodies on a Hollow floor (the Cavern's, Vent's and Peak's counts are in their own data files).
export const MONSTER_COUNT = (f) => Math.min(10, 2 + Math.floor(f / 2));
// v259 (85h): busy floors (Stardew's infested floors). From Hollow floor `from`, a floor that is not a fifth (the lift's
// stops) is busy with chance `chance`: `mult` times the usual count, up to `max` bodies, all of one kind from the
// floor's own, and no rock hides the ladder; it opens once every creature on the floor is down.
export const BUSY = { from: 10, chance: 1 / 15, mult: 2.5, max: 18 };
// v260 (85i): the challenge brazier at the Wardens' Lodge (Stardew's Shrine of Challenge by role; Nuno: opt-in only).
// While it burns every dungeon monster has `tougher` times its health and damage, and one in `chance` is an elite:
// `hp` times its health, `dmg` times its damage and `xp` times its XP, a sure essence, and its rare drop `rare` times
// as likely.
export const ELITE = { chance: 0.1, tougher: 1.25, hp: 3, dmg: 1.5, xp: 3, rare: 5, essences: ['sunmote', 'gloommote'] };
