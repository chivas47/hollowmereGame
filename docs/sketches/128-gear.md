# 128: Gear with stats

Nuno (December 2026): "Revamp the gear system: there should be stats for gear. The UI should be like Diablo IV,
fitting the theme of Hollowmere. Ten equipment slots; two-handed weapons take both hands. Randomized stats and
affixes; base stats from the item type. All gear can be reforged at the blacksmith."

Like 120 to 125, this is a plan; nothing is built before Nuno agrees to it. His first answers are in already (below).

## What there is today

| Slot in Nuno's list | Today |
|---|---|
| Main hand | 13 fixed weapons in three kinds (sword, dagger, club: data/weapons.js), on the hotbar's sword slot; forged gems (the forge), enchantments, tiers by kills |
| Off hand | none |
| Helmet | 17 hats, cosmetic only (wardrobe) |
| Chest armor | shirts and trousers, cosmetic only |
| Gloves | none |
| Boots | 8 shoes, defense 1 to 5 (Stardew's boots) |
| Amulet | none |
| Ring 1, Ring 2 | 13 fixed rings, two worn (Stardew's two ring slots) |
| Trinket | the forge's trinkets (S.trinket: the frost rod, ...) |

So half the slots exist with fixed items and fixed effects; nothing rolls, nothing has rarity. Stats already have one
home: the status system's calculator (roadmap 126, `value()` with `addModifierSource`), which gear will feed.

## How other games do it

| Game | What it does | Takeaway |
|---|---|---|
| Diablo IV | A paper doll of slots around the hero; items by rarity colour (common, magic, rare, legendary, unique), base stats by type plus rolled affixes; tooltips compare with what you wear; the occultist rerolls one affix | Colour says worth at a glance; compare on hover; reroll one line |
| Stardew Valley | Two rings, boots, a hat; fixed items; the forge adds gems and enchantments for cinder shards; 1.6 trinkets roll a stat | Small numbers on a farm game's scale; cinder shards pay for the forge |
| Grim Dawn, Path of Exile | Affix pools per slot, item level gating stronger tiers | Item level from where it dropped keeps early finds small |

## What fits (Nuno's answers, December 2026)

1. **Four rarities:** common (base stats only), uncommon (1 affix), rare (2), epic (3), coloured like Diablo's
   (white, blue, yellow, purple) in Hollowmere's palette. A unique tier can come later.
2. **No magic** (the game has none): a staff is a two-handed long-reach weapon; a tome is an off hand for skills and
   critical hits; a catalyst is an off hand that adds elemental damage (fire, frost, poison, lightning, through the
   status system's damage types) to your hits; shields block and add defense; a second dagger is an off hand.
3. **Armor for stats, the wardrobe for looks:** helmets and chest armor hold stats; hats and shirts still decide how
   your farmer looks (Diablo's transmog). Nothing cosmetic you own changes.
4. **From creature drops and chests:** rarity and item level rise with depth and zone; bosses drop better. Reforging
   at the blacksmith, for cinder shards and gold (Stardew's forge currency).

## The model

- **Base types** (data): each item type has its slot, hands (1 or 2), base stats scaled by item level, and an affix
  pool. The 13 weapons, 13 rings, 8 boots and the trinkets become base types with their present stats and effects
  (a ring's special stays its special), so nothing you own gets weaker.
- **Item instances** (the save): `{ id, base, rarity, level, affixes: [{ stat, value }], forged, ench }`, in a bag of
  gear; equipped by slot (`S.gear.mainHand`, ...). A two-handed main hand empties the off hand.
- **Stats** go through the calculator: each worn item is a modifier source, so speed, defense, attack speed, crit,
  luck, resistances and the debuffs' attributes (127) all add up in one place, deterministic.
- **Affixes** (data): per slot, with tiers by item level, on the Stardew scale (a ring's +10% crit, boots' +1 defense,
  gloves' +5% attack speed). Rolled once, kept in the save.
- **The hotbar does not change:** its sword slot uses the main hand, whatever it holds.

## The plan

| Item | What |
|---|---|
| 128a | Gear as items: base types, instances, the ten slots, two-handers; stats through the calculator; today's weapons, rings, boots and trinkets moved over with their stats (a save migration) |
| 128b | Rarity and affixes; drops from creatures and chests by depth and zone, bosses better |
| 128c | The equipment screen in Diablo's shape and Hollowmere's look: the farmer between two columns of slots, items by rarity colour, tooltips that compare with what you wear |
| 128d | New kinds: helmets, chest armor, gloves, amulets; off hands (shields that block, tomes, catalysts with elemental hits, a second dagger); the two-handed staff and hammer |
| 128e | Reforging at the blacksmith: reroll one affix (or the rarity's set) for cinder shards and gold |

Each: tests, the balance and delve reports (gear makes combat easier; drops must not flood the bag), before and after
screenshots of every changed dialog.

## Questions for Nuno

1. **Boots' dodge:** there is no dodge (127). Boots give speed and defense instead. Agree?
2. **The forge's gems and enchantments** on weapons: keep them on top of affixes (Stardew's forge, a second way to
   improve a weapon), or fold them into reforging?
3. **The bag:** gear drops add up. A gear tab with a limit (say 36), selling extras to Bram, or no limit?
4. **Order:** 128a to 128e as listed, or the equipment screen (128c) right after 128a so you can see it early?

## Nuno's answers to the four questions (December 2026)

All as recommended: boots give speed and defense (no dodge); the forge's gems and enchantments stay on top of
affixes, and forged weapons keep everything; a gear bag of 36 slots, extras sold to Bram or salvaged into cinder
shards, a full bag leaving drops on the floor; the order 128a, 128c (the screen early), 128b, 128d, 128e.
