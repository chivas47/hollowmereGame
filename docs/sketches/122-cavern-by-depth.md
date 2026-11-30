# 122: The Sunken Cavern by depth

Nuno (November 2026): once the Hollow was done and tested (120, 121, the engine in 121d), the Sunken Cavern gets the
same treatment. Like 120, this is a long-term plan chosen by comparing other games, not a quick fix. This sketch is
for Nuno to choose from. Nothing is built until he picks.

## What the Cavern is for, and why it cannot copy the Hollow

The Cavern is Stardew's Skull Cavern by role (docs/GAME_DESIGN.md, v38). It has no lift, every visit starts at floor 1,
it is harder than the Hollow's bottom (strength 100 + 2n), it is rich in gold and umbrite, and its shafts drop you
3 to 8 floors at a cost in health. Its loop is not the Hollow's slow progress floor by floor. It is **one descent a
day: how deep can you get before the day or your health runs out?** Every decision should feed that question.

Today it repeats itself more than the Hollow ever did. Every floor is the same one-screen sand room with 40% rocks,
the whole creature list comes from floor 1, and depth changes only the umbrite odds. Floor 10 has the Ember Vent's
door and nothing else marks the way.

The Hollow's answer (20-floor bands, a guardian at each band's end) would hurt the Cavern:

- **No lift means every band is crossed every visit.** A slow mechanic you meet once in the Hollow, you meet every
  day here. Bands must be short and cheap to cross, or the descent turns into a commute.
- **Guardians on the way down every day.** In the Hollow a beaten guardian's floor turns plain. That works here too,
  but each guardian has to be worth the detour the first time and never block the run afterwards.
- **Big floors slow the descent.** The Hollow grew to 1.5 screens so its shapes had room. The Cavern's shapes need
  room as well, but each floor costs time, so they stay smaller (about 30 x 20).

## How other games handle a daily descent

| Game | What changes with depth | What keeps a run tense | Takeaway |
|---|---|---|---|
| Stardew, the Skull Cavern | Danger and iridium climb; no biomes | The day's clock; staircases and bombs to go faster; shafts | Depth is the score. The tools to skip floors are the strategy, but with no landmarks it becomes a grind |
| Noita | A biome every few levels, each with its own materials and hazards | A safe "holy mountain" between biomes: a shop and full health, then the next biome | A rest between bands gives rhythm and a reason to push to the next one |
| Spelunky 2 | Each world adds a hazard; shortcuts open over many runs | A ghost appears if you linger on a level | A soft clock per floor keeps you moving. Hard-won shortcuts make the start of a run quicker |
| Risk of Rain | Stages loop; the difficulty rises with time, not with levels | Time itself raises the danger | Taking too long is costly but never a wall |
| Deep Rock Galactic | Biomes with one signature hazard each (fungus, ice, magma, crystals) | Missions are short; hazards are telegraphed | One hazard per place, always warned before it hurts |
| Hades | A biome, one family of foes and one hazard; doors show their reward | The choice at each exit | Already in our engine (121): marked ladders |

## What fits the Cavern

1. **Short bands with a rest between them** (Noita): a band of 10 floors, then a camp floor where you can catch your
   breath. The camp is the band's landmark, and it is also the point where you decide whether to keep pushing.
2. **Every mechanic is about speed versus greed** (Skull Cavern): ways to drop faster cost health or loot, and greed
   (umbrite, tombs, chests) costs time.
3. **Hazards warned before they hurt** (Deep Rock): when crossing a band is daily, an unwarned hazard is only annoying.
4. **Shortcuts earned once, used every run** (Spelunky): a beaten guardian leaves a way to start deeper next time.
   This replaces the lift the Cavern never had, without giving it a lift.
5. **Floor types that speak to the run**: the engine (121d) gives the Cavern marked ladders for free. Its own types
   ask "fast or rich?", not the Hollow's puzzles.

## The plan

### Bands of 10, a camp at each band's end, then the Abyss

| Floors | Band | Look | Floor shape | Mechanic: speed or greed | Creatures (existing cavern kinds) | Stardew by role |
|---|---|---|---|---|---|---|
| 1-9 | **The Drifts** | pale sand, wind-carved stone | dunes: open sand fields with ridges of rock | **Sinking sand**: sand slows you (a surface in data/surfaces.js). **Sinkholes** crack open where you stand still: drop through for a free shaft (a few floors, a little hurt) or step off | dust devils, dune scuttlers, cave bats | the Skull Cavern's first floors |
| 10 | **The Ember Gate** (camp) | | a hand-built room: the Vent's door, a fire to rest by (as the Hollow's camp), a water jar | rest: health back once a day | none | |
| 11-19 | **The Buried Streets** | sandstone, tiles, broken pillars | streets of an old town: a grid of lanes, house-rooms with doorways | **Sealed tombs**: rooms closed by a stone door that a lever (somewhere on the floor) opens; inside, a chest or an umbrite seam. Time for loot | sand wraiths, tomb shades, bone walkers | the treasure floors |
| 20 | **The Street of Kings** (guardian) | | a long processional hall | the first guardian, a tomb king; beaten once, the way down opens and **floor 21 becomes a start** offered at the Cavern's door | | |
| 21-29 | **The Umbrite Veins** | dark rock, violet veins | narrow seams and wide chambers | **Tremors**: every so often the cavern shakes; shadows mark where rocks will fall for 1.5 s, then they land, hurting whoever is under them, blocking ways and bringing new ore. Umbrite is richest here | sand bulls, sand spitters, hollow serpents | the iridium depths |
| 30 | **The Veinheart** (camp) | | a cave of glowing umbrite: rest, a rich seam that refills daily | rest | none | |
| 31-39 | **The Drowned Necropolis** | wet sandstone, black water | causeways over dark water between tomb islands | **Rising water**: the floor floods slowly from its lowest ground; flooded ground slows you and hides rocks. The faster you find the ladder, the drier it is | scorch rex, tomb shades, serpents | |
| 40 | **The Sunken Throne** (guardian) | | a throne room over water | the second guardian; beaten once, **floor 41 becomes a start** | | |
| 41+ | **The Abyss** | the band each floor borrows | any band's shape | any band's mechanic, two at once from 41 (as the Hollow's Deep, data/hollow.js deepFloor) | the whole cavern list, stronger | the Skull Cavern's endless depths |

A **start** (the Spelunky shortcut) is offered at the Cavern's door once earned: floor 1, 21 or 41. Starting deeper
skips the floors above, their ore and their chances, so it is a choice and not a free skip.

### Floor types for the Cavern

The engine (121d) needs only data for this: `types: true` and the Cavern's own rows. Shared types that fit: plain,
clear, key, ambush, lost miner. Puzzle types (runes, the crystal song) stay in the Hollow. New, built for the run:

| Type | Goal | Reward | Why it fits |
|---|---|---|---|
| shaft | none: a marked ladder that drops 3 to 8 floors instead of 1, at the shaft's usual cost | depth | The Skull Cavern's main decision, now in plain sight at the exit |
| hoard | a rich floor: double gold and umbrite rocks, but no ladder until a key creature is down | ore | Greed for time |
| sinkhole (Drifts) | the floor is riddled with sinkholes: drop through one | depth | The band's mechanic as a whole floor |
| tomb (Streets) | three sealed tombs and three levers | a chest per tomb | The band's mechanic as a whole floor |
| quake (Veins) | the tremors come every few seconds; the ladder is in sight across the chamber | a chest | A race, like the Hollow's caving floor, but the danger falls from above |
| flood (Necropolis) | the water rises fast; reach the ladder on the high ground | a chest | A race against the water |

### Floor size

About 30 x 20 (the Hollow's bands are 36 x 24): room for streets, dunes and causeways, but a floor still takes well
under a minute to cross. Camp and guardian floors are one screen, as in the Hollow.

### What stays the same

- No lift: every visit starts at floor 1, or at a start once you have earned one.
- The strength curve, the ore (gold 18%, iron 15%, umbrite rising with depth), loot chests, the Vent's door on floor
  10, the Dune blade and the lodge goals.
- Damage follows Stardew by role (v365). A band's creatures are retuned in its own item, as in the Hollow.

## Questions for Nuno

1. **Starts at 21 and 41** (earned by beating a guardian). They replace the lift the Cavern never had. Without them,
   the bands beyond 20 are a long walk every day. Keep them, or keep "always from floor 1"?
2. **Bands of 10** (four bands, then the Abyss from 41), or 15?
3. **The shaft as a marked ladder.** Today a shaft hides under the ladder rock 25% of the time. As a floor type you
   see it and choose. Make it a type, keep it hidden, or both?
4. **Rising water and tremors** are the two mechanics most likely to annoy on a daily crossing. Both are warned before
   they hurt and both are tuned in their own item, with a balance check on how long a floor takes to cross.

## Nuno's answers (November 2026)

"These caverns are supposed to be challenging compared with the normal Hollow; the decisions should follow that idea."

1. **Starts at 21 and 41: kept.** Repeating floors you have mastered is tedium, not challenge. A deeper start is a
   harder run (stronger floors at once, none of the ore above), and it is earned by beating a guardian.
2. **Bands of 10: kept.** A new mechanic every 10 floors raises the difficulty faster than the Hollow's 20.
3. **Shafts: both.** The marked shaft ladder is a choice; the ladder rock keeps its hidden 25% shaft.
4. **Rising water and tremors: both kept**, tuned to punish more than the Hollow's hazards. Also, toward the same
   end: camps give back half your health (the Hollow's camp gives all of it), and the Abyss stacks two mechanics from
   floor 41 instead of 61.

## What the delve simulator found (122c, tools/delve.mjs)

Mid gear (greatsword, gold pickaxe, 140 health, 6 dishes), 40 one-day runs from floor 1, after 122b:

| | The fast player | The greedy player |
|---|---|---|
| Deepest floor (median, middle half) | 27 (21 to 29) | 6 (4 to 9) |
| Runs ended by | health 17, day 22, energy 1 | day 40 |
| Ore and gems a run | 9,135g | 5,616g |
| Drifts: game minutes a floor | 120 | 227 |
| Old one-room floors below (11 to 40): minutes a floor | 63 to 87 | 95 |
| Health lost a floor: Drifts, then 11-20, 21-30, 31-40 | 10%, 14%, 19%, 32% | |
| Caught by sinking sand a run | 0.00 | 0.03 |

What it means for the bands still to build:

1. **The Drifts cost the most time a floor**, against the plan (early bands cheap to cross). The cause is the ladder search: half of about 130 rocks on a 30 x 20 floor. Options for 122f: Stardew's rule (each rock broken raises the ladder's chance as fewer remain), fewer rocks on big floors, or more shafts and sinkholes in the Drifts.
2. **Sinking sand is toothless while mining:** a pick strike (under a second) never reaches the sand's 1.5 s. It catches only long fights. Options: a shorter `still`, or counting the time mining several rocks from one tile.
3. **Greed does not pay:** the greedy player earns 40% less a run than the fast one, because time spent on ore costs the deeper, richer floors. The hoard floor and ore values may need to reward stopping more.

These are measurements for Nuno to choose from, not changes: each lands in its own item. Nuno chose (122d): Stardew's ladder rule for the first, a shorter `still` (0.8 s) for the second, and the Hollow's first floors with them. The third: 122e (richer Cavern rocks, hoards that lean to umbrite and guard a chest).

## Delivery

One band per roadmap item and pull request, top to bottom, each with its look, shape, mechanic, art, tests and a
playtest, as in 120. Built on the engine: the Cavern's bands are its data/zones.js entry plus a band list.

| Item | What |
|---|---|
| 122a | Bands in the Cavern (zones.js `bands`, sizes 30 x 20, `types: true` with the shared types) + the Drifts: dunes, sinking sand, sinkholes |
| 122b | The Ember Gate camp (floor 10) and the Cavern's own floor types: shaft, hoard, sinkhole |
| 122f | The Buried Streets: lanes and house-rooms, sealed tombs and levers, the tomb type; the Street of Kings and its guardian; starts at the Cavern's door |
| 122g | The Umbrite Veins: tremors and falling rock, the quake type; the Veinheart camp |
| 122h | The Drowned Necropolis: rising water, the flood type; the Sunken Throne and its guardian |
| 122i | The Abyss (41+): borrowed bands, two mechanics from 41; music by band (CAVERN_DEPTHS follows the new bands) |

After 122i, a playtest of the whole Cavern; then the Ember Vent and the Smoke Peak get the same treatment. (v389: every band is built; delivery ran 122a to 122i, the delve simulator and two tuning items joining the bands.)
