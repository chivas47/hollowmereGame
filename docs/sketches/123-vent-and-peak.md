# 123: The Ember Vent and the Smoke Peak

Nuno (November 2026): with the Sunken Cavern done (122), the Ember Vent and the Smoke Peak get the same treatment.
Like 120 and 122, this is a long-term plan chosen by comparing other games. Nuno chooses from it; nothing is built
before he does.

## What they are today, and the problem underneath

Both play the **same Stardew role**: the volcano dungeon. Each is a ten-floor climb of one-room floors, 6 to 8% lava,
cinder rocks, gold and umbrite, and a quiet room at the top (the Vent's forge, the Peak's summit cache). They share
all twelve of their creature kinds (data/monsters.js zone `vent`; systems/monsters.js gives the Peak the Vent's
creatures), and their numbers differ by a few percent (strength 130 + 3n against 100 + 3n). Only the Peak's tide nuts
(floors 2, 4, 6 and 8) and their way in (the Cavern's floor 10 against the island's mountain) set them apart.

So the Hollow's and the Cavern's answer (bands, each with its own mechanic) is only half of it here. Without giving
each climb **its own identity**, the result would be two copies of one place. The plan does both:

- **The Ember Vent is heat and the forge:** a short, hard climb through the inside of a furnace, where the way across
  is something you make (cool the lava, time the vents). You go there for cinder shards and the forge.
- **The Smoke Peak is open air and height:** a climb up the outside of the island's mountain, where the weather is
  the danger (wind, smoke). You go there for tide nuts and the view from the top.

## How other games handle a short climb

| Game | What makes each floor different | Takeaway |
|---|---|---|
| Stardew, the volcano dungeon | Ten floors built from hand-made pieces; lava; switches and gates; a rest stop with a shop halfway; a forge at the top | A short climb should feel hand-made, with a midpoint to aim for |
| Spelunky 2, Volcana | Lava, conveyor belts, drills: the level is a machine you get through | Hazards that move on a rhythm make a short level tense |
| Hades, Asphodel | Lava everywhere; the room shapes push you along safe paths | Lava as a shape, not just a wall |
| Celeste | Wind that pushes, then wind you use to jump; each chapter one idea, deepened | Weather can be the whole mechanic, if it is readable and fair |
| Breath of the Wild, Death Mountain | Heat as a resource you manage; updrafts | Heat and air as things you plan around |

## What fits

1. **Ten floors are two bands of four, a camp on the 5th, the top room on the 10th.** Short bands suit short climbs;
   the camp gives the climb a midpoint, as Stardew's volcano does.
2. **Each band one idea you act on, not just survive** (Spelunky, Celeste): make your own way across lava; time the
   vents; lean into the wind; find the way through smoke.
3. **Everything warned, everything readable** (the Cavern's rule): rhythms you can see, weather you can feel before
   it bites.
4. **Each climb its own creatures**, split from today's shared twelve, so the two places stop feeling alike.

## The plan

### The Ember Vent: inside the furnace

| Floors | Band | Look | Floor shape | Mechanic | Creatures (from today's twelve) |
|---|---|---|---|---|---|
| 1-4 | **The Slag Galleries** | black slag, orange glow | lava lakes with stone shores | **Quenching:** the watering can cools a lava tile to stone for the visit (one charge of water each). Lakes cut the floor; you make your own bridge, and a deeper can goes further | ember slimes, magma sprites, ash swarms |
| 5 | **The Bellows Rest** (camp) | | hand-built | half health back once a day (as the Cavern's camps); a pool to refill the can | none |
| 6-9 | **The Bellows** | brass-red stone | halls crossed by vent lines | **Vents:** rows of vents blast fire on a rhythm you can see (a glow, then the blast); cross between beats | ember golems, magma rams, cinder hounds |
| 10 | the forge (as now) | | | | |

Floor types: the Cavern's shared ones, plus **quench** (the ladders across a lake: cool your own way, a chest on the
far shore) and **bellows** (a long hall of vents on a fast rhythm, the ladders at its end).

### The Smoke Peak: up the outside of the mountain

| Floors | Band | Look | Floor shape | Mechanic | Creatures (from today's twelve) |
|---|---|---|---|---|---|
| 1-4 | **The Ash Slopes** | grey ash, rock ledges | terraces and switchbacks in the open | **Gusts:** wind blows across the floor in gusts you see coming (ash streaming first); in a gust you are pushed (the momentum of data/surfaces.js), creatures too, and the edge of a ledge drops you back a floor | stormwings, crag spitters, scorch rex |
| 5 | **The Lookout** (camp) | | hand-built, open to the sky | half health back once a day; the island seen from above | none |
| 6-9 | **The Smoke Crown** | dark basalt, smoke | broken ground around fumaroles | **Smoke:** banks of smoke drift across the floor and you see only a little way inside one (the Hollow's darkness, moving); the ladders' signs glow through it | crag shells, hollow serpents, lurkers |
| 10 | the summit (as now) | | | | |

Floor types: the shared ones, plus **gale** (one long gust after another, the ladders upwind) and **smoke** (a floor
lost in smoke, with a lantern to light the way).

The tide nuts stay on floors 2, 4, 6 and 8, now on their bands' floors.

### Numbers to keep

- Strength curves, ore, cinder shards, chests, the forge and the summit cache stay as they are.
- The delve simulator (tools/delve.mjs) measures each band before and after, as for the Cavern.

## Questions for Nuno

1. **The two identities:** the Vent as heat and the forge, the Peak as open air and weather. Agree, or another split?
2. **Quenching with the watering can:** it ties a farm tool to the Vent (a bigger can, a longer bridge). Good, or keep
   the tools apart?
3. **Splitting the creatures:** each climb gets six of today's twelve. That changes which creatures live where
   (bestiary, lodge goals). Agree?
4. **A ledge that drops you back a floor** (the Peak's gusts): a real setback on a ten-floor climb. Keep it, or only
   push you about?

## Nuno's answers (November 2026)

All four agreed: the two identities; quenching with the watering can; the six-and-six creature split; and ledges that
drop you back a floor stay. One change in building (123a): the lava lurker goes to the Vent and the ash swarm to the Peak
(the sketch had them the other way round; their names belong where they now live).

## Delivery

| Item | What |
|---|---|
| 123a | Bands for the Vent and the Peak (zones.js `bands`, sizes, the creature split) + the Slag Galleries: lava lakes and quenching |
| 123b | The Bellows Rest camp, the Bellows: vents on a rhythm; the quench and bellows floor types |
| 123c | The Ash Slopes: gusts and ledges; the Lookout camp |
| 123d | The Smoke Crown: drifting smoke; the gale and smoke floor types; music by band for both |

After 123d, a playtest of both climbs.
