# 134: Neighbours as close to real people as we can get

Nuno (December 2026): "the villagers are still too robotic, they are not near real people yet." He asked for a
roadmap covering what they do, how they handle the weather, a bigger dialogue system, a voice when they talk
(babble, like the genre's island-village games), props that actually look held, and clothes that change with the
season and the rain.

Every item goes through `docs/NPC_LIFE.md` (the test "would a person do this?", the day written first, seeded not
rolled) on top of the feature loop in `CLAUDE.md`.

## Where they stand now

What already works, so nothing below rebuilds it:

- Days with reasons: work, lunch, shopping, visits, friends' walks, favourite places, a week that is never the same twice (74a to 74j).
- Rain moves outdoor blocks to each neighbour's own shelter, and two go out anyway (74b).
- Doings: a prop for what they do where they stop (74c, v191).
- Talk: their own pool of lines by friendship tier, season, rain, places and birthdays, dealt so nothing repeats for weeks (v295, 113), plus topics about the day and about what you did (74h, 74i).

What makes them read as robots, seen in the game (December 2026):

1. **Talking is a form, not a voice.** Use opens a modal box: the name, one line in quotes, the hearts, Give a gift / Goodbye. The text appears all at once with no sound and nothing to say back. Every talk is one beat long.
2. **Props float.** Zoomed in, a basket hangs in the air beside a hip with no hand on it, a net's pole passes *behind* a hat, a ledger sits on a belly. The prop sits at a fixed point (`HAND_ANCHORS`) and is hidden when they face away. Nothing grips it, and nothing is worn: a satchel is a hand prop, not a strap.
3. **One outfit for life.** A look (`data/people.js lookOf`) is one palette and one set of parts. Wren wears the same sleeves in the August heat and in a blizzard. Nobody owns a coat, a hat for the sun, a scarf for the snow, or anything for the rain.
4. **The weather only moves them.** Rain sends them indoors. Nobody carries an umbrella, pulls up a hood, hurries, waits under an awning, splashes a puddle, or makes a snowball.
5. **Still means frozen.** Between steps, a neighbour with no doing stands on a tile facing one way. Nobody looks up as you pass, waves, sits on a bench at break, or stretches in the morning.

## The plan (roadmap 134a to 134k)

Order recommended below; Nuno sets `next`.

### 134a Props held for real (fix)
Every doing prop audited in all four facings: a hand on it (grip pixels from `data/holding.js`, one-handed and two-handed poses), drawn in front of the body or behind it by facing (never through the head, never simply hidden), long props angled. Worn things become worn: a satchel on a strap (the look's `bag` part), a basket on the forearm. Carried props (Juno's satchel, Tavi's map) swing with the walk. Test: every prop's grip point sits inside the hand box for each facing.

### 134b Talking out loud: a portrait, typed text and their voices
Talk keeps today's box (Nuno's decision), and it gains the neighbour's **portrait** beside the name, the text typed out letter by letter (any key shows it all), and a **babble voice**: a soft blip for each syllable, voiced in their own pitch, speed and timbre, rising at a question mark, pausing at commas, brighter when happy and lower when glum. Each of the 30 neighbours gets a voice in `data/babble.js` (pitch, speed, wave, a little vibrato for the old, high and quick for the children). Every sound is our own, generated, never samples from another game (PROJECT_INSTRUCTIONS rule 1). A setting: voices full, soft or off. Gifts and heart scenes keep their own buttons under the box.
Counterpart: the babble mechanic of the island-village games; the portrait and typed-out text from Stardew.
As built (134b): the voices are synthesized live from `data/babble.js` (`audio/babble.js`), not recorded files: a pitch per syllable, rising at questions and moved by mood, cannot be a fixed recording, and thirty voices' worth of syllable files would weigh more than the rest of the sound. The portrait is the neighbour's own sprite, head and shoulders, drawn large in today's clothes, so it changes with 134c's wardrobe for free; hand-drawn portraits with expressions can replace it later. `data/voices.js` stays what it was, their words.

### 134c A wardrobe through the year
Each neighbour gets clothes for each season, written from who they are: short sleeves and a sun hat in summer, a knit cardigan in autumn, a winter coat, scarf and woolly hat in winter. Rest days look different from work days (Corvin without his apron on Sunday), and the festivals have their best clothes. The sprite sheet (`tools/sprites/person.py`) gets the new parts: short sleeves, a heavy coat, a knit hat, a sun hat, mittens. Data in `data/wardrobe.js`: for each neighbour and season, a look that overrides the base one. A neighbour with no entry keeps their base look, so this can land a few neighbours at a time.
Counterpart: Stardew 1.6's seasonal outfits.
As built (134c): most parts already existed (coat, cardigan, scarf, knit and straw hats); the new ones are short sleeves and mittens (`arms:<k>`, worked out from each frame's hands). Every neighbour is dressed for all four seasons, so nothing landed piecemeal. v50's seasonal colours moved into `data/wardrobe.js`.

### 134d Dressed for the weather
In rain: a raincoat or hood, or an **umbrella** held overhead (a prop drawn above the head, with raindrops bouncing off it), chosen by who they are (Odile never bothers, Hester always has one). In snow: scarves and visible breath. In wind: a hand on the hat and hair blowing (the flutter already exists). Builds on 134c's sheet work, and on 134a's grips for the umbrella.

As built (134d): the umbrella is drawn in code over the sprite (`render/weatherwear.js`), held in the sheet's own hand (134a's `PERSON.hands`), its canopy centred between hand and head so the shaft never crosses the face; while a held doing has their hands, it becomes a hood. The one new sheet part is `hat:hood`; a raincoat is the long coat in oilskin with the hood up. Breath shows on every winter day outside, not only in snow. Hair already blows in wind (v123); the hand on the hat is added for hats the wind could take. Cutscenes keep normal clothes.

### 134e Moving like people in weather
Pace changes with the weather and the person: hurrying in rain, careful in snow, strolling on a fine evening, slower for the old, a run for the children. Caught out in a downpour, they shelter under the nearest awning or tree until it eases. In storms they dash between doors. Children splash puddles and throw snowballs at each other. On hot days they sit in the shade. The morning after a storm someone sweeps their step. Rain and snow blocks in `data/schedules.js` gain these as moments; the tests keep everyone off solid tiles and out of doorways.

As built (134e): the weather is set for the whole day, so nobody is caught out by a change: on a wet day a stop on a round is spent under a tree instead. Trees stand in for awnings (there are no awning tiles). A storm needs no separate dash between doors: storm pace is ×1.5. Elders are ×0.85, not slower, so they keep their day in snow, and anyone late for a place walks at least at normal pace. Pip now goes out on rain days (to splash). The sweeping hour is the only new block, and only after a storm that was followed by a dry day. Saved: yesterday's weather, G.S.lastWeather.

### 134f Body language
Idle poses for everyone when they stand still: looking around, shifting weight, a stretch in the morning, a yawn late at night, a glance at a pocket watch (per person, data-driven). They turn their head toward you as you pass close, and wave the first time they see you that day. They sit on benches on their breaks (`data/seats.js`), face whoever they talk to, and step aside when you block their way instead of waiting on the tile.

As built (134f): there is no separate head on the sprite, so turning to you turns the whole body, and not while they are at a doing (it would turn them away from an easel). Facing whoever they talk to already existed (v145's chat pairs, and the talk itself). Benches are the six outdoor seat tiles; a neighbour walks to an open tile beside one and sits as you do (`systems/seats.js` positions); you sitting there first sends them on. Waves are remembered in memory only, so a reload can bring a second wave that day.

### 134g Neighbours talk to each other
Two friends who meet stop and chat, with picture bubbles for the topic (the weather, food, you, the festival), driven by `data/friends.js`. They greet each other in passing on the paths, and partners share an umbrella. Children play tag on the green. Stand close to a chat and you can read a line of it: an overheard bubble you can follow, with gossip about what you did (from `G.S.news`).

As built (134g): chats happen only on maps a farmer is on, as the v145 chatter does, so the rest of the valley keeps its day exactly. "Partners" are friends out on a walk together (the `with` blocks): there are no couples who walk out, and in rain those walks were all cancelled before. Now, in light rain, the walk goes ahead when the one in front carries an umbrella, with the friend beside them under a wider canopy. That happens on three walks a week: Pip under Bryn's, Ysolde under Esme's, Hester under Wilmot's. Tag is Kit chasing Pip, a weekday hour on the green.

### 134h Conversations, not lines
A talk becomes a little exchange: a greeting, their line, and now and then a question with two or three replies. Your answer can shift their hearts a little, as in Stardew, and is remembered: a few days later they bring it up ("You said you hate the rain. Bad luck this week, then."). They notice what you are holding, a new outfit, that you are soaked or worn out, and the hour ("Up before the bakery? Good for you."). The format lives in `data/conversations.js`: beats, choices and follow-ups, checked by tests (no dead ends, every reply goes somewhere, nothing repeats for weeks). A small saved record of answers goes in `newState()`, `merge()` and a migration.
Counterpart: Stardew's question dialogues and their friendship changes.

### 134i A mood for the day
Each neighbour has a mood each day, seeded by the date and drawn from the weather and their own life: Odile low after days without a catch, the children wild on the first snow, Maren run off her feet in a cold week, everyone slow the morning after a festival. Mood colours their greeting, their walking pace, their emotes and the pitch of their voice (134b). Now and then someone is ill in a cold snap, and Maren calls on them (74d's house calls).

### 134j The village in the weather
The village itself reacts: washing goes out on sunny days and comes in when it rains (the clotheslines exist), awnings and shutters come down in storms, chimneys smoke when someone is home on a cold day, puddles stand on the paths after rain, gardens are watered on dry days, and the Lantern fills up on wet afternoons.

### 134k A week watched, again (test)
`tests/week.test.mjs` grows to cover everything above: nobody in a winter coat in summer, everyone outdoors in the rain is dressed for it or has a reason not to be, every prop gripped, conversation memory survives a reload, every voice distinct, and moods seeded so a reload shows the same day.

## Recommended order

1. **134a Props held for real.** Small, a visible fix, and the grips are needed by 134d's umbrella.
2. **134b Talking out loud.** The biggest change to how they feel; the portraits are its art.
3. **134c, 134d The wardrobe, then the weather clothes.** They share the sprite sheet work.
4. **134f Body language**, then **134e Moving in weather**: stillness first, weather moments on top.
5. **134g Neighbours talk to each other**, then **134h Conversations**: each other first, then you.
6. **134i Moods**, **134j The village in weather**, **134k the week test** to close.

## Decisions (Nuno, December 2026)

1. **The talk box (134b): keep the modal.** Today's talk box stays, and gains the neighbour's **portrait**, the text typed out letter by letter, and the babble voice. No speech box at the foot of the screen. The portrait is new art: a face for each of the 30 neighbours, drawn from their look.
2. **Replies and hearts (134h): small heart changes**, as in Stardew: a kind answer a little up, a rude one a little down, never a trap.
3. **The voices' default (134b): soft.** Full and off are in the settings.
4. **First: 134a**, props held for real.
