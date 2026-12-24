# Living neighbours: the workflow

Nuno's goal (October 2026): the neighbours should feel like real people with real lives, not props that loop a
path or stand on one tile. This file is the checklist for every change that touches how a neighbour lives. It
sits on top of the feature loop in `CLAUDE.md`; the items themselves are the "Living neighbours" track in
`ROADMAP.md`.

## The test: would a person do this?

Before building, walk one neighbour through the day and ask, at every hour, "what are they doing, and why?"
A neighbour feels real when:

1. **They have reasons.** Every block in their day answers a need: work, food, rest, errands, friends, a hobby,
   a worry from their story. "Walks the square" is not a reason; "walks to Wren's for flour before the
   bakery shuts" is.
2. **They react to the world.** Rain, a festival, a birthday, a closed shop, a friend nearby, the player
   standing in the way. The same day twice in a row is a smell.
3. **They notice each other.** Friends stop and talk, families eat together, rivals avoid each other. Two
   people side by side never stare past each other.
4. **They never freeze.** Standing still is fine only when it has a pose and a purpose (fishing, reading the
   board, watching the dance) and something small moves (blinks, emotes, a turn of the head).
5. **They are themselves.** What they do comes from their bio in `data/npcs.js`, their heart scenes and their
   vignettes: Odile fishes, Esme paints, Kit runs. Never a generic "villager" behaviour pasted on everyone.

## The pass for each change

1. **Write the day first, in plain words.** For each neighbour the change touches, a few lines: where they are
   each hour and why. Put it in the PR, so Nuno can read and correct the people before the code.
2. **Find the counterpart.** Stardew's villagers by role (schedule shape, rain days, festival behaviour, how
   often they move). Mechanics yes, expression no: our names, places, lines and art (PROJECT_INSTRUCTIONS rule 1).
3. **Data first.** Places, roles, routines and lines go in `src/data/` (`schedules.js`, `crowd.js`, `npcs.js`,
   `festivals.js`). Logic that plans or reacts goes in `src/systems/` (`npcs.js` walks them, `crowd.js` plans a
   festival, `chatter.js` makes neighbours notice each other). Drawing and poses in `src/render/`.
4. **Seed, do not roll.** Anything chosen for a day (who goes where, who meets whom) is seeded by the day, so a
   reload shows the same day. Looks-only randomness (an emote's timing) uses its own `rng`, never `Math.random`
   the game relies on.
5. **Nothing saved unless it must be.** Routines are worked out from the date and the save; a new saved field
   follows rule 6 (newState, merge, a migration).
6. **Test what a player would notice.** In `tests/*.test.mjs`: everyone has somewhere to be at every minute,
   never two on one tile, never on a solid tile, nobody stuck in one place all day, the same plan after a reload,
   and the special cases (jobs, rest days, rain).
   `tests/week.test.mjs` (v154) walks everyone through eleven days with the real updaters: keep it passing, and
   add a day to it when a change only shows on one (a new festival, a new weather).
7. **Watch it in the browser.** Playwright: set the day and time, stand in the place, wait a few game hours,
   screenshot before and after. Check nobody walks through walls, blocks a door or counter you need, or stands
   on top of someone.
   (v301) The walking itself keeps them off solid tiles and soft spots: systems/npcs.js walkTo goes round what has
   become solid since its path was found, round weeds, forage and crops where it can, to the nearest reachable tile
   when a place cannot be reached, and to the nearest open tile when an outdoor place is blocked (routes.js
   openNear). A place on a solid tile outdoors is still a data bug to fix, but it no longer shows.
8. **Keep the player's way clear.** Nobody stands in front of the festival table, a shop counter, a door or the
   quest board. Talking to a neighbour (`USE.neighbour`) must not steal a press meant for something else.

## What a festival looks like (v145, roadmap 74a)

- The neighbours with a job keep to it: Lio fiddles by the fountain, Hob stirs the soup at the Potluck and keeps
  the stall at Frostlight, Kit runs round the village during the Egg Hunt.
- Everyone else drifts between places in the square (`data/crowd.js` STATIONS): chat pairs, the fountain rim,
  the table sides, the notices, the ring round the ribbon pole on dance day. 40 to 110 minutes at each, never
  two on a tile, more likely to stop next to someone than alone.
- Two standing side by side turn and talk ("..." bubbles); dancers and Lio show a note now and then.

## Rain and doing (v146, v147)

- Rain (74b): outdoor blocks go to each neighbour's own shelter (`data/schedules.js` RAIN); two go out anyway,
  because not everyone hides from the weather.
- Doing (74c): where they stop, a prop for what they do there (`data/doings.js`, art in `render/doings.js`).
  A new place in a routine should get its doing too, or a reason not to.

## Meals and errands (v148)

- Lunch and the shopping are cut into the weekday routine by `dailyLife()` in `data/schedules.js`, so rain,
  festivals and the tests see them too. A new neighbour who is out at noon needs a LUNCH entry; a new shopper
  needs a place in SHOPPERS that does not share a time and aisle with anyone else's (the tests check).

## Friends (v149)

- Who likes whom is `data/friends.js` (FRIENDS, with a line of why). Friends get time together through ordinary
  blocks: an `along()` block follows the friend (Sunday walks), a VISITS entry puts the visitor beside the host at
  home, and Lantern tables seat them side by side. The festival crowd weights a place beside a friend highest.
- A new friendship needs at least one place in the week where you can see it, or it is only a line in a table.
- **They meet on purpose (247).** Every pair in FRIENDS has an entry in `data/meetings.js`: a day, an hour, a place, at least three conversations and an aside each. A new friendship needs one too (the test asks for it). Write a conversation as two people who have had it before: short lines, somebody wrong, no explaining for the player. Two meetings at the same time stay out of earshot of each other.

## Variety (v150)

- `vary()` in `data/schedules.js` changes only outdoor blocks, seeded by the date: a slow morning, an early or late
  evening, a round walked another way, a detour to a FAVOURITE place. Anything a player relies on (work hours, the
  Lantern, lunch, shopping, visits) stays put. A new neighbour who walks about should get a favourite place.

## Mornings and evenings (v151)

- A festival has a before and an after: the crew and the early arrivals (`data/crowd.js` SETUP, EARLY) and the
  lingering and walking home (CLOSE). A cottage window is lit only while its owner is in (`homeNow()`), so the
  village at night shows who is home.

## Talking about the day (v152)

- `systems/topics.js` picks a line about what is going on, before their usual words. New events that the whole
  village would notice (a new festival, a new kind of weather) should get a topic, written in `data/topics.js`.

## Talking about what you did (v153)

- `systems/news.js` keeps a small saved record of today (G.S.news) and turns it into yesterday's at night; topics
  use it the next day. A new notable act (a building finished, a legend caught) adds a field to `recordDay()`,
  a line in `data/topics.js` NEWS, and a test. Old saves get a migration step that starts the count from what they
  already have.

## What the valley remembers (143)

`systems/valley.js` writes milestones into `G.S.valley.got` each morning; `data/valley.js` holds their lines. A new
milestone needs a `test` on `facts()`, a title, shared `news` and `memory` wordings, and `by` lines for the neighbours it
touches most. News of a milestone comes before yesterday's other news; memories come after places and weather, now and
then. `tests/valley.test.mjs` checks every line fills in for every neighbour.

## Moods (134i)

`data/moods.js` LIFE: what lifts or lowers a neighbour, by weather, with the line they say about it. A new neighbour with
a trade the weather touches should get an entry. Moods are seeded by the date and never saved. Being ill keeps someone
home all day (systems/npcs.js blocksOf), so ILL.who never holds anyone who keeps a counter or a job you need; the week
test walks a cold snap with Bram ill and Maren calling.

## Conversations (134h)

`data/conversations.js` QUESTIONS: a question is about you, so anyone can ask it, worded their own way where it matters
(`ask: { any, [id] }`), or only by the people it belongs to (`who`). Every neighbour has one question of their own
(`own_<id>`, from their life: Ines's bees, Corvin's forge, Pip's sleeping fish); a new neighbour needs one too, and no
sentence in them is shared. Every reply goes somewhere: a tone (a kind one
always), their answer back and a `later` line for days after, with the moment it waits for (`when`). A new question
keeps those, and `tests/conversations.test.mjs` checks them. Noticing you (NOTICES) is a sentence before their line,
never a line of its own.

## Their own voices (v295)

Every neighbour has a voice in `src/data/voices.js`, written from their life: 4 more lines a friendship tier on top
of `npcs.js`, a line per season, their own word on snow, their birthday, someone else's birthday and a festival eve,
and goodbyes for when you keep talking. Rules a new neighbour or line must keep (`tests/voices.test.mjs`):

- **Nobody repeats for weeks.** A tier's pool is dealt in a shuffled order (`systems/topics.js ownLine`), two lines a
  day (the first and second talk), reshuffled each time through. The third talk on a day is a goodbye.
- **No two people say the same sentence.** Shared news (a wedding, a win, a museum gift) comes in several wordings,
  one per speaker; everything else is personal. The test fails on any sentence two neighbours share.
- **Depth (v323, roadmap 113).** `more[3]` close lines (8+ hearts, dealt with the 5+ pool), `season` as a list, `rain` (a list, replaces their line in `RAIN_LINES`) and `places` ({ map: [lines] }) are optional. `voiceLines(v)` lists every line for the tests; `tests/depth.test.mjs` holds the list of neighbours written up to it (`DEEP`) and checks each has scenes at 2 to 10, at least 4 close lines, 3 rain lines, 3 lines a season and places that are real maps.
- **Write the person, not the topic.** A season line from Tamsin is about calving, from Wilmot about brass in the cold.

## Personality, a round, and your farm (241)

- **One entry in `data/personality.js`** says who they are and every system reads it: pace, pauses, benches, chats, moods, small movements, how they remark on you. Do not add a table of ids to another file for something that is a matter of character; add a field there.
- **A round of their own.** `ROUNDS` in `data/stops.js` gives each neighbour stops with a reason. Nobody shares one, and "the square" is not a reason. Each also has lines about a place they go (`places` in `data/voices.js`).
- **Your farm is a place of work.** Nobody walks a round there. A visit is a `CALLS` entry: half an hour, on the lane, one caller at a time, never on Sunday, with a line that says why they came. Everyone else goes round.
- **Shared sentences are the exception.** Something said by two people is news with several wordings; everything else belongs to one person.
- **A stop is a small scene (244).** Write where they stand, what they face, what is in their hands and what they would say if you walked up. Look at the map first: the line has to be true of what the player sees there.
- **Something is going on (244).** `data/stories.js`: five parts, small and specific, that nobody else in the valley could be living. It must hold in any season and whatever the player has built, and never contradict a heart scene.
- **You can have a part in it (248).** `data/storyTurns.js`: one entry a neighbour. Something is missing that the story itself makes you think of, that ordinary work can get in every season (the test checks all four), and one of several items will do; every line that changes says it was you (tested too); bring it and the last part, what they say afterwards and what their friend says all change. And one thing you did in the valley (`DEEDS`) that touches their story, true from then on, after the end too. The story stays whole without either. `needs` finishes the sentence "Looking for ...".
- **Measure what is heard, not what is written.** Before adding lines, simulate talking to everyone twice a day and see which pool repeats: that is where new lines go.
- `tests/personality.test.mjs`, `tests/stops.test.mjs` and `tests/stories.test.mjs` check all of it and walks a week on the farm.
