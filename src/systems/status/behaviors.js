// v396 (roadmap 126): the built-in behaviors. A status lists any of them ({ type, ...settings }); one status can
// combine several (a poison that slows: periodic and modify). A new behavior is defineBehavior() in a module of its
// own, imported once; nothing here changes. Settings named perStack scale with the record's stacks.
import { defineBehavior, condition } from './registry.js';
import { levelsToMods } from './statusSet.js';
import { dealDamage, resource } from './combat.js';

const scale = (cfg, rec, v) => (cfg.perStack ? v * rec.stacks : v);

// Attribute modifiers: mods [[attribute, op, value, priority?]], or fromLevels (params.levels, the food buffs' way).
defineBehavior('modify', {
  mods: ({ rec, cfg }) => (cfg.fromLevels ? levelsToMods(rec.params?.levels, cfg.perStack ? rec.stacks : 1)
    : cfg.mods.map(([a, op, v, p]) => [a, op, op === 'override' ? v : scale(cfg, rec, v), p])),
});

// Every `every` seconds: amount of a resource (health, energy). Below 0 on health, a hit of damage type `damage`
// (damage over time, through resistances and shields); otherwise a heal or a drain. v397: apply, a status put on the
// owner each tick instead (a brief interruption); when, a condition the tick waits on (registry.js defineCondition:
// 'moving', for a bleed that only runs while you move).
defineBehavior('periodic', {
  every: (cfg) => cfg.every,
  onTick({ set, rec, def, cfg }) {
    const owner = set.owner;
    if (cfg.when && !condition(cfg.when)(owner)) return;
    if (cfg.apply) { set.apply(cfg.apply, { source: rec.src }, [def.id]); return; }
    const n = scale(cfg, rec, cfg.amount);
    if (cfg.resource === 'health' && n < 0) { dealDamage(owner, -n, { type: cfg.damage || 'physical', source: rec.src }); return; }
    const r = resource(cfg.resource, owner);
    if (r) r.add(owner, n);
  },
});

// Control: flags other systems ask about (set.flag('immobile')): immobile, rooted, silenced, feared, ...
defineBehavior('control', { flags: ({ cfg }) => cfg.flags });

// A shield absorbs up to `amount` damage (of `types`, or any), then breaks.
defineBehavior('shield', {
  init: (cfg, rec) => ({ shield: scale(cfg, rec, cfg.amount) }),
  onHitTaken({ set, rec, cfg }, hit) {
    if (cfg.types && !cfg.types.includes(hit.type)) return;
    const take = Math.min(rec.data.shield, hit.amount);
    rec.data.shield -= take; hit.amount -= take; hit.absorbed += take;
    if (rec.data.shield <= 0) set.remove(rec, 'depleted');
  },
});

// Reflection: a share of the damage taken goes back to the attacker (never a reflected hit; see combat.js).
defineBehavior('reflect', {
  onHitTaken({ rec, cfg }, hit) { if (!hit.reflected && hit.source) hit.reflect += hit.amount * scale(cfg, rec, cfg.fraction); },
});

// Lifesteal: a share of the damage dealt heals the attacker.
defineBehavior('lifesteal', {
  onHitDealt({ set, rec, cfg }, hit) { resource('health', set.owner)?.add(set.owner, hit.amount * scale(cfg, rec, cfg.fraction)); },
});

// v397 (roadmap 127): when it takes hold, it puts other statuses on too (the Mossmother's Overgrown roots you first).
defineBehavior('chain', {
  onApply({ set, rec, cfg, chain }) { for (const id of cfg.statuses) set.apply(id, { source: rec.src }, chain); },
});

// Once its stacks reach `at`, it becomes `becomes` (the Rimehorn's Deep freeze, four times over: frozen solid).
const crossed = ({ set, rec, cfg, chain }) => {
  if (rec.stacks < cfg.at) return;
  set.remove(rec, 'reacted');
  set.apply(cfg.becomes, { source: rec.src }, chain);
};
defineBehavior('threshold', { onApply: crossed, onRefresh: crossed });

// One of several sets of modifiers, drawn when it takes hold and kept (saved) on the record (the Prism Golem's
// fracture: a weakness to one element at random).
defineBehavior('pick', {
  init: (cfg) => ({ pick: Math.floor(Math.random() * cfg.choices.length) }),
  mods: ({ rec, cfg }) => cfg.choices[rec.data.pick ?? 0],
});
