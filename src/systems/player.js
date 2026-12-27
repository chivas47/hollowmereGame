// Player movement, map exits and drawing.
import { G, mapNow, me } from '../core/game.js';
import { flag as statusFlag } from './status/index.js';
import { speedMult } from './buffs.js';
import { emit, changed, notify } from '../core/events.js';
import { addUpdater, addEntities } from '../core/registry.js';
import { MAPS } from '../data/maps.js';
import { drawPerson, drawBlink, drawSeatedPerson, drawRider, headShift, SEATED_HEAD } from '../render/sprites.js';
import { drawRidden } from '../render/beasts.js';
import { STABLE } from '../data/upgrades.js';
import { moveBox, playerTile, currentMap, placePlayer } from './world.js';
import { outfitPal } from './clothing.js';
import { rooted } from './animation.js';
import { lean } from './wind.js';
import { drawHeld, heldBehind, trailBehind, drawRod, drawCrafted, swingAngle, heldAngle, handPoint, drawTinted } from '../render/animation.js';
import { drawHeldPose } from '../render/holding.js';
import { DIRS, OPPOSITE } from '../core/constants.js';
import { MOTION, HURT, RUN } from '../data/animation.js';
import { runStep } from './run.js';   // 180h
import { tinted } from './health.js';
import { rng } from '../render/pixel.js';
import { seated } from './seats.js';
import { SEATS } from '../data/seats.js';
import { grips } from './ice.js';
import { slide, surfaceUnder, walked } from './traction.js';
import { tickIdle, idleOf, leanOf, breathOf } from './bodyLanguage.js';
import { idlePose, drawIdle, standing, drawFace, faceLift, ownMouth } from '../render/bodyLanguage.js';
import { faceOf } from './faces.js';   // 180h
import { PLAYER_IDLE, HOT } from '../data/bodyLanguage.js';
import { cold } from './villageWeather.js';
import { underSky, seasonIn, skyIn } from '../data/weather.js';
import { today } from '../core/time.js';
import { casterOf } from './castshadows.js';   // roadmap 179: the shadow under it

const SPEED = 62; // pixels per second

// v115: how the body moves and rests, drawn only (nothing saved). ease: share of walking speed, building up over
// MOTION.accel. The turn, the settle on stopping, idle blinks and glances, and the tool lowered after a swing.
const rand = rng(0x1d1e);   // its own generator, so the look never shifts the game's rolls
const between = ([lo, hi]) => lo + rand() * (hi - lo);
const M = { ease: 0, turn: 0, via: null, settle: 0, idle: 0, blink: 0, nextBlink: 2, look: 0, glance: null, nextLook: 0, tail: null, last: null };
const SIDE = { left: 'down', right: 'down', up: 'left', down: 'right' };   // the way round when reversing

addUpdater((dt) => {
  rest(dt);
  if (G.cut) return;   // v240: a cutscene moves you (systems/cutscene.js)
  if (G.lock || rooted() || seated() || statusFlag('player', 'immobile')) {   // v74: tool wind-ups hold you in place; v305: so does a seat; v397: rooted, frozen solid
    const surf = !seated() && !grips() && surfaceUnder(me());   // v375: except on ice, where you glide on mid-swing
    if (surf) slide(me(), 0, 0, SPEED * speedMult(), dt, surf);
    G.moving = false; M.ease = 0; return;
  }
  const S = me(), k = G.keys;
  const dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  const dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  // v375: slippery ground (data/surfaces.js) moves you by momentum: the keys push, you glide on (systems/traction.js)
  const surf = grips() ? null : surfaceUnder(S);
  if (surf) {
    if (dx || dy) S.dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    G.moving = !!(dx || dy); M.ease = 1;
    slide(S, dx, dy, SPEED * (G.riding ? STABLE.speed : 1) * speedMult(), dt, surf);
    if (G.moving) G.walkT += dt;
    takeExit();
    return;
  }
  const was = G.moving;
  G.moving = !!(dx || dy);
  if (!G.moving) { walked(S, 0, 0); if (was) M.settle = MOTION.settle; M.ease = 0; G.running = false; return; }
  if (!was) G.walkT = 0;   // every walk starts on the same foot
  const dir = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  if (dir === OPPOSITE[S.dir] && !G.riding) { M.via = SIDE[S.dir]; M.turn = MOTION.turn; M.ease = Math.min(M.ease, 0.4); }
  S.dir = dir;
  M.ease = Math.min(1, M.ease + dt / MOTION.accel);
  const run = runStep(M, dt, { held: !!G.keys.run, riding: !!G.riding, energy: S.energy });   // 180h
  if (run.spend) S.energy -= run.spend;
  const step = SPEED * (G.riding ? STABLE.speed : 1) * speedMult() * run.mult * dt * (dx && dy ? 0.7071 : 1) * M.ease;   // v35: speed buffs
  moveBox(S, dx * step, dy * step);
  walked(S, dx * step / dt, dy * step / dt);   // v375: carried onto ice
  G.walkT += dt * (run.mult > 1 ? RUN.stride : 1);
  G.running = run.mult > 1;
  takeExit();
});

// The map exit under your feet, if any, takes you through.
function takeExit() {
  const S = me(), { tx, ty } = playerTile();
  const exit = currentMap().exits[`${tx},${ty}`];
  if (exit) {
    placePlayer(exit.to, exit.x, exit.y, exit.dir);
    G.swing = null;   // 309: what you hold stays held: a thumb kept still on the pad, or a stick, says nothing new, so you stopped at every map's edge
    emit('map:changed', exit.to);
    notify(MAPS[exit.to].name);
    changed();
  }
}

// v115: the timers behind the turn, the settle, idling and the lowered tool.
function rest(dt) {
  M.turn = Math.max(0, M.turn - dt); M.settle = Math.max(0, M.settle - dt); M.blink -= dt;
  const a = G.anim;
  if (!a && M.last && SWUNG.has(M.last.kind) && M.last.kind !== 'rod') M.tail = { a: { ...M.last, t: M.last.dur, trail: false }, t: MOTION.lower };
  if (a) M.tail = null; else if (M.tail && (M.tail.t -= dt) <= 0) M.tail = null;
  M.last = a;
  if (G.moving || a || mine() || G.riding || G.lock || G.cut || seated()) { M.idle = 0; M.glance = null; M.nextLook = MOTION.lookAfter; tickIdle(ME, false, dt, 0); return; }
  M.idle += dt;
  tickIdle(ME, M.idle >= PLAYER_IDLE.after && !M.glance, dt, G.S.time / 60, felt());   // follow-up to 134f: you fidget too
  if ((M.nextBlink -= dt) <= 0) { M.blink = MOTION.blinkFor; M.nextBlink = between(MOTION.blink); }
  if (M.glance && (M.look -= dt) <= 0) M.glance = null;
  if (!M.glance && !idleOf(ME) && M.idle >= M.nextLook) {
    const ways = Object.keys(DIRS).filter((d) => d !== me().dir && d !== OPPOSITE[me().dir]);
    M.glance = ways[Math.floor(rand() * ways.length)]; M.look = MOTION.glance; M.nextLook = M.idle + MOTION.glance + between(MOTION.look);
  }
}
// Follow-up to 134f, still but alive: you breathe and shift your weight standing still, and after a while fidget like
// the neighbours do (systems/bodyLanguage.js, data/bodyLanguage.js PLAYER_IDLE): the weather on you, tired at night or
// worn out.
const ME = 'player', MY_BREATH = 11;
function felt() {
  const S = me(), out = underSky(S.map), season = seasonIn(S.map, today().season), sky = skyIn(S.map, S.weather);
  return {
    every: PLAYER_IDLE.every, not: PLAYER_IDLE.not,
    cold: out && cold(season, sky, S.time), snow: out && sky === 'snow',
    hot: out && season === 'Summer' && sky === 'sun' && S.time >= HOT.from * 60 && S.time < HOT.to * 60,
    tired: S.energy < 0.25 * S.maxEnergy,
  };
}
// The way the body is drawn facing: mid-turn, glancing aside, or where the player faces.
const shown = () => (M.turn > 0 && G.moving ? M.via : M.glance || me().dir);

// v74: the player with the action pose: a tool or weapon held in front of the body, a lean into the strike, a
// crouch when placing, the crafted pose, the rod held out while fishing, a hop when a pickup lands.
function drawBody(c, x, y, moving) {
  const a = G.anim, pal = outfitPal(G.S.profile, G.S.outfit);
  let ox = 0, oy = G.bounce > 0 ? -Math.round(Math.sin((G.bounce / 0.15) * Math.PI) * 1.5) : 0;
  const face = faceOf(ME);   // 180h: happy, sad or surprised for a moment (systems/faces.js)
  if (face) oy -= faceLift(face.kind, face.k);
  if (M.settle > MOTION.settle / 2 && !a) oy += 1;   // v115: knees give a little on stopping
  if (a?.kind === 'place') oy += Math.round(Math.sin(Math.min(1, a.t / a.dur) * Math.PI) * 2);
  else if (a && a.kind !== 'crafted' && a.kind !== 'rod') {   // lean back on the wind-up, forward on the strike
    const p = a.t / a.dur, [dx, dy] = DIRS[a.dir], lean = p < a.strike ? -1 : p < a.strike + 0.35 ? 1 : 0;
    ox = dx * lean; oy += dy * lean;
  }
  const held = a && SWUNG.has(a.kind);
  const behind = held && heldBehind(a);
  const trails = behind && trailBehind(a);
  if (behind) drawHeld(c, a, x + ox, y + oy, null, { drawEffects: trails, look: pal });
  if (mine() && a?.kind !== 'rod' && me().dir === 'up') drawRod(c, x, y, me().dir, rodBend());
  const tail = !a && M.tail, still = !a && !moving && !tail && !mine() && M.idle > 0.4;
  const idle = still ? idleOf(ME) : null, pose = idle ? idlePose(idle.kind, idle.k, me().dir) : null;
  const dir = a ? a.dir : tail ? tail.a.dir : pose ? pose.dir : shown();
  const body = still ? standing(pose || { rise: 0, step: 0, tilt: 0 }, leanOf(ME), breathOf(MY_BREATH, performance.now() / 1000)) : {};
  const tailBehind = !!tail && tail.a.kind === 'sword' && heldBehind(tail.a);
  if (tailBehind) { c.save(); c.globalAlpha = tail.t / MOTION.lower; drawHeld(c, tail.a, x, y, null, { drawEffects: false, look: pal }); c.restore(); }   // 187: a weapon that ended behind you fades there
  const head = headShift(pal, body), hx = x + ox + head.x, hy = y + oy + head.y;
  drawPerson(c, x + ox, y + oy, dir, moving && !a, G.walkT, ownMouth(pal, face, idle), lean(x), { act: pose?.act || null, ...body });   // v123: wind in the hair and clothes
  if (face) drawFace(c, hx, hy, dir, pal, face.kind, face.k);
  else {
    if (!a && !moving && M.blink > 0 && !(idle?.kind === 'yawn')) drawBlink(c, hx, hy, dir, pal);
    if (idle) drawIdle(c, hx, hy, dir, pal, idle.kind, idle.k);
  }
  if (tail) lowered(c, tail, x, y, !tailBehind);
  if (held) drawCarried(c, a, x + ox, y + oy, pal, !behind, !trails);
  if (mine() && a?.kind !== 'rod') G.rodTip = drawRodCarried(c, x, y, me().dir, rodBend(), pal, me().dir !== 'up');
  if (a?.kind === 'rod') G.rodTip = handPoint(x + ox, y + oy, a.dir, heldAngle(a, Math.min(1, a.t / a.dur)), 13);
  if (a?.kind === 'crafted') drawCrafted(c, x, y, a.item, a.t / a.dur);
}
function drawCarried(c, a, x, y, look, drawItem = true, drawEffects = true) {
  drawHeldPose(c, { px: x, py: y, dir: a.dir, look, pose: 'oneHanded' }, (_, grip) => drawHeld(c, a, x, y, grip, { drawItem, drawEffects, look }));
}
function drawRodCarried(c, x, y, dir, bend, look, drawPole = true) {
  let tip;
  drawHeldPose(c, { px: x, py: y, dir, look, pose: 'oneHanded' }, (_, grip) => { tip = drawRod(c, x, y, dir, bend, grip, drawPole); });
  return tip;
}
// v115: the tool fading from the hand at the end of its swing, instead of vanishing.
function lowered(c, tail, x, y, drawItem) {
  c.save(); c.globalAlpha = tail.t / MOTION.lower; drawCarried(c, tail.a, x, y, outfitPal(G.S.profile, G.S.outfit), drawItem); c.restore();
}
const SWUNG = new Set(['hoe', 'pick', 'axe', 'can', 'sword', 'rod', 'pan']);
const mine = () => G.fishing && !G.fishing.p2;   // v134: a line of yours, not the second farmer's
export const rodBend = () => { const f = G.fishing; return f?.phase === 'reel' ? 25 + Math.sin(performance.now() / 90) * 6 : f?.phase === 'bite' ? 18 : Math.sin(performance.now() / 600) * 2; };

// 183f: on the horse: it faces the last way you went across (it has side frames only), and you sit it facing that way.
function ride(c) {
  const d = me().dir; if (d === 'left' || d === 'right') G.rideSide = d;
  const side = G.rideSide || 'right', pal = outfitPal(G.S.profile, G.S.outfit);
  drawRidden(c, me().x, me().y, side, G.moving);
  drawRider(c, me().x, me().y, side, pal, lean(me().x), M.blink > 0);
}

// v305: seated (systems/seats.js): on the seat, facing its way, using a dedicated direction-specific pose.
function drawSeated(c, s) {
  const pal = outfitPal(G.S.profile, G.S.outfit), face = faceOf(ME);
  drawSeatedPerson(c, s.x, s.y, s.dir, ownMouth(pal, face), lean(s.x), !face && M.blink > 0);
  if (face) drawFace(c, s.x, s.y + SEATED_HEAD, s.dir, pal, face.kind, face.k);   // 180l: a face on a seat too (no hop)
}

addEntities(() => (mapNow() !== G.S.map || G.cut?.unseen ? [] : [{   // v140: not drawn in their half when you are elsewhere
  y: seated() ? seated().y + (seated().dir === 'up' ? SEATS.rise - 6 : 1) : me().y,
  shadow: seated() ? null : casterOf(G.riding ? 'horse' : 'person', me().x, me().y),   // v305: behind a seat's back when facing away (v357: sorted from the seat, not the raised body)
  draw: (c) => {
    const s = seated();
    if (s) return drawSeated(c, s);
    if (tinted(G.hurtT)) return drawTinted(c, me().x, me().y, HURT.col, HURT.tintAlpha, (g) => (G.riding ? ride(g) : drawBody(g, me().x, me().y, G.moving)));   // v281: red for a moment, then the blink
    if (G.hurtT > 0 && Math.floor(performance.now() / 80) % 2) return;   // blink while hurt
    if (G.riding) return ride(c);
    drawBody(c, me().x, me().y, G.moving);
  },
}]));
