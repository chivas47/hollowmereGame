# 138: Sanity and the night

Nuno (December 2026): "I want to make Hollowmere unique by giving sanity. Sanity goes lower with the time the player
is awake. The player shouldn't automatically pass out at 2 am; he can continue, but his sanity meter goes lower. It
starts hallucinating, shadow monsters that attack him. This should be explained when the player is starting out, with
a cutscene and not just text."

Nuno's answers to the first questions:

- **At zero:** you collapse and wake at home, at a cost.
- **Drains and restores:** time awake, darkness, the mines and monsters drain it; farm life restores it (sleep,
  meals, friends, festivals, the pet). **But gentle: it is still a cozy game, and this must never become a chore.**
- **Who:** everyone, gentle by default; a setting turns the shadows up or off.
- **Teaching:** Bram hints at it in the opening; a full cutscene the first night you stay up past midnight.

Second answers: keep "Sanity" (or a word close to it); 15 an hour; **a farmer can stay up through one night but
never two in a row**; the collapse cost is right; the Lamplighter explains it.

This is a plan. Nothing is built until Nuno agrees to it. Sanity has no Stardew counterpart, so **every number below
is a proposal for Nuno**, not taken from the Stardew scale (CLAUDE.md: stop and ask).

## The rule that keeps it cozy

**A normal day never touches sanity.** A farmer who goes to bed before midnight and does not go deep into the mines
never sees it drop and never has to manage it. The meter is not even on screen until the first night scene. Sanity
is what late nights and the deep dark cost you, not a third bar to keep topped up. Every number below is set by this
rule: if a playtest shows players watching the meter in daylight, the drains are too strong.

## What there is today

| Part | Today | Where |
|---|---|---|
| The end of the day | 2 am (3 am with the town's street lamps) you pass out, wake with 60% energy; a cutscene the first time | systems/clock.js, core/time.js `dayEnd`, systems/days.js `sleep(true)` |
| Night | Windows and lamps light after dusk; Mournfield's dead rise after dark | systems/nightlights.js, systems/duskmarch.js |
| Statuses | Timed and conditional effects, resistances, damage types; a `psychological` category with the `psychic` type, unused | docs/STATUS.md, data/damage.js |
| Creatures | Kinds, spawns by map and depth, sprites, debuffs | data/monsters.js, systems/monsters.js |
| Cutscenes | Scripted scenes: camera, actors, lines, fades, choices | data/cutscenes.js, systems/cutscene.js |
| The Lamplighter | Trades in the sewer after dark; a friend and possible roommate | data/npcs.js `lamp` |

## The meter

`S.sanity`, 0 to 100, saved. Shown under the energy bar from the first night scene on, as a small moon that wanes
(no number unless you hover over it). Everything that changes it goes through one function, `mind(n, why)`, in
`systems/sanity.js`, which also sends `sanity:changed`.

### What drains it (proposed)

| Source | Drain | Note |
|---|---|---|
| Awake after 2 am | 15 an hour, outdoors in the dark | From 100, 60 by 6 am: one sleepless night leaves you at about 40 |
| Awake after 2 am, in light | 10 an hour | At home, indoors with a lamp, under the town's street lamps (the lamps project now slows the drain instead of moving the faint) |
| A second night without sleep | double: 30 in the dark, 20 in light | Sleepless (below) |
| The mines | 2 an hour from floor 40 down, 4 from floor 80 | Light (the lantern ring, a lit floor) halves it. A day's delve costs about 10 to 20 |
| Mournfield and the Duskmarch at night | 4 an hour | Their lore is the night |
| A shadow's hit, a `psychic` hit | its damage, as sanity | Status system, `psychological` category |

### What restores it (proposed)

| Source | Restores | Note |
|---|---|---|
| Sleep in bed before 2 am | all of it | The usual night: you wake at 100 |
| Sleep in bed after 2 am | to 70 | A late night leaves a mark the next day, nothing more |
| Sleepless | food, friends and the pet stop at 50 | Only sleep clears it |
| A cooked meal | 5 to 15, by the dish | Not raw food |
| Talking to a neighbour at 4 hearts or more | 5, once a day each | |
| Patting the pet | 5, once a day | |
| A festival | to 100 | |
| Coming out into daylight from the mines | 10 | Relief |

## The night, past 2 am

2 am no longer ends the day. The sky stays dark, the shops stay shut, and sanity starts to drain. You go to bed when
you choose.

**One night without sleep, never two.**

- **Dawn while awake.** If you are still up at 6 am, the new day starts around you: crops grow, the bin pays and the
  morning report shows, as after sleep, but you stay where you are. Energy comes back to half (a second wind), not full.
- **Sleepless.** Until you next sleep you carry a Sleepless status (status system): food, friends and the pet cannot
  raise sanity above 50, and the night's drain is doubled.
- **So a second night always ends in a collapse.** At most 50 at 2 am, draining 30 an hour (20 in light): zero by
  3:40 am in the dark, 4:30 am under a lamp, always before dawn. Nothing can push it past 6 am, so a day never runs
  on twice.
- Sleeping in bed, at any hour, clears Sleepless.

Economy (balance report): the extra hours are worth little, since nothing is open and crops grow only overnight.
What a farmer gains is time for fishing, foraging and the mines, paid for with sanity. The balance bot keeps going
to bed as it does now; a separate run lets it stay up until 4 am, to measure the gain.

## The stages

| Sanity | Stage | What you notice |
|---|---|---|
| 100 to 60 | Steady | Nothing |
| 59 to 35 | Uneasy | The edges of the screen darken; whispers in the ambience; a shape at the edge of sight that is gone when you look |
| 34 to 15 | Shaken | Hallucinations (below); shadows appear, hanging back |
| 14 to 1 | Breaking | Shadows come for you |
| 0 | Collapse | You drop |

### Hallucinations

Things that are not there, drawn only for you (never saved, gone when you recover):

- forage that vanishes when you reach for it
- a neighbour's silhouette standing in the field, gone when you come close
- footsteps behind you that stop when you stop
- a crop that seems wilted for a moment
- the shipping bin's lid lifting by itself

They do nothing to the farm. They are there to unsettle, and they get more frequent as sanity falls.

### Shadows

A new creature family drawn in our own style (pixel art with no outline, smoke at the edges), not a copy of any
game's art. They exist only while you are Shaken or worse, and fade when you recover or reach light.

| Kind | Stage | Behaviour (proposed) |
|---|---|---|
| Watcher | Shaken | Stands at the edge of the light and stares. Harmless. Walk at it and it is gone |
| Creeper | Breaking | Slow; drifts toward you; a hit takes 8 HP and 5 sanity |
| Lunger | Breaking, below 8 | Waits, then lunges; a hit takes 15 HP |

Killing a shadow gives back 10 sanity: you faced it. They drop nothing, so they are not a farm for loot. With the
**Shadows** setting on Gentle (the default), Breaking shadows are half as frequent and deal half damage; on Off,
none appear, and the meter and collapse still work.

## Collapse

At zero: the screen goes dark and you wake at home the next morning. Gentle cost (proposed):

- energy 50% (today's pass-out gives 60%)
- sanity starts the day at 60
- **no gold lost** (Stardew charges up to 1,000g; keeping it out is the cozy choice)

In the mines a collapse works like a faint there: carried out, the same as today.

## Teaching it

1. **The opening.** Bram's last line changes from "Get some sleep before two, or you'll drop where you stand" to
   something like "Get to bed at a decent hour. The nights out here are long, and they don't sit well with people
   who stay up in them." A hint and nothing more; no meter yet.
2. **The first night past 2 am** (when the drain starts). A cutscene: the lamps gutter, the farm goes quiet, a Watcher at the edge of
   the light. The Lamplighter walks out of the dark with his lantern: the shadows are drawn to tired minds; light,
   company, a hot meal and sleep keep them off. As he leaves, the moon appears on the HUD. If you never stay up
   that late, you never need the lesson.
3. **The first time you reach Shaken.** A tip card (data/tips.js), with an arrow toward home.
4. The journal's Hints tab gets a Sanity page.

## Saves and players

- New: `S.sanity` (100) and `S.settings.shadows` ('gentle'); the night scene's seen flag in `S.cutscenes`. No
  migration needed: old saves start at 100.
- Something players rely on shifts: **the 2 am faint is gone.** Say so in the PR and the changelog.
- Two-player: each farmer has their own sanity. The bed still waits for both.

## Pieces (one PR each)

| Item | What |
|---|---|
| 138a | The meter: drains, restores, the night past 2 am, dawn while awake, Sleepless, collapse, the HUD moon, Bram's opening line, the night cutscene with the Lamplighter. The bot learns the night. |
| 138b | Uneasy and Shaken: the vignette, whispers, hallucinations. |
| 138c | Shadows: the three kinds, art, the Shadows setting. |
| 138d | Sanity in the mines and the Duskmarch; meals, friends and the pet restore it. |
| 138e | The tip card, the journal page, two-player. |

138a ships the whole loop with only time awake and sleep, so it can be played and judged before anything else is
added.

## Questions for Nuno

Answered: the name (Sanity), 15 an hour, one sleepless night but not two, the collapse cost, the Lamplighter.

Still open:

1. **The mines:** drain from floor 40 down, or not at all?
2. **Dawn while awake:** energy back to half, or nothing back (only sleep restores energy)?
