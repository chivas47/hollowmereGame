// v74: animation timings, tool swing arcs and weapon combos. Drawing is in render/animation.js, logic in systems/animation.js.
// Angles are degrees relative to the way the player faces (0 = straight ahead, negative = raised/back, positive = down/forward).
// A swing runs from `from` to `to`; `strike` is the share of the time spent winding up before the fast part.
// gate (v75): Use does nothing else until the swing ends, so pressing faster never works faster; one press in the last
// TOOL_BUFFER seconds is kept and runs as the swing ends.

// v424: overhead (hoe, pick, axe): raised over the head and brought down in front, a swing in the upright plane. Side
// on its arc is drawn as it is; facing up or down, seen end on, the tool is drawn foreshortened (raised behind the
// head, then out in front, CHOP's pose, as the club's slam), not swept sideways across the screen. trail: a faint
// smear behind the head (TRAILS.tool). The impact lands at contact (TOOL_CONTACT), not partway down.
// v426: endOn, the tool sheet's picture of it seen end on, drawn while it comes down facing up or down (render/animation.js artOf).
export const TOOL_BUFFER = 0.2;
export const SWINGS = {
  hoe:   { gate: true, dur: 0.32, from: -125, to: 25,  strike: 0.4, root: 0.22, impact: 'dirt', overhead: true, trail: true },
  pick:  { gate: true, dur: 0.34, from: -140, to: 30,  strike: 0.45, root: 0.24, impact: 'stone', overhead: true, trail: true, endOn: 'pickEnd' },
  axe:   { gate: true, dur: 0.34, from: -135, to: 35,  strike: 0.45, root: 0.24, impact: 'wood', overhead: true, trail: true, endOn: 'axeEnd' },
  can:   { gate: true, dur: 0.42, from: -20,  to: 40,  strike: 0.25, root: 0.3,  impact: 'water' },   // tilt and pour
  seed:  { gate: true, dur: 0.26, from: -60,  to: 20,  strike: 0.2,  root: 0.12, impact: 'seed' },    // a sowing toss
  rod:   { dur: 0.4,  from: -150, to: 10,  strike: 0.5,  root: 0 },                       // the cast
  sword: { gate: true, dur: 0.28, from: -100, to: 60, strike: 0.1,  root: 0.1, trail: true, sweep: true },   // the blade used as a tool (weeds); v424: a sweep along the ground, as the combo's
  pan:   { gate: true, dur: 0.4,  from: -10,  to: 10,  strike: 0.2,  root: 0.3,  impact: 'water' },
};

// Weapon combos: press Use again within `window` seconds of the previous swing ending to chain the next step.
// A press during a swing is kept and runs as it ends (v417: from any point of it, up to `queue` presses, so three
// quick taps play a whole three-step combo; each still waits for the swing before it, so mashing is never faster). The finisher hits harder and wider, then needs `recover` seconds.
// Stardew has no combo chain; the multipliers are chosen so three hits plus recovery deal what three plain swings
// at the old cooldown did (sword: 1 + 1 + 1.5 over 0.3 + 0.3 + 0.3 + 0.15 s = 3.33 per s, as before; dagger 6.25 per s;
// club: 1 + 1.5 over 0.6 + 0.6 + 0.3 s = 1.67 per s, as before),
// so damage per second keeps Stardew's scale and the finisher only moves damage into a stronger, crowd-clearing hit.
// v418 (roadmap 152 review): LEAD_KNOCK, the push of a lead-in step whose finisher strikes round the farmer (the
// sword's and the staff's spin): at full push the lead-ins threw a lone target out of the spin's reach, and the
// spin missed every time (browser: sword 0 of 9, staff 0 of 6). At this share it stays in reach and the spin, at its
// own knock, clears it. The dagger's lunging stab and the club's shockwave reach past a full push (6 of 6 each), so
// their lead-ins keep it.
export const LEAD_KNOCK = 0.35;
// v424: a tool's impact (dirt, chips, splash) lands when the swing is this share of the way from its wind-up to its
// end, eased as it is drawn (render/animation.js contactAt): the head meeting the ground or the rock. Before, it
// came at strike + 0.12 of the swing, with the hoe still about 26 degrees above level.
export const TOOL_CONTACT = 0.9;
// 219: where a tool's hit is drawn, from the farmer's feet, by facing. The farmer stands about 24 px tall, so facing up
// the tile ahead is mostly behind their head: the hit shows over it, where the tool's head comes down. Before, 15 px
// up, it was a splash or a spark on the back of the head.
export const HIT_AT = { right: [14, -3], left: [-14, -3], down: [0, 9], up: [0, -26] };
// 218 (Nuno: the sword's arc was backwards): a spin winds up from beside the farmer, goes round behind first and comes
// across the front as it lands, finishing there, so its light hangs ahead of the farmer. Before, it went from overhead
// ([-90, 270]): it crossed the front at once, and both the blow and the light were behind the farmer's back.
export const SPIN_ARC = [-270, 90];
export const COMBO = {
  window: 0.45,
  queue: 2,
  // v412: a horizontal sweep across the front (sweep: the arc lies on the ground, so it is drawn squashed to an
  // ellipse, SWEEP_SQUASH), then a vertical chop from overhead (chop: the blade is drawn foreshortened,
  // raised behind and driven out along the facing, on every side since v413, CHOP), then the spin. Same multipliers,
  // lunges and timings as before, so damage per second is unchanged; hit areas are circles (systems/monsters.js).
  sword: [
    { arc: [-115, 85], mult: 1, lunge: 3, sweep: true, knock: LEAD_KNOCK },
    { arc: [-135, 45], mult: 1, lunge: 3, chop: true, knock: LEAD_KNOCK },
    { arc: SPIN_ARC, mult: 1.5, lunge: 2, dash: 10, spin: true, sweep: true, knock: 1.5, recover: 0.15, shake: 1.5 },   // spin slash: hits all around
  ],
  // v419: two quick cuts across the front, forehand then backhand, lying on the ground like the sword's sweep (sweep),
  // then the lunging stab (stab: a narrow line ahead, judged on the ground like the sword's chop, STAB).
  dagger: [
    { arc: [-50, 40], mult: 1, lunge: 2, sweep: true },
    { arc: [40, -50], mult: 1, lunge: 2, sweep: true },
    { arc: [0, 0], mult: 1.5, lunge: 6, thrust: 8, stab: true, reach: 1.5, knock: 1.4, recover: 0.08, shake: 1 },   // lunging stab: longer reach
  ],
  // v420: a heavy cut across the front, lying on the ground (sweep), then the overhead slam (slam: drawn foreshortened
  // facing up or down, landing with a shockwave when the club comes down, SLAM).
  club: [
    { arc: [-110, 50], mult: 1, lunge: 2, sweep: true },
    { arc: [-160, 40], mult: 1.5, lunge: 4, slam: true, knock: 1.6, recover: 0.3, shake: 3 },   // overhead slam: a shockwave
  ],
  // v421: both lie on the ground (sweep), as the sword's sweep and spin do; the spin raises a whirl out to
  // exactly how far it reaches (whirl, WHIRL).
  staff: [   // v402: two wide sweeps, the second turning right round
    { arc: [-120, 70], mult: 1, lunge: 1, sweep: true, knock: LEAD_KNOCK },
    { arc: SPIN_ARC, mult: 1.3, lunge: 1, spin: true, sweep: true, whirl: true, knock: 1.5, recover: 0.2, shake: 1.5 },
  ],
};
// v421: the staff's spin (a COMBO step with whirl) and its Sweep special raise a whirl round the farmer
// (systems/animation.js whirl): a ring of wind spreading out to the blow's reach, so it shows what it strikes, over
// `ring` s, and `motes` motes of light in `cols` flung outward and drifting up.
export const WHIRL = { ring: 0.35, col: 'rgba(216,240,255,.85)', motes: 10, cols: ['#d8f0ff', '#9fe8f0', '#ffffff'] };
// v422 (Nuno: the spin dash): the sword's spin hits reach + 6 px round the farmer (22 with a sword), but the stab
// before it strikes out to 34 px, and a creature it struck there was out of the spin's reach (browser: 0 of 3 at
// 26 px when tapped fast). A spin with `dash` slides the farmer up to that many px forward over the first `share` of the
// swing and strikes where the slide ends, so lunge + dash + the spin's reach equal the stab's (2 + 10 + 22 = 34);
// round the farmer it still reaches 22, so a crowd takes no more than before. The slide stops at walls.
// v423 (Nuno: it moved too far, into a crab that barely moves when struck): the slide goes only as far as it takes
// to bring the nearest creature ahead `inside` px within the spin's reach (systems/monsters.js dashFor), `dash` at
// most; no slide when one is in reach already or none ahead can be reached.
export const DASH = { share: 0.3, inside: 2 };
export const SLAM_RADIUS = 26;   // the club slam's shockwave reaches this far from the impact point
// v420: the club's slam lands at `land` of its swing, as the club reaches the ground (before, on the press, while it
// was still raised). Where it lands, and where the club's Ground slam special lands (systems/animation.js quake): a
// ring out to the shockwave's radius for `ring` s, `chips` stone chips, `cracks` cracks in the ground `crack` px
// long (a share of the radius) with a kink partway, fading over `crackLife` s, and `dust` puffs rolling outward.
export const SLAM = { land: 0.65, ring: 0.4, chips: 10, cracks: 6, crack: 0.55, crackLife: 0.6, dust: 8 };
export const HIT_STOP = 0.06;    // seconds a struck monster and the swing hold still on contact (v125: can be turned off)
// v280 (roadmap 93a): heavier blows hold longer. The swing holds the longest that applies: a plain hit HIT_STOP, a
// critical hit, a finisher (the combo's last step) or a defeat. Only the swing's art holds; cooldowns run on, so
// damage per second is unchanged.
export const HIT_STOPS = { crit: 0.09, finisher: 0.08, defeat: 0.1 };
// v280: a struck creature squashes (wider and shorter, by x and y at the moment of the hit, easing back) and hops
// `up` px off the ground, both over its 0.25 s hurt time. A defeat shakes the screen by `defeatShake`.
export const STRUCK = { x: 0.3, y: 0.25, up: 3, defeatShake: 1.2 };
// v280: swing trails by weapon kind (render/animation.js drawHeld): tail: degrees of arc behind the blade; fin: the
// finisher's colour; mid and rim: the tones beside the white core (189).
// v412: the trail is a filled crescent, a smear (thick at the blade, tapering behind it, like a hand-drawn smear
// frame); width: its thickness at the blade in px; rim: the soft outer edge's colour. v419: the dagger's too (it had
// three thin stroked streaks), a thin, short, sharp one, so every weapon's trail is a smear.
export const TRAILS = {
  sword:  { tail: 110, width: 8, mid: '#dbe6ff', rim: '#8fa8f0', fin: '#ffc94a' },
  dagger: { tail: 75, width: 5, mid: '#e6eeff', rim: '#a9bfff', fin: '#ffc94a' },
  club:   { tail: 100, width: 10, chop: 15, mid: '#f4e6c0', rim: '#c8a868', fin: '#ffb84a' },   // chop: how wide its slam's light is, end on
  staff:  { tail: 140, width: 6, mid: '#d8f0ff', rim: '#8fc8e8', fin: '#7fd8e8' },   // v402
  tool:   { tail: 80, width: 3, mid: '#f4eedd', rim: '#e8e0cc', fin: '#e8e0cc', faint: 0.45 },   // v424: hoe, pick and axe, a faint smear (faint: its opacity)
};
// 189: weapons with a character of their own: mid and rim colour their trail (a temper tier's glow takes the rim, a
// finisher is gold for all), motes come off the point as they swing, `rate` a second, and `spray` of them fly from a
// hit. drift: how fast motes rise (negative: they fall, as petals and splinters).
export const WEAPON_LOOK = {
  cutlass:      { mid: '#e0ffe8', rim: '#57c094', motes: ['#8cca9e', '#c4ebbc'], drift: 14 },
  duneblade:    { mid: '#f4d8ff', rim: '#a85ae0', motes: ['#a85ae0', '#e88cf0', '#ffdcff'], drift: -40 },
  sunbrand:     { mid: '#fff6c8', rim: '#f0a030', motes: ['#ffe08a', '#fffbe0', '#f0a030'], drift: 22 },   // 279
  gravewarden:  { mid: '#e4ffe0', rim: '#50c880', motes: ['#80f090', '#c8ffc0'], drift: 26 },
  mitefang:     { mid: '#fff0b8', rim: '#f6a03c', motes: ['#94c044', '#c4e070'], drift: -60 },
  ashstaff:     { motes: ['#98c4f0', '#d4ecff'], drift: 16 },
  thornstaff:   { mid: '#f4ffd0', rim: '#94c044', motes: ['#f04440', '#ff8060', '#94c044'], drift: -30 },
  crystalstaff: { mid: '#d4fcff', rim: '#48b0f4', motes: ['#8ce4fc', '#ffffff', '#48b0f4'], drift: 18 },
};
export const WEAPON_MOTES = { rate: 45, spray: 5 };
// 189: how a blow lands, by weapon kind, so you can tell a cut from a crack on the head. mark: gash, a cut across the
// creature; pierce, a thin line in the way it was struck and out the far side; pow, a blunt burst with a ring of dust.
// len: its size in px; life: seconds; sparks: bright ones thrown; shake: the screen's, on every hit. A finisher's mark
// is `big` times the size.
export const BLOWS = {
  sword:  { mark: 'gash', len: 18, life: 0.18, sparks: 4 },
  dagger: { mark: 'pierce', len: 20, life: 0.14, sparks: 3 },
  club:   { mark: 'pow', len: 9, life: 0.2, sparks: 3, dust: 5, shake: 1.2 },
  staff:  { mark: 'pow', len: 7, life: 0.18, sparks: 3, dust: 3 },
  big: 1.4,
};
// 189: a weapon swung into rock: sparks and chips where they meet.
export const CLINK = { sparks: 5, chips: 3 };
// v280: the mark a blade leaves where it lands: a bright line `len` px across the creature for `life` s; a
// critical hit leaves two, crossed, in `critCol`.
// v281 (roadmap 93b): getting hit. low: the share of top health under which the screen's edges pulse red and, in a
// fight, a heartbeat sounds every `beat` s; flash: seconds the red edge flash lasts; tint: seconds the farmer is drawn
// red at the start of their safe time (the blink follows); tintAlpha: how red.
// grace: seconds no harm reaches either farmer after a cutscene ends, to get your bearings before the world moves on
// (Stardew gives a similar beat of invincibility after an event in the mines).
export const HURT = { safe: 1, low: 0.25, beat: 0.9, flash: 0.35, tint: 0.22, tintAlpha: 0.6, col: '#ff5a4a', grace: 1.5 };
// Whether a body just hurt still shows red. safe: seconds nothing else can hurt it (systems/health.js).
export const tinted = (hurtT) => hurtT > HURT.safe - HURT.tint;
// v282 (roadmap 93c): a tempered weapon's trail glows in its tier's colour (data/guild.js WEAPON_TIERS glow).
// v412: the vertical chop (COMBO step with chop; v413: on every side, not only up or down; its arc replaced by CHOP.arc). The blade's drawn length goes from -back (pointing behind, raised
// overhead) through 0 to full; the smear is a tongue from the hand to `reach` px, `width` px across at the blade.
// The finish leaves a short crossed mark and a puff of dust where it lands.
// hit (v412, roadmap 152): the chop strikes a narrow line instead of the circle the other steps use.
// v417: judged on the ground (systems/monsters.js chopSegment): a line from `from` px out from the feet to the
// weapon's reach + `tip` px, striking a creature whose footprint (`foot` px round its feet) comes within `half` px:
// up to 8 px either side, and with a sword about 34 px ahead (v418, Nuno: the stab needed you too close; v414's
// 1.1x gave 31, v412's 1.3x gave 36). The streak is that line
// drawn at the hand's height, lowered `drop` px.
// 218: over: side on, how many degrees above level the blade points back over the shoulder while raised (before, it
// hung back and down at the waist).
export const CHOP = { back: 0.7, over: 50, reach: 16, width: 9, arc: [-12, 8], hit: { from: 10, tip: 10, drop: 3, half: 2, foot: 6 }, land: 0.5 };
// v419: the dagger's lunging stab (COMBO step with stab). It is judged on the ground like the chop (CHOP.hit's
// margins): a line from CHOP.hit.from px out to the weapon's reach times the step's reach plus CHOP.hit.tip, so a
// dagger's reaches about 37 px ahead, as far as the circle it replaced (12 + 13 px, times 1.5), but 8 px either
// side instead of 19 (Nuno, v413: a stab strikes along its line). It lands at `land` of the swing, when the thrust
// is furthest out. The art: a thin tongue of light `reach` px from the hand, `width` px across, as the blade goes out.
export const STAB = { reach: 18, width: 4, land: 0.5 };
// 283: how high above its feet a creature can be struck, in px: about your own height, so a taller one is struck at its legs
// and body, not at a head drawn far behind where it stands.
export const BLOW_TOP = 24;
export const SWEEP_SQUASH = 0.6;   // a ground-plane arc's height on screen, as a share of its width
// v412: a blade's hit flashes a four-pointed star (`len` px arms) for `life` s, Zelda-style.
export const HIT_STAR = { len: 6, life: 0.12, col: '#ffffff', critCol: '#ffe08a' };
export const SLASH = { len: 14, life: 0.16, col: '#ffffff', critCol: '#ffe08a' };
// v125: the Particles setting (core/motion.js): share of each burst drawn and the most on screen at once.
export const MOTION_LEVELS = { full: { share: 1, cap: 160 }, fewer: { share: 0.35, cap: 48 }, off: { share: 0, cap: 0 } };
export const MOTION_SPEEDS = [1, 0.75, 0.5];   // the cosmetic motion speeds offered, in the menu's order

// Pickups: an item pops out where it was gathered, bounces, flies to the player, then a "+n Name" label floats up.
export const PICKUP = { fly: 0.32, label: 1.1, hop: 14, max: 6, pop: 0.3, popUp: 9, scatter: 5 };   // v123: pop: seconds an item bounces where it came from before flying
// v123: a watered crop perks up (lifts `lift` px over `dur` s) and drips for `dripFor` s, about `drips` drops.
export const PERK = { dur: 0.35, lift: 1.5, drips: 4, dripFor: 0.7 };
// v123: wind in hair: from this much lean (systems/wind.js) loose hair sways (330), `rate` steps a second, the sway rolling
// across the map a step every `length` pixels, so a crowd's hair does not move as one.
export const FLUTTER = { from: 0.35, rate: 4, length: 48 };
// Crafting: the "made it" pose with the item held overhead.
export const CRAFTED = { dur: 1.0 };
// Placing: a short crouch, a pop and a dust ring.
export const PLACE = { dur: 0.25 };

// Particle colours by impact kind.
// v264 (roadmap 87d): what each creature is made of, for its hit chips and its death burst (systems/animation.js). 423: every
// kind has its line, the guardians too (tests/effects.test.mjs). A material with no colours of its own (cols: null) flies
// in the creature's: the chips its art was measured for (MONSTER_ART, GUARDIAN_ART), so a new painting brings its own.
export const MATERIAL = {
  slime: 'gel', mossslime: 'gel', emberslime: 'gel', spitter: 'gel', sandspitter: 'gel', cragspitter: 'gel', mossmother: 'gel',
  skeleton: 'bone', rattler: 'bone', gravewarden: 'bone', boneabbot: 'bone',   // v303
  wraith: 'cloth', shambler: 'cloth', drownedregent: 'cloth', sunlessking: 'cloth',
  sprite: 'ember', golem: 'ember', hound: 'ember', magmaram: 'ember', lurker: 'ember', rex: 'ember', emberwyrm: 'ember',
  mite: 'chitin', beetle: 'chitin', crab: 'chitin', scuttler: 'chitin', shellback: 'chitin', gourd: 'chitin', wasp: 'chitin',
  puff: 'smoke', dustdevil: 'sand', ashswarm: 'smoke',
  wisp: 'spirit', shade: 'spirit', frostwisp: 'spirit', haunt: 'spirit',
  ram: 'stone', cragshell: 'stone', prismgolem: 'stone', tombking: 'stone', serpent: 'scale', bramble: 'leaf', moth: 'dust',
  stump: 'wood', rootgnawer: 'wood',
  bat: 'fur', stormwing: 'fur', mole: 'fur', boar: 'fur', bristle: 'fur', bull: 'fur', gloomhound: 'fur', rimehorn: 'fur', thornback: 'fur',
};
export const MATERIALS = {
  gel:    { cols: null, up: 40, gravity: 180 },
  bone:   { cols: ['#f4ead2', '#d8d0c0', '#a59c88'], up: 50, gravity: 200 },
  cloth:  { cols: null, up: 30, gravity: 70 },
  ember:  { cols: ['#ffd98a', '#e9862a', '#c8352f'], up: 60, gravity: -30 },
  chitin: { cols: null, up: 45, gravity: 200 },
  smoke:  { cols: ['#6a625a', '#8a8278', '#3d3833'], up: 20, gravity: -40 },
  sand:   { cols: ['#d9c39a', '#c9a36a', '#a5753f'], up: 25, gravity: 60 },
  spirit: { cols: ['#cfe6f0', '#ffffff', '#9fd8f0'], up: 30, gravity: -60 },
  stone:  { cols: null, up: 45, gravity: 200 },
  scale:  { cols: null, up: 40, gravity: 180 },
  wood:   { cols: null, up: 45, gravity: 190 },
  leaf:   { cols: ['#6a8a3a', '#8fb35a', '#4a6a2a'], up: 35, gravity: 90 },
  dust:   { cols: ['#f2e6a8', '#e9d27a', '#fff8d0'], up: 30, gravity: -20 },
  fur:    { cols: null, up: 35, gravity: 150 },
};

// v424: what else a tool's impact throws up, by kind (systems/animation.js impact): dust puffs and a ring of dust
// `ring` px out; sparks off stone (`sparks`, bright and quick) with a flash (`star`, data HIT_STAR) and a shake.
export const IMPACT_FX = {
  dirt:  { dust: 4, ring: 7 },
  stone: { dust: 2, sparks: 5, star: true, shake: 1 },
  wood:  { dust: 2, star: true },
};
export const IMPACT = {
  dirt:  ['#8a5a32', '#a5753f', '#6e4626'],
  stone: ['#9a928a', '#c9c2b8', '#6f6a64'],
  wood:  ['#c58b4f', '#e2b27a', '#8a5a32'],
  water: ['#9fd3f2', '#d8f0ff', '#5fa8d8'],
  seed:  ['#e3cf8a', '#c9a85a'],
  hit:   ['#ffffff', '#fff1b8', '#ffd36a'],
  slain: ['#f4ead2', '#d8d0c0', '#ffffff'],
  craft: ['#fff1b8', '#ffd36a', '#ffffff', '#9fd3f2'],
};

// v115: how the player moves and rests. accel: seconds from standing to full walking speed. turn: seconds spent
// facing the side on the way round when walking reverses. settle: the small dip on stopping. lower: seconds the tool
// takes to fade from the hand after a swing. Idle: a blink every blink[0] to blink[1] seconds (NPCs blink too),
// and after lookAfter seconds standing still a glance aside every look[0] to look[1] seconds, held for glance.
// 180h: running, Shift held (data/controls.js run). speed: times walking pace. every: seconds of running that cost 1
// energy (Stardew has no run, its walk is already brisk; Nuno: a run with a small price, so energy stays the limit:
// a whole day of it is about 60 of 270). Not on horseback, on ice or with no energy left. stride: the legs' pace.
export const WALK = { speed: 62 };   // pixels a second, for each farmer (454)
export const RUN = { speed: 1.4, every: 10, stride: 1.5 };
export const MOTION = { accel: 0.08, turn: 0.07, settle: 0.14, lower: 0.1, blink: [2.5, 5.5], blinkFor: 0.12, lookAfter: 7, look: [2, 4], glance: 0.9 };
