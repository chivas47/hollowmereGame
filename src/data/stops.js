// 242: the stops on each neighbour's round: where they stop, what they face, what is in their hands, and what they
// say about it if you ask them there (systems/npcs.js startTalk). A round is a handful of these; each day they make
// WALK of them, a different few and in a different order (roundOf, seeded by the day), so the same day never comes
// twice in a row and where you find someone says something about them. No two people share a stop
// (tests/stops.test.mjs). A new neighbour, or a new place to be: a line here.
//   s(x, y, face, does, lines, only): does: a prop from data/doings.js (null: whatever they usually have); only: the seasons it is made in
export const WALK = 3;
const s = (x, y, face, does, say, only) => ({ at: [x, y], face, does, say, only });
const v = (...stops) => ({ map: 'village', stops }), t = (...stops) => ({ map: 'town', stops });

export const ROUNDS = {
  ines: v(
    s(19, 7, 'up', 'bees', ['Tavi grows nothing in this planter but clover. By accident. The bees think it was planned for them.', 'I am counting visitors. Eleven bees since I stopped, and one very lost wasp.'], ['Spring', 'Summer', 'Autumn']),
    s(9, 16, 'left', 'bees', ["Nell's beans are in flower. If my bees come home smelling of beans, this is why.", 'I never pick from these beds. I only introduce people. Bee, bean. Bean, bee.'], ['Spring', 'Summer', 'Autumn']),
    s(4, 22, 'left', null, ["Hester lets me smell the roses on one condition. I have to say which is best. It is this one.", 'There is a bee asleep in this rose. I am standing here so nobody wakes her.']),
    s(17, 19, 'left', null, ["Rook never waters this planter. I do it on my way past, and nobody has ever mentioned it.", 'Look how well this is doing. Do not tell Rook why.']),
    s(29, 21, 'right', null, ['Bees need a shallow place to drink. I put a flat stone at the edge here. It is always busy.', 'I am moving a stone two inches to the left. It matters to somebody.']),
    s(9, 14, 'right', null, ['In winter I walk the round anyway. I like to look at where the flowers will be.', 'Nothing is out. I came to tell the hedges I am still thinking of them.'], ['Winter'])),
  bram: v(
    s(8, 7, 'left', 'hammer', ['One peg has worked loose in this bench. One. In twenty six years. I am a little ashamed.', 'Sit on that for me. Did it creak? Good. That was you, then, not the bench.']),
    s(17, 7, 'left', 'hammer', ['This side of the square gets the weather. I oil this bench twice for every once I do the other.', 'Somebody has carved a heart in the arm. I should be angry. It is quite a neat heart.']),
    s(23, 13, 'up', 'hammer', ["Tamsin's barn. I put that corner post in with her mother holding the other end.", 'Listen. I knock here, and it says the same thing it said thirty years ago.']),
    s(5, 13, 'down', 'hammer', ['Green bench. My favourite. Do not tell the ones in the square.', 'I made this one lower than the rest. My wife was small.']),
    s(13, 12, 'up', null, ['Festival table. Eleven coats of varnish and one pie burn. That was Hob.', 'I am checking the legs. If this goes down in the middle of the Potluck, they will put it on my gravestone.'])),
  odile: v(
    s(13, 22, 'down', null, ['Fewer people on this side. That is the whole reason.', 'I am walking the long way so that I do not have to say good morning eleven times.']),
    s(29, 23, 'right', 'rod', ['Nobody fishes the village pond. There is one carp in here and we have an understanding.', 'He comes up when my shadow falls on the water. He knows I am not serious.']),
    s(33, 21, 'down', 'nets', ['I am trying a new knot where nobody can see me get it wrong.', 'I soak the twine here first. Wet twine tells the truth.']),
    s(26, 23, 'down', null, ['I heard a moorhen in here. I am waiting for her to forget I came.', 'Stand still a moment. There. That is all I do here.']),
    s(17, 25, 'down', null, ['My mother said to walk after eating and before talking. I do the first part.', 'You can smell the sea from this corner when the wind is right. I come to check that it is still there.'])),
  tavi: v(
    s(2, 7, 'up', 'map', ['Corner one! Everything on the village sheet is measured from this blade of grass. This one. Mind it.', 'I start here every Sunday. If the first number is wrong they are all wrong.']),
    s(12, 13, 'up', 'map', ['Forty one paces from the board to here. It was forty last year. Either the village grew or I did.', 'The middle of the village is not the fountain. It is here. Nobody wants to know, but it is.']),
    s(24, 22, 'right', 'map', ['The pond is a very difficult shape. I have called it "roughly a potato" in the notes.', 'I am drawing the bank again. It moves when it rains. Banks are not supposed to have moods.']),
    s(36, 16, 'left', 'map', ['Edge of the sheet! After this I need another piece of paper, and paper is not cheap.', 'I always wonder about the bit just past the edge. So I walk there. That is how the map got so big.']),
    s(17, 16, 'up', 'map', ['Shh, counting. Twenty six. Twenty seven. Now I have to go back to the fountain.', 'I found a shortcut across the grass here. It saves nine paces. I have marked it in red.'])),
  taviEast: v(
    s(36, 5, 'right', 'map', ['Your fence line, from the village side. It leans. In a friendly way.', 'I can see your chimney from here. It is how I know the bearing is right.']),
    s(36, 13, 'right', 'map', ['I measure your farm from out here, so I am not standing in your rows. Bram told me off.', 'There is a dip here where the mist sits. It is on the map now, as a very small cloud.']),
    s(37, 22, 'down', 'map', ['This corner has no name. I am allowed one free name a year. I am saving it.', 'South-east corner. Nothing here. I like to write "nothing here". It is restful.']),
    s(34, 9, 'up', 'map', ['The hedge ends thirty paces before the old map says. Somebody drew this from bed.', "Kit's woodpile is on the map under \"hills\". Kit asked me to."])),
  taviDusk: v(
    s(23, 3, 'up', 'map', ['Three landmarks before the light goes. The first is the old mine mouth, and I have it.', 'The long shadows show every bump in the ground. This is the best hour for hills.']),
    s(30, 17, 'left', 'map', ['When the first lamp is lit I stop. That is the rule. I break it a lot.', 'I am lining up the fountain with the hall roof in town. Do not stand there. A bit left. Thank you.']),
    s(14, 25, 'down', 'map', ['Last sighting of the day is always the south road. Then home, ink, supper. In that order.', 'You can walk to the sea from here in the time it takes to eat an apple. I have tested several apples.'])),
  wren: v(
    s(10, 14, 'left', 'basket', ['Lamp oil for Nell, twine for Hester. It is on my way. Everything is on my way if I walk fast.', 'I deliver the heavy things myself. People order less if they have to carry it, and I have a shop to run.']),
    s(18, 12, 'left', 'basket', ['Half a pound of nails for Bram. He will count them. There is one extra. He will bring it back.', 'I do my sums out here. The numbers are the same but the air is better.']),
    s(12, 4, 'down', 'basket', ['Nothing pinned up that wants a shop. Good. I can go and sit down.', 'I put my notices up at the end of the day so I can see who reads them on the way to work.']),
    s(25, 9, 'up', 'basket', ['Esme owes me for two brushes. I am just going to stand here until I feel brave.', 'Turpentine for Esme. I carry it at arm\'s length. So would you.']),
    s(7, 5, 'up', 'basket', ["Bram's tea. The same tea for thirty years. I once brought a different one. Once.", 'I leave it on the step and knock and go. He pretends he did not hear. It is how he says thank you.'])),
  wrenOff: v(
    s(20, 5, 'up', 'ledger', ['Taking orders. If I do not write it down at the door, they swear they asked for something else.', 'Tavi wants paper again. I could paper the whole valley for what Tavi spends.']),
    s(8, 13, 'down', 'ledger', ['Day off. I am only walking about with a pencil and a list. That is resting.', 'Pip has ordered one sweet, on account. I have opened him an account.']),
    s(8, 20, 'up', 'ledger', ['Nell never orders seed. She orders jars to put it in. I respect it.', 'Vinegar, jars, more vinegar. Pickling week at Nell\'s. I will stand upwind.']),
    s(26, 20, 'up', 'ledger', ['I like the lower lane on a Wednesday. Nobody asks me the price of anything.', 'I counted what we spend on string in this village. It is a frightening amount of string.'])),
  corvin: t(
    s(36, 9, 'down', null, ['Cooling off. Give it a minute before you stand close.', 'Six hours at the fire. Air first. Then words. Maybe.']),
    s(30, 10, 'up', null, ["Trough's for the horses. I put my whole head in it. Horses do not mind.", 'Coldest water in town. Go on. Nobody is looking.']),
    s(24, 9, 'down', null, ['Quiet along here. I can hear if the hall hinges want oil. They do.', 'I look at the gate irons on the way past. Mine. Still true.']),
    s(30, 5, 'down', 'wrench', ['Old grindstone. My father\'s. Retired. I give it a turn so it does not feel forgotten.', 'This stone has sharpened every scythe in the valley. It is down to half its size. So was he, at the end.']),
    s(27, 9, 'down', null, ['Aldous stops me here to ask how old a nail is. I tell him it is mine. From March.', 'Hands ache. They stop when I swing them. So I walk.'])),
  hob: v(
    s(11, 6, 'up', null, ['Reading the notices. Somebody wants eggs, somebody wants help, nobody wants my advice. Yet.', 'I read every notice twice. Once for the news and once for the spelling. Hester started me on it.']),
    s(9, 10, 'right', null, ['Stand by a fountain long enough and everybody in the village comes by and tells you something.', 'I threw a coin in. I wished for a clean oven. We will see.']),
    s(14, 7, 'down', 'basket', ['Shopping for tonight. If I see it here before noon, you see it in a bowl by six.', 'Onions. It always begins with onions.']),
    s(17, 5, 'up', 'basket', ['I bring Odile\'s share round when there is stew left. She would never ask. I would never say.', 'There is a pot in here with a lid tied on. Do not ask what is in it. It is soup.']),
    s(9, 12, 'down', null, ['I am off my feet by being on them somewhere else. That is what a morning off is.', 'I am listening to who is awake. You can tell by the chimneys. Bram is burning toast.'])),
  maren: t(
    s(24, 12, 'up', null, ['Ten minutes, brisk, before I open. I prescribe it. It would look bad if I did not do it.', 'I count breaths up this stretch. Yours are fine. I counted those too. Sorry.']),
    s(16, 9, 'down', 'bag', ['The clinic step. I check it for ice, wet leaves and Pip.', 'If there is nobody waiting at the door when I come round, it will be a good day. Look. Nobody.']),
    s(8, 12, 'up', null, ["Hob's yard. I am not checking on his kitchen. I am walking past his kitchen, slowly.", 'I can tell who drank what last night by who is not out this morning.']),
    s(22, 9, 'up', null, ['The beds along the back lane are half of my herb drawer. Nobody has noticed. I pick neatly.', 'Lavender, for sleep. I hand it out by the bunch and people think I am being kind. It is medicine.'])),
  marenCalls: v(
    s(6, 5, 'up', 'bag', ["Bram's knees. He will say they are fine. I will look at how he gets up from the chair.", 'I bring Bram liniment. He says he throws it away. The bottle keeps coming back empty.']),
    s(5, 21, 'up', 'bag', ["Nell's chest. Forty years of dust. We listen to it together, and then she gives me beans.", 'Nell is my best patient. She does what I say and tells me when I am wrong.']),
    s(8, 25, 'up', 'bag', ["Hester writes down her own symptoms, in order, with dates. I could weep with gratitude.", "Wilmot's hands today. We do not mention them. I admire a clock and watch how he holds the key."]),
    s(18, 21, 'left', 'bag', ['Rook has a splinter the size of a fence post and says it is nothing. They all say it is nothing.', 'I have learned to knock and walk in. If you wait to be asked, boat people simply bleed.']),
    s(27, 9, 'left', 'bag', ['Esme does not eat when a painting is going well. I have brought a pie. It is a prescription.', 'I knock here to ask one thing: when did you last sleep? The answer is never a number.'])),
  hale: { map: 'wilds', stops: [
    s(12, 2, 'up', 'lantern', ['Old mine mouth. I check whether anything came out in the night. One day the answer will be yes.', 'I leave a thread across the entrance. It is whole this morning. Good.']),
    s(17, 5, 'left', null, ['Tracks. Fox. Fox. You. Fox.', 'Ground is soft here. It remembers who came by. You walk heavier when you are carrying ore.']),
    s(19, 3, 'up', null, ['Rockfall up there. Small. I keep a count of the small ones.', 'I listen here a while. If the birds stop, I go and fetch my sword.']),
    s(10, 4, 'down', null, ['Nell comes up here some days and does not go in. I leave her to it. So should you.', 'First light is best. Everything that moved in the dark has left a note.'])] },
  pell: v(
    s(13, 5, 'left', 'book', ['I check the notices for spelling and take the worst ones to class. With the names off. Mostly.', 'Somebody has written "chickins". I know exactly who. I taught them "chickens".']),
    s(26, 10, 'right', null, ['The class is doing sums with cows. If four cows have four stomachs each, Pip feels unwell.', 'I come to count the calves for tomorrow\'s arithmetic. It has to be true or they catch me.']),
    s(9, 13, 'left', 'book', ['Marking on my feet. If I sit down I give everybody full marks.', 'I like to see them play after lessons. You learn who shares and who counts.']),
    s(15, 12, 'left', 'book', ['Pip wrote that the moon is "far, but not that far". I have been thinking about it all afternoon.', 'I am looking for a leaf with exactly five points. Tomorrow is leaves.']),
    s(6, 11, 'down', 'book', ['I read one page here before I walk on. One. It is never one.', 'This is a good spot for the last chapter. Nobody can see my face.'])),
  pellOff: t(
    s(13, 4, 'up', 'book', ['Saturday, and I have walked back to the school. My feet do it without asking me.', 'I left my good pen on the desk. That is my excuse, and I am keeping it.']),
    s(25, 12, 'down', 'book', ['The book box! Take one, leave one. I have left eleven and taken fourteen. Do not tell the children.', 'Somebody has left a romance in the box. With notes in the margin. In green ink. Oh dear.']),
    s(33, 13, 'left', 'book', ['The long way home is the same way, slower, with a book.', 'I walked into a planter on page sixty. It was a very good page.']),
    s(24, 4, 'up', 'book', ['Nobody is on the swing. I am a grown woman and a teacher. Keep a lookout for me.', 'I bring the class here to learn about pendulums. I have them completely fooled.'])),
  esme: v(
    s(2, 9, 'right', 'sketch', ['The light comes through the trees here for nine minutes. You are standing in minute four.', 'The grass is orange at this hour. Look at it. Nobody believes me when I paint it.']),
    s(19, 14, 'left', 'sketch', ['The fountain from the back. Everyone draws the front. The back has more to say.', 'I am drawing people walking home. You can tell how the day went by the shoulders.']),
    s(32, 21, 'down', 'sketch', ['The pond has the whole sky in it. It is much cheaper than looking up.', 'I am waiting for the water to go still. It does, for about a breath. That is the drawing.']),
    s(9, 17, 'left', 'sketch', ["Nell's beans in rows, like a line of washing. I have drawn it six times and it is still not finished with me.", 'There is a purple on the underside of that leaf. I will be here some time.']),
    s(27, 8, 'right', 'sketch', ["I am drawing Kit's roof. There is something on it. I do not know what it is. Nor does Kit.", "Tamsin's cows hold a pose better than any sitter I ever had in the city."])),
  kit: v(
    s(13, 8, 'left', 'wrench', ['Start line! One lap is square, east road, lower lane, square. The record is mine. Obviously.', 'I put a mark on the fountain. Do not tell Bram. It is a small mark. It is chalk. It was meant to be chalk.']),
    s(33, 9, 'up', 'wrench', ['Pit stop. I have forty seconds. Hold this. No. The other end!', 'The wood is for the new axle. If the woodpile gets lower, I have been thinking.']),
    s(33, 20, 'left', 'wrench', ['The last corner. It goes from stone to grass and the cart goes from cart to boat.', 'I fell off here on Tuesday. And before. This bump has my name on it. I scratched it on.']),
    s(12, 20, 'up', 'wrench', ['The straight! This is where you find out what falls off.', 'I need somebody to stand at the far end with a stopwatch and be impressed.']),
    s(22, 13, 'up', 'wrench', ['This one is Mark Two. Mark One is in the pond. We do not talk about Mark One.', 'The left wheel squeaks at top speed. It means I have reached top speed.'])),
  garrow: v(
    s(35, 21, 'down', null, ['Call that water? I have had deeper cups of tea.', 'One carp. One. I looked for an hour. He looked back.']),
    s(21, 13, 'down', null, ['Thursdays I come ashore and see what you people do all day. It appears to be this.', 'Ground does not move. I cannot get used to it.']),
    s(6, 9, 'right', null, ['Bench faces the wrong way. No water in it at all.', 'I sat here with my uncle when I was nine. He said this square would never catch on.']),
    s(10, 11, 'up', null, ['Fountain. Water going nowhere, over and over. I know men like that.', 'I dropped a minnow in there once to see. Somebody rescued it. Pip, I should think.']),
    s(20, 19, 'down', null, ["Rook's door. I have come to say his keel is shallow. He is out. I will say it to the door.", 'I am leaving an oar for Rook to mend. He will tell me it is past mending. Then he will mend it.'])),
  ysolde: v(
    s(17, 10, 'up', 'basket', ['Two sold and one swapped for a cabbage. It was a very good cabbage.', 'Pick one up. Go on. If your hand likes it, it is yours. That is how baskets work.']),
    s(16, 13, 'up', 'basket', ['I finish the handles while I wait for customers. If nobody comes, I have finished the handles.', 'People buy more when I am weaving than when I am selling. So I do not look up.']),
    s(7, 11, 'down', 'basket', ['I mend anything I made, for nothing, for ever. This one is older than Pip.', 'Somebody has been carrying bricks in this. I will put it right. I will also say something.']),
    s(15, 9, 'left', 'basket', ['The fountain keeps my reeds from drying out. I ask it first.', 'Three strands under, one over. I am teaching Pip. He has invented five under.']),
    s(5, 8, 'up', 'basket', ['Bram wants one the size of a boot. I asked why. He said "boot".', 'I came out here to sell. I have been watching the clouds. Do not tell my purse.'])),
  tamsin: v(
    s(22, 9, 'down', 'basket', ['Milk round. I know, I know. I keep a shop. They like it at the door.', 'My own gate, from the outside. It needs paint. I will not be thinking about that today.']),
    s(32, 13, 'up', 'basket', ['I am only looking at them. It is my day off. That one is standing oddly.', 'I come round this side so they do not see me and expect supper.']),
    s(10, 12, 'left', 'basket', ['Butter for Hob, cream for Hester, and a bottle that has leaked down my leg.', 'I have been stopped five times about hay. I may start wearing a hat.']),
    s(22, 5, 'left', 'basket', ['Two pints for Tavi. Tavi forgets to eat, but nobody forgets milk if it is on the step.', 'I leave it in the shade by the pots. The hedgehog knows. We have come to terms.'])),
  aurel: v(
    s(10, 8, 'right', 'hammer', ['Hairline crack in the rim. Been there since my first week. I look in on it.', 'Good stone, this fountain. Whoever cut it was left handed.']),
    s(12, 12, 'down', null, ['Paving has sunk a finger here. Frost. Or Pip.', 'I walk on every slab. The loose ones talk.']),
    s(16, 10, 'left', 'hammer', ['Kerb is out of true. Nobody else will ever see it. I will.', 'Tapping. Listening. That is most of the job.']),
    s(9, 9, 'right', null, ['Moss. I leave it. It is holding more than the mortar is.', 'Water finds the weak place. Every time. I like to get there first.']),
    s(16, 21, 'up', 'hammer', ['Step wants relaying. Rook says it is fine. Rook lives on boats.', 'I picked up a stone here last year and put it in the hall. It looks happier.'])),
  aldous: t(
    s(17, 12, 'up', 'book', ['There is a tiny door in the museum wall. I did not put it there. I have written to it.', 'I am measuring my own museum. It has settled by a finger since spring. Like the rest of us.']),
    s(26, 12, 'up', 'book', ['A bone! In the lawn! Yes, I know. A dog. But what a dog!', 'I left this one where it lies so that visitors may have the pleasure of finding it.']),
    s(31, 14, 'left', 'book', ['This kerbstone was a doorstep once. See the dip? Four hundred years of boots.', 'I say good morning to this stone. It has seniority.']),
    s(32, 12, 'up', 'book', ['The oldest wall in the town. Aurel wants to mend it. I have begged him to mend it badly.', 'Run your thumb along here. Those are tool marks. That is somebody\'s Tuesday.'])),
  hester: v(
    s(12, 6, 'up', 'book', ['I copy the notices into the almanac. In fifty years somebody will want to know who needed eggs.', 'I have corrected the board in pencil. If they object, they may see me after class.']),
    s(16, 11, 'left', 'book', ['Fountain level: normal. Pigeons: nine. One is new. I have written "new pigeon".', 'I take the reading at the same slab each day. Standards are only habits with a good posture.']),
    s(2, 13, 'up', 'book', ['A wheelbarrow has stood here for four entries running. I shall give it a fifth and then a stern look.', 'First leaf to turn on the green is always this one. I have eleven years of it.']),
    s(10, 23, 'right', 'book', ['I count who goes down the south road and who comes back. It has always balanced. So far.', 'Wind from the south, light. Smells of tar. Rook has a brush out.'])),
  wilmot: t(
    s(11, 4, 'up', null, ['Two seconds slow. I will not say anything to it now. I will speak to it on Sunday.', 'Stand here with me when it strikes. You feel it in your ribs. There is nothing like it.']),
    s(20, 9, 'down', null, ['The museum has a clock that has not gone since the flood. Aldous will not let me touch it. "Historic."', 'I set my watch by the hall and the hall by my watch. Somewhere in there is the time.']),
    s(33, 8, 'up', 'wrench', ["Corvin's clock runs fast. He says it is the heat. It is because he hits it.", 'I bring him a drop of oil every morning. For the clock. He pretends that is all I come for.']),
    s(5, 7, 'up', null, ["Wren's shop clock is set four minutes ahead so she closes on time. I know. I set it.", 'I like a shop bell. It is a clock that only tells you one thing.']),
    s(5, 22, 'up', null, ['A sundial. No springs, no wheels, and never once been late. It keeps me humble.', 'It is no use on a cloudy day. Neither am I.'])),
  thorne: t(
    s(7, 9, 'up', 'basket', ['Flour. Salt. Then back up. That is the list.', 'Wren leaves mine by the wall, ready tied. Saves us both the talking.']),
    s(25, 11, 'up', null, ['Nobody comes along here. That is why I do.', 'Good trees, these. Planted in a row, poor things. I say hello.']),
    s(31, 13, 'left', null, ['Bell went. I counted people instead of strokes. Old habit.', 'I stand with my back to something. You will have noticed. You notice things.']),
    s(1, 9, 'right', null, ['I like to know where the road out is. Then I can stay a while.', 'Half an hour. Then the hill. I have done forty minutes before now.'])),
  sabine: { map: 'railway', stops: [
    s(2, 7, 'up', null, ['I sweep the platform from the west end. The west end is where the wind puts everything.', 'If you put your ear down here you can hear a train an hour off. Or your own heart. They are alike.']),
    s(12, 7, 'up', 'ledger', ['Every morning I write "line clear". My father wrote it, and his aunt. It is a long book.', 'I polish the edge of the step first. It is what they see when they lean out.']),
    s(21, 7, 'up', null, ['This is where I stand to wave. You can see the driver\'s face from here. He has started waving first.', 'The far end. I look down the line, and then I go and put the kettle on. Every day.']),
    s(6, 6, 'up', null, ['That suitcase has been here since before Emmet. I dust it. Somebody will come.', 'I turn the case to face the line. It seems only polite.'])] },
  lamp: { map: 'sewer', stops: [
    s(4, 5, 'left', 'lantern', ['Nineteen lamps on this side. I count them so they know that they are counted.', 'The water is higher tonight. It rained up there, then. Tell me what it was like.']),
    s(12, 9, 'down', 'lantern', ['Here you can hear the fountain, through the stone. It is my favourite room.', 'A cork came down this evening. Somebody up there has something to be glad about.']),
    s(18, 11, 'right', 'lantern', ['One lamp here will not stay lit. I light it anyway. We are both stubborn.', 'Things wash up at this bend. A button. A letter once. I dried it. I did not read it.'])] },
  // rounds that are also where they work or play
  lio: t(
    s(28, 18, 'up', 'fiddle', ['The bandstand gives me back everything I play, a bit better. I should be paying it.', 'I am trying the slow part on the ducks. They have notes.']),
    s(30, 8, 'down', 'fiddle', ['There is a rhythm in the forge if you stand here. Clang, clang, rest. I stole it for the second verse.', 'Corvin does not know he plays on my best song.']),
    s(12, 8, 'up', 'fiddle', ['Hall steps. The bell is a B flat. Everything I write in town ends up being about that.', 'Three people walked past in time just now. They did not know. I nearly cried.']),
    s(5, 14, 'up', 'fiddle', ['Outside the Lantern, before it fills. I like to hear a room before I have to play it.', 'If I start here, Hob opens the window. If I play badly, he shuts it. It is a very fair system.']),
    s(27, 12, 'down', 'fiddle', ['Somebody left a hymn book in the box. I have turned page nine into a jig.', 'I am not lost. I am following a tune and it went this way.'])),
  pip: v(
    s(6, 13, 'right', null, ['I am a statue. Statues cannot talk. I am only telling you because you did not know.', 'The bench is a ship. You are in the sea. Swim!']),
    s(4, 11, 'left', null, ['There is a hole with bars and something LIVES in it. I gave it a biscuit. The biscuit went.', 'I shouted hello down there and it said hello back. It sounded just like me!']),
    s(8, 14, 'left', null, ['Under this bench there are fourteen woodlice. One of them is the king.', 'I am hiding from Mum. She can see me. We are both pretending.']),
    s(10, 9, 'right', null, ['I am going to walk all round the edge of the fountain. I am NOT going to fall in. Again.', 'There are six coins in there. I am not allowed. I am just saying there are six.']),
    s(3, 13, 'left', null, ['This wheelbarrow is a dragon. He is asleep. He is called Gerald.', 'Kit says if I sit in this at the top of a hill, science will happen.'])),
  nell: v(
    s(9, 18, 'left', 'trowel', ['Thinning carrots. You have to be hard on them. I say sorry to each one.', 'Forty years I dug for what glitters. Look at that. A worm! Far better.']),
    s(8, 17, 'up', 'trowel', ['Beans this side, onions that side, and slugs wherever they please.', 'Come and smell this soil. No, properly. That is five years of kitchen scraps and spite.']),
    s(3, 17, 'up', 'trowel', ['This corner gets the last of the sun. I give it to whoever is struggling.', "Tam's rhubarb. It should have died years ago. So should I, says Maren. We carry on."]),
    s(6, 17, 'up', 'trowel', ['Kneeling is easy. Getting up is a project. Give me your arm.', 'I put a marigold in every row. They keep the flies off, and they look like lamps. I like lamps.'])),
  rook: { map: 'beach', stops: [
    s(6, 9, 'left', 'brush', ['Second coat. Third tomorrow. She is not a fence, she is a boat. It takes what it takes.', 'Run your hand down that. Feel a join? No. You do not. Thank you.']),
    s(6, 10, 'down', null, ['I stand at the top of the pier and look at where she will go. Then I go back and do the next plank.', 'Tide is telling lies today. Look at that. Flat as you like, and all that pull underneath.']),
    s(8, 7, 'left', 'saw', ['Three goes to choose this board, and one cut to ruin it. So I am having a think first.', 'Smell that? Cedar. If I could, I would build the whole village from it.']),
    s(4, 8, 'down', 'hammer', ['Caulking. You push the wool in where the sea wants to come. It is most of what I know about life.', 'The nail heads are all lined up. No one will see it once she is painted. The fish might.'])] },
  ferran: v(
    s(34, 8, 'right', null, ['Warming up. Kit is late. I am counting that as a win.', 'From here to the fountain and back. I have a system. The system is run fast.']),
    s(24, 9, 'left', null, ['Halfway. This is where I look round. That is how you lose, Ysolde says. She has never raced.', 'I stop here to let the others catch up. There are no others. I am still stopping.']),
    s(17, 11, 'left', 'meal', ['Hob gives me the end of the loaf if I am passing. So I pass.', 'I am not out of breath. I am breathing on purpose.']),
    s(34, 14, 'left', null, ['The corner! You have to lean into it. I leaned into Tamsin once. She did not move at all.', 'I am going to win tonight. I said that yesterday too, and I was very nearly right.'])),
  emmet: { map: 'railway', stops: [
    s(3, 5, 'down', 'wrench', ['Loose bolt. You can hear it in the note. Good rail sings, bad rail coughs.', 'I start at the west end, because the tunnel is at the east end, and I have to save something for later.']),
    s(20, 5, 'down', 'wrench', ['Another sleeper gone soft. I will put it on the list. The list is longer than the line.', 'I was not looking down the tunnel. I was looking near it.']),
    s(20, 8, 'up', 'wrench', ['This is as far as Mum can see from the halt. I wave from here. Then I go four more paces.', 'I put a coin on the rail once. It came back flat and warm. I still have it.']),
    s(13, 7, 'up', 'wrench', ['Points are stiff. I oil them for a train that has not switched line in thirty years. You never know.', 'Kit wants the length of this rail to the inch. I did not ask. I did the measuring, but I did not ask.'])] },
};

const hash = (str) => [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const mix = (h) => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return (h ^ (h >>> 16)) >>> 0; };

// The tiles of round `key` on a day: WALK of its stops, those made in this season, in the order they are written
// (data/schedules.js vary() then starts the walk at any of them, either way round). The day after leaves out the
// one that was first in line, so two days running are never the same few.
export function roundOf(key, day, season) {
  const all = ROUNDS[key].stops.filter((p) => !p.only || p.only.includes(season));
  if (all.length <= WALK) return all.map((p) => p.at);
  const start = (mix(hash(key)) + day) % all.length, gap = 1 + (mix(hash(key) ^ Math.imul(Math.floor(day / all.length), 2654435761)) % (all.length - 1));
  const skip = new Set();   // the stops left out today
  for (let i = start; skip.size < all.length - WALK; i = (i + (skip.has(i % all.length) ? 1 : gap)) % all.length) skip.add(i);
  return all.filter((_, i) => !skip.has(i)).map((p) => p.at);
}

// Whose rounds: the neighbour's id, or it with an ending (taviEast).
const ownerOf = (key) => key.replace(/[A-Z].*$/, '');
const AT = {};
for (const [key, r] of Object.entries(ROUNDS)) for (const p of r.stops) AT[`${ownerOf(key)} ${r.map} ${p.at}`] = p;
// The stop neighbour id makes on this tile, or null.
export const stopAt = (id, map, tile) => AT[`${id} ${map} ${tile}`] || null;
export const stopsOf = (id) => Object.entries(ROUNDS).filter(([k]) => ownerOf(k) === id).flatMap(([, r]) => r.stops.map((p) => ({ ...p, map: r.map })));
