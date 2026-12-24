# Status effects: how they are built and extended

Read this before adding a buff, a debuff, a damage type or anything that changes a stat for a while. Roadmap 126
(v396). Every timed or conditional change to a farmer or a creature goes through this system; nothing keeps its own
timer or adds to a stat by hand.

## The parts

| Part | File | Holds |
|---|---|---|
| Definitions | `src/data/statuses.js` | Every status as data: name, icon, buff or debuff, category, tags, duration or game clock, group, stacking, blocks, reactions, behaviors. Frozen when registered |
| Attributes | `src/data/attributes.js` | Everything a modifier may change, with its base (defense, attackMult, moveSpeed, luck, skills, resist_<type>, statusResist_<category>) |
| Damage types | `src/data/damage.js` | Damage types and their categories (physical, elemental, magical, environmental, psychological) |
| Registry | `src/systems/status/registry.js` | `defineStatus`, `defineBehavior`, `definePolicy`, looked up by name |
| Behaviors | `src/systems/status/behaviors.js` | modify, periodic (damage over time, healing, drain; `apply` a status each tick; `when` a condition), control (immobile, noAttack), shield, reflect, lifesteal, chain (puts other statuses on), threshold (stacks become another status), pick (one of several modifier sets, rolled) |
| Stacking | `src/systems/status/policies.js` | replace, refresh, stack, extend, independent, ignore |
| One owner's statuses | `src/systems/status/statusSet.js` | Apply (resistance, blocking, reactions, stacking, groups), remove, flags, the modifiers for the calculator, time passing |
| Calculator | `src/systems/status/modifiers.js` | `value(attr, owner, base)`: the only place an attribute is worked out |
| Damage | `src/systems/status/combat.js` | `resolveHit`, `dealDamage`: resistances, immunity, shields, reflection, lifesteal for every hit |
| Scheduler | `src/systems/status/scheduler.js` | One world updater for every status in the game; day end |
| Saves | `src/systems/status/persist.js` | Checking saved records on load |
| Words | `src/systems/status/describe.js` | What a status tells the player (name, effects, when it ends) |
| Creatures' debuffs | `src/data/debuffs.js`, `src/systems/afflictions.js` | v397 (roadmap 127): every creature's and boss's debuff, the share of blows that give it; the player's caps (max energy, health) kept in step |
| A guardian's stand | `src/data/statuses.js` `lairguard`, `lairopen` | 263: on its guard it takes less (`damageTaken`), thrown open it takes more and is immobile; put on by `src/systems/lairs.js` and `lairKit.js`, numbers in `src/data/lairs.js` |
| HUD | `src/ui/statusBar.js`, `src/render/statusIcons.js` | The icons under the meters, with tooltips; they only listen to events |
| Public face | `src/systems/status/index.js` | Everything other systems import |

## Rules

- **Definitions never change at run time.** Everything that changes (time left, stacks, a shield's strength) is on the
  record, which is plain data: `{ id, seq, stacks, left, until, params, src, ticks, data }`.
- **Read attributes through `value()`** (or the old names in systems/buffs.js: `buff`, `luck`, `speedMult`,
  `attackMult`, which call it). Never sum statuses yourself.
- **The order of a calculation is fixed:** `(base + flat) * (1 + addPct) * each (1 + mulPct)`; an override replaces
  the result (highest priority, then the latest). Registered sources first, then statuses in the order applied.
- **Every hit goes through `resolveHit`** (health.js `hurtPlayer` and monsters.js `hitMonster` do): the target's
  resistance to the type, its statuses (`onHitTaken`), then the attacker's (`onHitDealt`). Reflected damage is never
  reflected again.
- **Reactions are cut off** after `MAX_REACTION_DEPTH` (3) or when a status would appear twice in one chain
  (`status:loop`), so no pair of reactions can loop.
- **No status runs its own timer.** The scheduler visits the player and each creature that has statuses, and lets a
  creature's go when it is empty or the creature is gone (`addLifeCheck`).
- Statuses that belong to a moment (a stun, a burst of speed) say `save: false`. The player's others are saved as
  they are; loading drops anything unknown or broken.

## Adding things

**A status** with existing behaviors: an entry in `data/statuses.js` (a creature's debuff: `data/debuffs.js`, and its row in AFFLICTIONS). That is all; no code. Apply it with
`apply(owner, id, { duration | until, params, source, stacks })`. Give it an icon in `render/statusIcons.js` if the
player will carry it.

**A behavior:** `defineBehavior(type, { mods?, flags?, init?, onApply?, onRemove?, every?, onTick?, onHitTaken?,
onHitDealt?, describe? })` in a module of its own, imported by `index.js`. Settings marked `perStack` should scale
with stacks. Never name a setting `type` (it is the behavior's own key). A behavior that applies statuses passes
`ctx.chain` on (the loop guard). A condition for `when`: `defineCondition(name, (owner) => ...)`.

**A stacking policy:** `definePolicy(name, (current, incoming, def) => ...)` returning `'add'`, `'replace'`,
`'ignored'` or the word for what it did to `current`, which becomes the event.

**A damage type:** a line in `data/damage.js`. Its resistance attribute exists from then on.

**An attribute:** a line in `data/attributes.js`, then read it with `value()` where it matters.

**A permanent bonus** (a ring, a book, a profession): `addModifierSource((owner, attr, push) => ...)`, read on every
calculation, as systems/buffs.js does for the Tailwind Treatise.

**A new kind of owner** (a pet, an animal): give the system its damage (`addDamageSink`), its resources
(`addResource`) and when one of them is gone (`addLifeCheck`), as monsters.js does for creatures.

## Events (for the HUD, sound, effects, animation)

`status:applied`, `status:refreshed`, `status:stacked`, `status:extended`, `status:removed` (`reason`: expired,
cleansed, replaced, reacted, depleted, day), `status:resisted` (`why`: immune, blocked), `status:reacted`,
`status:loop`. Each carries `{ owner, id, rec }`. Presentation listens; gameplay never calls presentation.

## Performance

One updater for everything; a creature with no statuses costs nothing. Reading an attribute reuses one accumulator
and each record's modifiers are worked out once per change of its settings or stacks. The budget test
(tests/status.test.mjs) keeps 400 creatures with three statuses each under 8 ms a frame in Node.

## Who reads which attribute (v397)

moveSpeed: player.js (and the delve's walking). attackSpeed, missChance, attackMult: monsters.js (swings).
noAttack: interact.js (tools and swings, not doors or talk), specials.js. immobile: player.js. energyCost:
world.js useEnergy (a free action stays free). healReceived, maxHpMult: cooking.js, health.js, afflictions.js
hpCap. maxEnergy: upgrades.js recalcStats, on every status change. vision: mine.js (the light round you, a dark
floor's pool). damageTaken, heavyDamageTaken: status/combat.js. resist_<type>: status/combat.js.

## Built but not yet used by content

Reactions and category resistances work and are tested, but no creature, item or food uses them yet (a cure, a
fire-resistant ring): design choices for the roadmap. Shields, reflection and lifesteal are in play since roadmap 137i:
the guardian ring's `guarded` (shield 20), the Prism Golem's `prismsheen` (reflects a twentieth) and the Mourning
haunt's `gravethirst` (heals by half). A monster's permanent statuses are listed in data/monsters.js `statuses` and
put on by systems/monsters.js `innate()` the first frame it is alive.
