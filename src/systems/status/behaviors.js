// v396 (roadmap 126): the built-in behaviors. A status lists any of them ({ type, ...settings }); one status can
// combine several (a poison that slows: periodic and modify). A new behavior is defineBehavior() in a module of its
// own, imported once; nothing here changes. Settings named perStack scale with the record's stacks.
import { defineBehavior } from './registry.js';
import { levelsToMods } from './statusSet.js';
import { dealDamage, resource } from './combat.js';

const scale = (cfg, rec, v) => (cfg.perStack ? v * rec.stacks : v);

// Attribute modifiers: mods [[attribute, op, value, priority?]], or fromLevels (params.levels, the food buffs' way).
defineBehavior('modify', {
  mods: ({ rec, cfg }) => (cfg.fromLevels ? levelsToMods(rec.params?.levels, cfg.perStack ? rec.stacks : 1)
    : cfg.mods.map(([a, op, v, p]) => [a, op, op === 'override' ? v : scale(cfg, rec, v), p])),
});

// Every `every` seconds: amount of a resource (health, energy). Below 0 on health, a hit of damage type `damage`
// (damage over time, through resistances and shields); otherwise a heal or a drain.
defineBehavior('periodic', {
  every: (cfg) => cfg.every,
  onTick({ set, rec, cfg }) {
    const n = scale(cfg, rec, cfg.amount), owner = set.owner;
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
