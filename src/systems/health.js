// Player health. Monsters call hurtPlayer; at zero you faint and are carried out.
// v143 (item 73h): farmer two has their own (G.S.partner.hp, the same top as yours): hurtPartner, and at zero
// they faint to the clinic with the same bill. Their gear, rings and professions are yours (shared, v130).
import { hasRing, mainUid, wearing } from './gear.js';   // v398; 137i: wearing (the guardian ring)
import { G, me } from '../core/game.js';
import { has } from './professions.js';
import { on, emit, changed } from '../core/events.js';
import { pay } from '../core/purse.js';
import { addUpdater, worldHeld } from '../core/registry.js';
import { CLINIC_BED, MAPS } from '../data/maps.js';
import { SHOPS, CLINIC } from '../data/town.js';
import { moveBox, placePlayer, mover } from './world.js';
import { defense } from './clothing.js';
import { asThem, asPartnerStats } from './partner.js';
import { fmtGold } from '../core/format.js';
import { HURT } from '../data/animation.js';
import { playCutscene, seen } from './cutscene.js';
import { resolveHit, addDamageSink, addResource, value, apply as applyStatus } from './status/index.js';
import { GUARD } from '../data/weapons.js';
import { creatureDamage } from './difficulty.js';

const INVULNERABLE = HURT.safe, KNOCKBACK = 10;
// v281 (roadmap 93b): health low enough for the red pulse and the heartbeat; whether a farmer is in the red tint.
export const lowHealth = (hp = me().hp, max = me().maxHp) => hp > 0 && hp < max * HURT.low;

// No harm while the farmer cannot act: a dialog open (v141), the world held for a cutscene, or the grace after one.
const sheltered = () => G.paused || worldHeld() || G.graceT > 0;

// v396 (roadmap 126): opts { source (the creature, or null), type (data/damage.js) }: after armour (taken), the hit
// goes through the status system (systems/status/combat.js) for resistances, immunity and shields. A hit brought to
// nothing is turned aside like a block.
export function hurtPlayer(dmg, fromX, fromY, { source = null, type = 'physical', heavy = false } = {}) {
  if (mover() === 'p2') { hurtPartner(dmg, fromX, fromY); return; }   // 449: whoever is acting is the one hurt
  if (G.hurtT > 0 || sheltered() || G.dialog.you) return;
  if (G.block > 0) { G.hurtT = INVULNERABLE / 2; emit('player:blocked', { x: fromX, y: fromY }); return; }   // v227: the sword's block turns any hit
  if (source && Math.random() < value('blockChance')) { G.hurtT = INVULNERABLE / 2; emit('player:blocked', { x: fromX, y: fromY }); return; }   // v402: a shield turns a creature's blow (never lava or a falling stone)
  const S = me(), n = Math.round(resolveHit({ amount: taken(dmg), type, target: 'player', source, heavy }).amount);
  if (n <= 0) { G.hurtT = INVULNERABLE / 2; emit('player:blocked', { x: fromX, y: fromY }); return; }
  S.hp = Math.max(0, S.hp - n);
  if (wearing('guardring') && Math.random() < GUARD.chance) applyStatus('player', GUARD.status, { source: 'guardring' });   // 137i
  G.hurtT = INVULNERABLE;
  emit('sfx', 'hurt');
  emit('player:hurt', { who: 'you', n, x: S.x, y: S.y, map: S.map, source, heavy, type });   // v281 (93b): the red number and edge flash; v397: who, for their affliction
  const dx = S.x - fromX, dy = S.y - fromY, d = Math.hypot(dx, dy) || 1;
  moveBox(S, (dx / d) * KNOCKBACK, (dy / d) * KNOCKBACK);   // v73: slides along walls, stops flush
  changed();
  if (S.hp <= 0) faint();
}

// The hit after shoes (defense), the stone ring, amber forged into the weapon (v39) and the acrobat (v34).
// v399: everything that takes points off a hit (the equipment screen shows it as Armor).
export const armor = () => defense() + (hasRing('stonering') ? 1 : 0) + (hasRing('shellring') ? 3 : 0) + (G.S.forged?.[mainUid()]?.ambergem || 0);
const taken = (dmg) => Math.max(1, Math.round(dmg * (has('acrobat') ? 0.75 : 1)) - armor());

// v143: a monster reaches farmer two.
export function hurtPartner(dmg, fromX, fromY) {
  const p = G.P2, P = G.S.partner;
  if (!p || p.hurtT > 0 || sheltered() || G.dialog.p2) return;
  if (p.block > 0) { p.hurtT = INVULNERABLE / 2; emit('player:blocked', { x: fromX, y: fromY, who: 'p2' }); return; }   // v231: their block
  const n = asPartnerStats(() => taken(dmg));   // v332: their own professions (the acrobat)
  P.hp = Math.max(0, P.hp - n);
  p.hurtT = INVULNERABLE;
  emit('sfx', 'hurt');
  emit('player:hurt', { who: 'p2', n, x: p.x, y: p.y, map: p.map });   // v281
  const dx = p.x - fromX, dy = p.y - fromY, d = Math.hypot(dx, dy) || 1;
  moveBox(p, (dx / d) * KNOCKBACK, (dy / d) * KNOCKBACK);
  changed();
  if (P.hp <= 0) faintPartner();
}

// v143: they come to at the clinic, as you would; the floor of the mine stays as it is for you.
function faintPartner() {
  const S = me(), P = S.partner, bill = Math.min(CLINIC.billMax, Math.floor(S.gold * CLINIC.billShare)), inMine = G.P2.map === 'mine';
  pay(bill, { quiet: true });
  P.hp = Math.round(P.maxHp / 2);   // v332: their own top
  G.P2.hurtT = 0;
  asThem(() => {
    placePlayer(CLINIC_BED.map, CLINIC_BED.x, CLINIC_BED.y, CLINIC_BED.dir);
    emit('map:changed', CLINIC_BED.map);
    emit('ui:message', {
      title: `${P.name} blacked out`,
      text: `${inMine ? 'Someone found them in the Hollow and carried them to town.' : 'Someone found them and carried them to town.'} They come to at ${SHOPS.clinic.name}.${bill ? ` ${SHOPS.clinic.keeper} patched them up: the bill is ${fmtGold(bill)}.` : ` ${SHOPS.clinic.keeper} waves away the bill.`}`,
    });
  });
  changed();
}

// v47: you come to at the clinic in town and pay the doctor's bill (Stardew's Harvey: up to 1,000g).
function faint() {
  const S = me(), bill = Math.min(CLINIC.billMax, Math.floor(S.gold * CLINIC.billShare));
  pay(bill, { quiet: true });
  S.hp = Math.round(S.maxHp / 2);
  G.hurtT = 0;
  emit('player:fainted');   // v318: the game over stinger (systems/musicDirector.js)
  const inMine = S.map === 'mine', where = inMine ? 'the Hollow' : S.map === 'farm' ? 'your farm' : (MAPS[S.map]?.name || 'the wilds');
  if (inMine) emit('mine:faint');   // the Hollow lets go of you first
  placePlayer(CLINIC_BED.map, CLINIC_BED.x, CLINIC_BED.y, CLINIC_BED.dir);
  emit('map:changed', CLINIC_BED.map);
  const message = () => emit('ui:message', {
    title: 'You blacked out',
    text: `${inMine ? 'Someone found you in the Hollow and carried you to town.' : 'Someone found you and carried you to town.'} You come to at ${SHOPS.clinic.name}.${bill ? ` ${SHOPS.clinic.keeper} patched you up: the bill is ${fmtGold(bill)}.` : ` ${SHOPS.clinic.keeper} waves away the bill.`}`,
  });
  // v358 (roadmap 84j): the first time, Maren tells you in the ward why you fell and what it cost, instead of the note.
  const told = !seen('faint') && playCutscene('faint', { vars: { where, bill: bill ? `I've patched you up. The bill is ${fmtGold(bill)}, and I've taken it from your purse. Next time, come in on your own feet.` : 'No charge this time. You\'ve nothing to charge. Next time, come in on your own feet.' } });
  if (!told) message();
  changed();
}

addUpdater((dt) => { if (G.hurtT > 0) G.hurtT -= dt; if (G.P2?.hurtT > 0) G.P2.hurtT -= dt; if (G.graceT > 0 && !worldHeld()) G.graceT = Math.max(0, G.graceT - dt); });
on('cutscene:end', () => { G.graceT = HURT.grace; });
on('day:start', () => { G.S.hp = G.S.maxHp; });   // v332: farmer two's to their own top (systems/partner.js)

// v396 (roadmap 126): the player in the status system: damage from a status (over time, reflected back) takes
// health without knockback or the moment of safety a blow gives; health and energy for healing and draining effects.
addDamageSink((o) => o === 'player', (o, hit) => {
  if (sheltered()) return;
  const S = me(), n = Math.round(typeof hit.source === 'object' && hit.source && 'hp' in hit.source ? creatureDamage(hit.amount) : hit.amount);   // a creature's poison follows the difficulty
  S.hp = Math.max(0, S.hp - Math.max(1, n));
  emit('player:hurt', { who: 'you', n, x: S.x, y: S.y, map: S.map });
  changed();
  if (S.hp <= 0) faint();
});
addResource('health', (o) => o === 'player', () => me().hp, (o, n) => { me().hp = Math.max(0, Math.min(Math.round(me().maxHp * value('maxHpMult')), me().hp + (n > 0 ? n * value('healReceived') : n))); changed(); });   // v397: curses cap it, lessen healing
addResource('energy', (o) => o === 'player', () => me().energy, (o, n) => { me().energy = Math.max(0, Math.min(me().maxEnergy, me().energy + n)); changed(); });
