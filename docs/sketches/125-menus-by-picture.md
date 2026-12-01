# 125: Menus you read by picture

Nuno (December 2026): "Make menus more enjoyable and pretty. In the inventory each item should have a little icon of
the item itself. Other menus should have things that make them easy to identify, not just a huge list of text: it
should be easy to identify the items by just looking, and not to have to read."

Like 120 to 123, this is a plan; Nuno chooses from it before anything is built.

## Where the menus are today (the December 2026 sweep, late-game save)

Only three places show pictures: the Bag's **Items** tab (a grid of item icons, 52a and 77e), the shipping bin and
chests, and the hotbar. Everything else is text:

| Menu | What it is now |
|---|---|
| Bag: Gear, Tools and seeds, Wardrobe, Fish log, Skills | text rows ("Steel shortsword dagger, damage 8", "Turnip seeds × 5") |
| Every shop and trader (store, smithy, boathouse, bookseller, island and desert traders, festival stalls, the forge's gems) | a name, a line of text and a Buy button |
| Crafting and cooking | "Needs 1 Iron bar (you have 63), 1 Copper bar (you have 231)" |
| Journal: People, Animals, Creatures, Fish, Museum, Achievements, Calendar | text lists; Creatures is a column of "???"; Museum and Fish list what is missing as lines |
| Friends, the barn, coop and ranch, the quest board, mail | text lists of names |
| Tabs everywhere | words only |

The pictures needed already exist: every item's icon (render/itemIcons.js `iconURL`), weapons (`weaponIconURL`),
the menu hub's glyphs (render/menuIcons.js), people (`drawPerson`), farm animals (`drawAnimal`, `drawCoopAnimal`) and
creatures (`drawMonster`). So this is mostly wiring, not new art.

## How other games do it

| Game | What it does | Takeaway |
|---|---|---|
| Stardew Valley | Shop rows lead with the item's icon and a coin price; crafting shows the result and each ingredient as icons with counts; the collections tab is a grid, missing ones as dark silhouettes | Icon first, number second, words last |
| Animal Crossing: New Horizons | Every menu tab is an icon; the critterpedia is a grid of silhouettes that fill in | A collection reads at a glance as a grid |
| Spiritfarer, Cozy Grove | Recipe cards: result big, ingredients small beneath, missing ones red | You see what you lack without reading |
| Pokémon (any) | Unseen entries are numbered silhouettes, not "???" lines | The shape of what is missing is itself a goal |

## What fits

1. **Icon first.** Every row that is a thing (an item, a tool, a person, an animal, a creature) starts with its
   picture at 2x (32 px). The name stays, smaller; the long text moves to the detail line or a tooltip.
2. **Numbers as chips, not sentences.** Prices as a coin chip ("●250"), have/need as "63/1" in green or red, hearts
   as hearts, stars as stars.
3. **Collections as grids.** Fish, Museum, Creatures, Animals: a grid of pictures; missing ones as dark silhouettes
   (never "???" lines, never a line of "Not yet donated").
4. **Every tab gets a glyph** beside its word, from one icon set, so a tab is found by shape.
5. **One kit, used everywhere.** `ui/picture.js` builds the pieces (an icon of any thing, a picture row, a chip, a
   grid cell); dialogs call it instead of building their own HTML, so the next menu gets it for free. The sweep's text
   size rule (16 px) stays.

## The plan

| Item | What |
|---|---|
| 125a | The kit (`ui/picture.js`: icon of any item, weapon, ring, hat, tool, person, animal, creature; picture rows, chips, grid cells) and tab glyphs everywhere; the Bag's Gear, Tools and seeds, Wardrobe, Fish log and Skills tabs |
| 125b | Shops and trades: every shop, trader, festival stall, the bookseller, the forge's gems, the bin: icon, coin chip, greyed when you cannot afford it |
| 125c | Crafting and cooking as recipe cards: the result's icon, each ingredient's icon with have/need in green or red |
| 125d | The Journal's collections as grids (Fish, Museum, Creatures with silhouettes until met, Animals), People and Friends with each neighbour's face and hearts, Achievements with a medal or a lock |
| 125e | The rest: barn, coop and ranch (each animal's picture), the quest board (who asks, the item's icon), mail, the mill, ponds, the Calendar's birthdays with faces |

Each item: before and after screenshots of every dialog it changes (desktop and phone), and the sweep run clean.

## Numbers

None: no prices, energy or loot change, so no Stardew counterpart and no balance shift.

## Questions for Nuno

1. **Missing entries as silhouettes** (Stardew's and Pokémon's way: you see the shape of what you have not found), or
   hidden until found? I'd use silhouettes.
2. **Neighbours' faces:** drawn from their walking sprites (no new art, ready now), or new portrait art (a big art
   item of its own)? I'd start with their sprites; portraits can come later without changing the kit.
3. **Order:** 125a to 125e as listed (the Bag first, since you named it), or another?

## Nuno's answers (December 2026)

All three as recommended: missing entries as dark silhouettes; neighbours' faces from their walking sprites (portraits
can replace them later); the order 125a to 125e as listed, the Bag first.
