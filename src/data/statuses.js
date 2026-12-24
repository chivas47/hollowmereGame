// v396 (roadmap 126): status effect definitions: pure data, frozen on load (systems/status/registry.js). A status is
// built from behaviors (systems/status/behaviors.js), each a { type, ...settings } entry; a new effect is a new entry
// here, with no code, as long as its behaviors exist. Fields:
//   name, icon (a key the HUD knows, else a letter), kind 'buff' | 'debuff' (only debuffs are resisted),
//   category (data/damage.js CATEGORIES), tags (what may block or react to it),
//   duration (seconds of play) or clock 'game' (it ends at the game minute given when applied: food lasts by the clock),
//   endsAtDay (cleared when the day ends), group (one status of a group at a time: one food, one drink),
//   stack { policy, max } (systems/status/policies.js), blocks (tags it keeps off while active),
//   reactions [{ with, makes, consume }] (applied while `with` is active: `makes` instead; see statusSet.js),
//   behaviors [...], save false to drop it from saves (it belongs to a floor or a moment).
// The food, drink, blessing and ward effects take their bonuses as levels in params.levels ({ speed: 1, luck: 2 }),
// turned into attribute modifiers by LEVELS below with the numbers the game has always used (data/cooking.js BUFF).
import { BUFF } from './cooking.js';
import { SAVAGE } from './guild.js';
import { GUARD, OPEN } from './lairs.js';

// A level of a food-style bonus as an attribute modifier: [attribute, op, value]. Keys not listed are flat levels.
export const LEVELS = Object.freeze({
  speed: (n) => ['moveSpeed', 'addPct', n * BUFF.speed],
  attack: (n) => ['attackMult', 'addPct', n * BUFF.attack],
  luck: (n) => ['luck', 'flat', n * BUFF.luck],
});
export const levelMod = (key, n) => (LEVELS[key] ? LEVELS[key](n) : [key, 'flat', n]);

const fromLevels = [{ type: 'modify', fromLevels: true }];
export const STATUSES = {
  // From eating and drinking (systems/cooking.js): Stardew keeps one food buff and one drink buff.
  food: { name: 'Well fed', icon: 'food', kind: 'buff', category: 'physical', clock: 'game', endsAtDay: true, group: 'food', stack: { policy: 'replace' }, behaviors: fromLevels },
  drink: { name: 'Refreshed', icon: 'drink', kind: 'buff', category: 'physical', clock: 'game', endsAtDay: true, group: 'drink', stack: { policy: 'replace' }, behaviors: fromLevels },
  // The wishing stone's blessing (systems/traditions.js) and the Ossuary Chapel's ward (systems/mine.js), until bed.
  blessing: { name: 'Blessed', icon: 'blessing', kind: 'buff', category: 'magical', clock: 'game', endsAtDay: true, stack: { policy: 'replace' }, behaviors: fromLevels },
  ward: { name: 'Bone ward', icon: 'ward', kind: 'buff', category: 'magical', clock: 'game', endsAtDay: true, stack: { policy: 'refresh' }, behaviors: fromLevels },
  // The savage ring (v230): a burst of speed after a kill.
  savage: { name: 'Savage', icon: 'savage', kind: 'buff', category: 'physical', duration: SAVAGE.time, stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'modify', mods: [['moveSpeed', 'addPct', SAVAGE.speed * BUFF.speed]] }] },
  // On creatures: the frost rod's freeze and the club's stunning slam. They stand still while it lasts.
  frozen: { name: 'Frozen', icon: 'frozen', kind: 'debuff', category: 'elemental', tags: ['cold', 'hold'], duration: 2, stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'control', flags: { immobile: true } }] },
  stunned: { name: 'Stunned', icon: 'stunned', kind: 'debuff', category: 'physical', tags: ['hold'], duration: 1, stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'control', flags: { immobile: true } }] },
  // 137i: the three effects nothing used. The guardian ring's guard (Stardew's Yoba ring shields you for a while): it
  // soaks up 20 damage, or fades after 10 seconds.
  guarded: { name: 'Guarded', icon: 'ward', kind: 'buff', category: 'magical', duration: 10, stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'shield', amount: 20 }] },
  // Born with it (data/monsters.js statuses): the Prism Golem's crystal sends a twentieth of a blow back; a Mourning haunt
  // drinks half of what it takes from you. Ours; Stardew has neither. 258: a share of every blow is that share of its whole
  // health by the end, whatever your weapon, and armor does not stop it: at a quarter, 1,400 health for a farmer with 165.
  prismsheen: { name: 'Prism sheen', icon: 'P', kind: 'buff', category: 'magical', stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'reflect', fraction: 0.05 }] },
  gravethirst: { name: 'Grave thirst', icon: 'D', kind: 'buff', category: 'magical', stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'lifesteal', fraction: 0.5 }] },
  // 263: a guardian on its guard, and thrown open by its own room (data/lairs.js, systems/lairs.js puts them on).
  lairguard: { name: 'On its guard', icon: 'ward', kind: 'buff', category: 'magical', stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'modify', mods: [['damageTaken', 'addPct', -GUARD]] }] },
  lairopen: { name: 'Thrown open', icon: 'stunned', kind: 'debuff', category: 'physical', duration: 4, stack: { policy: 'refresh' }, save: false,
    behaviors: [{ type: 'modify', mods: [['damageTaken', 'addPct', OPEN]] }, { type: 'control', flags: { immobile: true } }] },
};
