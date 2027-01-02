// Roadmap 319: how each named foe is met, the first time: a short scene (systems/bossScenes.js, through systems/cutscene.js).
// The camera goes to what the room holds to help you while a line is read, then to where the foe comes in; its name goes up,
// and the camera comes back to you. One script for them all: a new boss needs only its row here (tests/boss-scenes.test.mjs
// fails until it has one). Met again after a faint, it comes in as it always did, with no scene.
//   look   the tile shown first: a piece of its room, or whatever the line speaks of
//   line   read over it: what the room holds, and that something is there. Never what to do: the HUD's hint says that
//   says   a second line once it stands there (optional)
// How it comes in, its light, cry and title are its own (data/lairs.js mood, title; data/sunstair.js king).
export const BOSS_SCENES = {
  rootgnawer: { look: [9, 6], line: 'Roots as thick as barrels hang from the roof here, with half the roof caught up in them. Under the floor, something is chewing.' },
  mossmother: { look: [1, 5], line: 'Old sluice wheels, and gallery after gallery of still water behind them. The mound of moss on the bank is breathing.' },
  rimehorn: { look: [11, 7], line: 'The pillars are hung with icicles as long as your arm. They all ring at once, as if something had put its foot down.' },
  boneabbot: { look: [12, 9], line: 'A row of vigil candles down the nave, long cold. The bones on the floor have all begun to rattle.' },
  emberwyrm: { look: [12, 4], line: 'The old miners left cisterns here, still full to the brim. The water in this one has started to boil.' },
  prismgolem: { look: [12, 5], line: 'Clear crystals stand in an arch round the chamber, holding all the light in it. Then, one after another, they go dim.' },
  tombking: { look: [11, 6], line: 'Plates in the floor, and rows of holes in them where spears come up. The sand between the pillars is running uphill.' },
  drownedregent: { look: [20, 10], line: 'One great drowned bell stands at the far end of the throne room. It tolls, and nobody has touched it.' },
  thornback: { look: [35, 21], line: 'New briar knots shut behind you. A wasp nest hums over the trampled ground, and the mound by the chest is not a mound.' },
  gravewarden: { look: [42, 9], line: 'The gate drops behind you. Chains run from two old winches to a seal in the floor. Somebody took great care to keep something here.' },
  sunlessking: { look: [3, 8], line: 'The last hall, and one thread of sun. There are mirrors to send it by, and every one has been turned away from the bed.', says: '"WHO PUT OUT THE SUN?"' },
};
// Seconds and closeness: to the room's piece, to the foe, how long its name stays up, back to you.
export const SHOTS = { look: 1.1, piece: 1.6, turn: 1, foe: 1.7, after: 0.3, name: 2.4, back: 0.9 };

export const sceneOf = (kind) => `boss_${kind}`;   // its id in G.S.cutscenes
export const sceneDue = (S, kind) => !!BOSS_SCENES[kind] && !S.cutscenes?.[sceneOf(kind)];

// The scene as cutscene steps. x, y: the tile it stands on; enter: seconds it takes to come in. The cues are answered by
// systems/bossScenes.js: 'stir' (the room trembles), 'enter' (it comes in), 'ready' (it squares up to you).
export function bossScript(kind, { x, y, name, title, enter }) {
  const { look, line, says } = BOSS_SCENES[kind], say = (text) => ({ do: 'say', who: null, text });
  return { name, score: false, steps: [   // 460: no story music: the foe's own begins as it comes in
    { do: 'bars', on: true },
    { do: 'pan', x: look[0], y: look[1], secs: SHOTS.look, zoom: SHOTS.piece },
    { do: 'cue', cue: 'stir' },
    say(line),
    { do: 'pan', x, y: y - 1, secs: SHOTS.turn, zoom: SHOTS.foe },
    { do: 'cue', cue: 'enter', secs: enter + SHOTS.after },
    { do: 'cue', cue: 'ready' },
    ...(says ? [say(says)] : []),
    { do: 'title', text: name, sub: title, secs: SHOTS.name, low: true },
    { do: 'bars', on: false },
    { do: 'pan', x: (S) => (S.x - 8) / 16, y: (S) => (S.y - 12) / 16, secs: SHOTS.back, zoom: 1 },
  ] };
}
