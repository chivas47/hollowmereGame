// Roadmap 319: a named foe is met. Whoever runs its fight (systems/lairs.js, systems/sunstair.js) hands it to meetBoss once
// a farmer is there: the first time its scene plays (data/bossScenes.js), after that it just comes in. Either way 'boss:enter'
// is said once, as it comes in (systems/lairMood.js draws and sounds it), and it does nothing until it stands there. The
// world is held while a scene plays (core/registry.js addHold), so the fight's clocks start as it ends.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { on, emit } from '../core/events.js';
import { MONSTERS } from '../data/monsters.js';
import { ENTER } from '../data/lairs.js';
import { GUARDIANS } from '../data/sprites.js';
import { sceneOf, sceneDue, bossScript, BOSS_SCENES } from '../data/bossScenes.js';
import { playCutscene } from './cutscene.js';
import { slimes } from './monsters.js';
import { burst, shake } from './animation.js';

const BREATH = 0.5;   // seconds it stands there once a scene has ended, before it is after you
let meeting = null;   // { F, came }: the one whose scene is on
const root = (m, secs) => { m.still = Math.max(m.still || 0, secs); };

// F: { m: the creature, kind, map, mood (how it comes in: enter, stuff, rgb, cry), title }.
export function meetBoss(F) {
  const { m, kind, map } = F, at = { x: (m.x - 8) / T, y: (m.y - 12) / T };
  const comes = () => { root(m, ENTER); emit('boss:enter', { F }); };
  m.stand = () => {};   // unseen until it comes in
  // a scene follows farmer one; met by farmer two on another map, it comes in without one
  const M = { F, came: false }, scene = G.S.map === map && sceneDue(G.S, kind) && playCutscene(sceneOf(kind), {
    script: bossScript(kind, { ...at, name: MONSTERS[kind].name, title: F.title, enter: ENTER }),
    then() {
      if (meeting === M) meeting = null;
      if (!slimes.includes(m)) return;
      if (!M.came) comes();   // skipped before it had come in
      else { m.still = 0; root(m, m.stand ? ENTER : BREATH); }
    },
  });
  if (scene) { meeting = M; root(m, ENTER); } else comes();
}

on('cutscene:cue', ({ id, cue }) => {
  const M = meeting;
  if (!M || id !== sceneOf(M.F.kind) || !slimes.includes(M.F.m)) return;
  const { m, kind, mood } = M.F;
  if (cue === 'stir') {
    const [x, y] = BOSS_SCENES[kind].look;
    shake(1.5, 0.9); emit('sfx', 'burrowRise');
    burst(x * T + 8, y * T + 2, mood.stuff, 10, { speed: 26, up: 18, size: 1, life: 0.8, shrink: true });
  } else if (cue === 'enter') { M.came = true; emit('boss:enter', { F: M.F }); }
  else if (cue === 'ready') { m.still = GUARDIANS.land; shake(2, 0.35); }   // its striking pose (render/guardianArt.js), held while its name is up
});
on('game:reset', () => { meeting = null; });
