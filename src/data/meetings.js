// 247: neighbours who meet on purpose. Each pair has a day, an hour and a place of their own, and something they always
// end up talking about. systems/meetings.js sends them there; systems/neighbourTalk.js has them talk, line by line, once
// a farmer is near enough to overhear. Looks only: nothing saved, nothing earned.
//   days: 0 = Monday; from, to: hours; map
//   at: { id: tile }: who walks over, and where they stand. Whoever is not in it is there anyway (at work, at their own
//     table: data/schedules.js), so moving them there means moving this too (tests/meetings.test.mjs checks it). Two
//     meetings at the same time are never within earshot of each other
//   talks: conversations, one a meeting, in turn: [who, line] each. A line is short (LINE_MAX): it sits over a head
//   aside: what each says if you talk to them while they are at it
import { venueMap } from './venues.js';

export const LINE_MAX = 60;
export const MEETING = {
  near: 4,             // tiles: this close, they begin, and you can read it
  reach: 2,            // tiles apart at most, to be together
  line: [1.5, 0.05],   // seconds a line stays up: this, and this for each letter
  idle: [4, 7],        // seconds between their picture bubbles while nobody is near enough to hear
  lead: [30, 60],      // minutes before the hour they set off: the later from work, or from something just begun
};

const TAVERN = venueMap('tavern');
const m = (a, b, days, from, to, map, at, talks, aside) => ({ id: `${a}-${b}`, a, b, days, from, to, map, at, talks, aside });

export const MEETINGS = [
  m('rook', 'garrow', [0, 3], 19.5, 20.75, TAVERN, {}, [
    [['garrow', 'Flat bottom. Goes anywhere. That is a boat.'], ['rook', 'That is a tray.'], ['garrow', 'I have carried forty people on that tray.'], ['rook', 'Did they thank you?'], ['garrow', 'They were wet. They did not say much.']],
    [['rook', 'A keel is what keeps you honest.'], ['garrow', 'A keel is what keeps you stuck on my sandbank.'], ['rook', 'Once.'], ['garrow', 'Twice. I have it written on the wall.'], ['rook', 'That second one was the tide.'], ['garrow', 'It is a MERE, Rook.']],
    [['garrow', 'You varnished her again.'], ['rook', 'She likes it.'], ['garrow', 'She has not been in the water yet!'], ['rook', 'She is getting ready.'], ['garrow', 'My gran took less time to get ready. She was ninety.']],
    [['rook', 'If I built you one, would you row it?'], ['garrow', 'Would it have a keel?'], ['rook', 'A small one.'], ['garrow', 'How small?'], ['rook', 'You would never know.'], ['garrow', 'I would know.']],
  ], { rook: 'Tell him that a boat needs a keel. Go on. He has stopped hearing it from me.', garrow: 'We are in the middle of something. We have been in the middle of it for nineteen years.' }),

  m('wren', 'rook', [1], 19.25, 20.25, TAVERN, {}, [
    [['wren', 'You owe me for two tins of blue.'], ['rook', 'One tin.'], ['wren', 'One tin, and the one under your coat.'], ['rook', 'Ah.'], ['wren', 'It is dripping, Rook.']],
    [['rook', 'That paint was cheap.'], ['wren', 'Was it? How odd.'], ['rook', 'Cheaper than last year.'], ['wren', 'Must be the sea air. Drink your drink.']],
    [['wren', 'Did you eat today?'], ['rook', 'I had an apple.'], ['wren', 'When?'], ['rook', 'What day is it?'], ['wren', 'Hob! Two stews.']],
  ], { wren: 'I am not fussing. I am doing the accounts. The accounts happen to be about whether Rook has had his supper.', rook: 'Wren thinks I have not noticed the price of the paint. Do not say anything.' }),

  m('pell', 'juno', [0], 18.25, 19.5, TAVERN, {}, [
    [['juno', 'Guess who had a letter with a ribbon on it!'], ['pell', 'You cannot tell me that.'], ['juno', 'I KNOW. That is why I said guess.'], ['pell', 'Somebody tall?'], ['juno', 'I am saying nothing. Taller.']],
    [['pell', 'You spelled "Wednesday" on the notice.'], ['juno', 'I did! Was it right?'], ['pell', 'It had all the letters.'], ['juno', 'In the right order?'], ['pell', 'It had all the letters, Juno.']],
    [['juno', 'My feet have walked to the sea and back.'], ['pell', 'Mine have stood by a blackboard.'], ['juno', 'Whose hurt more?'], ['pell', 'Yours. But I had the recorders today.'], ['juno', 'Oh, Pell. No. You win.']],
  ], { pell: 'Juno and I exchange no secrets whatsoever. We simply raise our eyebrows at each other in a certain order.', juno: 'I tell Pell everything that I cannot tell anyone! By not telling! It is very tiring!' }),

  m('juno', 'sabine', [4], 18.5, 20, TAVERN, {}, [
    [['sabine', 'There was a parcel on the goods train.'], ['juno', 'I know! I carried it!'], ['sabine', 'It rattled.'], ['juno', 'It RATTLED.'], ['sabine', 'Clock parts?'], ['juno', 'Or teeth!']],
    [['juno', 'Do you ever just want to get on it?'], ['sabine', 'The train? And who would wave it off?'], ['juno', 'I would!'], ['sabine', 'You would be late, dear.'], ['juno', 'I would run beside it!']],
    [['sabine', 'You came through at a gallop this morning.'], ['juno', 'There was a goose.'], ['sabine', 'The same goose?'], ['juno', 'It KNOWS me now, Sabine.']],
  ], { juno: 'Shh! Sabine is about to tell me what was in the long box. Or I am going to tell her. One of us knows!', sabine: 'We are not gossiping. We are sorting the news into the right order.' }),

  m('odile', 'esme', [4], 19.25, 20.75, 'beach', {}, [
    [['esme', 'What is that one called?'], ['odile', 'The Old Man.'], ['esme', 'And that one?'], ['odile', 'That is a rock.'], ['esme', 'I see.']],
    [['esme', 'It has gone the colour of the inside of a shell.'], ['odile', 'Mm.'], ['esme', 'You are not looking.'], ['odile', 'I saw it yesterday.'], ['esme', 'It was not the same yesterday!'], ['odile', '...No. You are right. It was not.']],
    [['odile', 'You have painted me again.'], ['esme', 'Only the back of your head.'], ['odile', 'It is a big head.'], ['esme', 'It is a big sea. I had to balance it.']],
  ], { odile: 'We are watching the light. Esme is. I am watching Esme miss a very good fish.', esme: 'Odile has said nine words. It is a lively evening.' }),

  m('ines', 'nell', [2], 16, 17.5, 'village', { ines: [9, 11], nell: [8, 11] }, [
    [['ines', 'I have left a jar on your step.'], ['nell', 'I have left seedlings on yours.'], ['ines', 'Oh. When?'], ['nell', 'While you were on mine.'], ['ines', 'We must have walked right past each other.']],
    [['nell', 'Your bees were in my beans.'], ['ines', 'Were they rude?'], ['nell', 'No. Very thorough.'], ['ines', 'I will tell them that you said so.']],
    [['ines', 'I nearly spoke up at the meeting.'], ['nell', 'What stopped you?'], ['ines', 'It finished.'], ['nell', 'Next time, tread on my foot. I will shout for you.']],
  ], { ines: 'I come and sit by Nell on Wednesdays. We are having a good talk. You just cannot hear most of it.', nell: 'Ines has come to say something. Give it a minute. It is worth the wait.' }),

  m('tavi', 'kit', [1], 16, 17.5, 'village', { tavi: [14, 16], kit: [15, 16] }, [
    [['kit', 'What if there was a slide? From here to the beach?'], ['tavi', 'It is uphill in the middle.'], ['kit', 'Then a slide with an ENGINE.'], ['tavi', 'I will put it in pencil.']],
    [['tavi', 'Hold this string. Do not move.'], ['kit', 'How long for?'], ['tavi', 'Until I shout.'], ['kit', 'What if I sneeze?'], ['tavi', 'Then the village gets wider.']],
    [['kit', 'I made you a wheel that counts the steps!'], ['tavi', 'Kit! That is brilliant! What does it say?'], ['kit', 'Nine million.'], ['tavi', 'From where?'], ['kit', 'My gate.']],
  ], { tavi: 'Stand still! You are in the middle of a measurement! ...Fine. Now you are ON the map.', kit: 'Tavi draws where things are, and I say what should be there instead. It is a good system!' }),

  m('esme', 'ysolde', [5], 16.5, 18, 'village', { esme: [16, 12], ysolde: [17, 12] }, [
    [['esme', 'That is not green. That is a yellow in a hat.'], ['ysolde', 'It is reed green.'], ['esme', 'It is a sad mustard.'], ['ysolde', 'It is in my basket, and it is green.']],
    [['ysolde', 'I tried your blue on the rim.'], ['esme', 'And?'], ['ysolde', 'It came out green.'], ['esme', 'Everything comes out green for you!'], ['ysolde', 'I know. It is very restful.']],
    [['esme', 'What do you call that one? By the wall?'], ['ysolde', 'Moss.'], ['esme', 'That is not a colour, that is a plant.'], ['ysolde', 'It got there first.']],
  ], { esme: 'I have offered eleven greens. Ysolde has said "that is nice" to every one of them. It is maddening.', ysolde: 'Esme is explaining green to me. I cut it every morning, but I do like to hear about it.' }),

  m('kit', 'ferran', [2], 16, 17.5, 'village', { kit: [33, 17], ferran: [34, 17] }, [
    [['ferran', 'First one to the fountain.'], ['kit', 'Loser carries the eels.'], ['ferran', 'I always carry the eels.'], ['kit', 'Then you have got NOTHING to lose.']],
    [['kit', 'I have built you a better trap.'], ['ferran', 'Does it catch eels?'], ['kit', 'It caught me.'], ['ferran', 'How long for?'], ['kit', 'Lunch.']],
    [['ferran', 'You cheated last time.'], ['kit', 'I had WHEELS. It is not cheating, it is wheels.'], ['ferran', 'Then I am bringing the boat.'], ['kit', 'On LAND? ...Can I help?']],
  ], { kit: 'On three! No, wait. On my three, not on Ferran\'s three. Ferran\'s three comes after two and a bit.', ferran: 'I won yesterday. Kit will tell you that I did not. Kit was behind me, so how would Kit know?' }),

  m('ines', 'tamsin', [1], 15, 16.5, 'village', { ines: [25, 10], tamsin: [26, 10] }, [
    [['tamsin', 'Two fleeces. That is four jars.'], ['ines', 'I brought six.'], ['tamsin', 'Then you get another fleece.'], ['ines', 'Then I will have to bring more jars.'], ['tamsin', 'That is how it gets you.']],
    [['ines', 'The brown one looks sad.'], ['tamsin', 'That is just her face.'], ['ines', 'Hello, dear.'], ['tamsin', '...Well, now she is smiling. Eleven years, I never got that.']],
    [['tamsin', 'One of yours stung my ram.'], ['ines', 'Oh no! Is he all right?'], ['tamsin', 'Ran straight through the gate.'], ['ines', 'I am so sorry.'], ['tamsin', 'Do not be. He was on the wrong side of it.']],
  ], { ines: 'I have come about some wool. I think that I have already paid for it. It is very hard to tell.', tamsin: 'Business. Nobody here has seen a coin since we started, but it is business.' }),

  m('tamsin', 'bram', [1], 10, 11.5, 'village', { bram: [25, 10], tamsin: [26, 10] }, [
    [['bram', 'That rail is loose.'], ['tamsin', 'A cow leaned on it.'], ['bram', 'I built it so that a cow could lean on it.'], ['tamsin', 'She put her heart into it.']],
    [['bram', 'How is the barn?'], ['tamsin', 'Still up.'], ['bram', 'Does it creak?'], ['tamsin', 'Only when you ask after it.']],
    [['tamsin', 'Mother always said you overcharged.'], ['bram', 'I did.'], ['tamsin', 'You did?'], ['bram', 'She knocked me down on the pig shed. It evened out.']],
  ], { tamsin: 'Bram has come to look at the rail. He will tell you that he was only passing. Nobody passes a cow pen.', bram: 'I was only passing. Look at that rail, though. Look at it.' }),

  m('corvin', 'aurel', [3], 16, 17, 'town', { corvin: [32, 11], aurel: [31, 11] }, [
    [['corvin', 'Good wall.'], ['aurel', 'Mm.'], ['corvin', 'Bread?'], ['aurel', 'Mm.'], ['corvin', '...'], ['aurel', 'Good bread.']],
    [['aurel', 'Chisel went blunt.'], ['corvin', 'Give it here.'], ['aurel', 'No rush.'], ['corvin', 'It is done.'], ['aurel', 'When?'], ['corvin', 'This morning. You left it on my bench.']],
    [['corvin', 'Pip was in.'], ['aurel', 'What did he touch?'], ['corvin', 'Everything.'], ['aurel', 'What did he break?'], ['corvin', 'Nothing. Good lad.'], ['aurel', '...Thank you.']],
  ], { corvin: 'We are talking.', aurel: 'Corvin has been telling me a story. He said "bread". It is early yet.' }),

  m('maren', 'bryn', [3], 16, 17.5, 'village', { maren: [2, 14], bryn: [3, 14] }, [
    [['bryn', 'You were going to go home.'], ['maren', 'I am on my way home.'], ['bryn', 'Home is behind you, Doctor.'], ['maren', 'I am taking the healthy way round.']],
    [['maren', 'Is that my pen?'], ['bryn', 'It is in your hair, Doctor.'], ['maren', 'That is my other pen.'], ['bryn', 'Then this one is mine now.']],
    [['bryn', 'Nobody has fallen off anything today.'], ['maren', 'Do not say it out loud.'], ['bryn', 'It is nearly five!'], ['maren', 'Bryn. Pip is on the wall.'], ['bryn', 'PIP!']],
  ], { maren: 'I am not checking up on the clinic. I am checking up on Bryn, who is checking up on me.', bryn: 'I am trying to get the doctor to sit down. I have got as far as "lean".' }),

  m('kit', 'pip', [4], 14, 15, 'village', { pip: [5, 12], kit: [6, 12] }, [
    [['kit', 'This one is unbreakable.'], ['pip', 'It broke.'], ['kit', 'I have not given it to you yet!'], ['pip', 'I looked at it.']],
    [['pip', 'Can it fly?'], ['kit', 'It is a duck on wheels.'], ['pip', 'Ducks fly.'], ['kit', '...I need to go home and think.']],
    [['kit', 'What did you do to the last one?'], ['pip', 'I gave it a bath.'], ['kit', 'It was a CLOCK.'], ['pip', 'It was a dirty clock.']],
  ], { kit: 'Pip is my chief tester. If it lasts until teatime, I put it in the book. The book is empty.', pip: 'Kit makes them and I break them. It is a job! I am going to get paid in a biscuit!' }),

  m('hale', 'aldous', [5], 19, 20.5, TAVERN, { aldous: [14, 9] }, [
    [['aldous', 'Ninety thousand years. At the very least!'], ['hale', 'Older.'], ['aldous', 'On what evidence?'], ['hale', 'I asked it.'], ['aldous', 'You cannot ask a CAVE!']],
    [['hale', 'What is in your pocket?'], ['aldous', 'Nothing. Why do you ask?'], ['hale', 'You keep patting it.'], ['aldous', 'It is a jaw! Look! Is it not marvellous?'], ['hale', 'That is a sheep.'], ['aldous', '...It is a very OLD sheep.']],
    [['aldous', 'Take me down with you. Just once.'], ['hale', 'You would stop at every wall.'], ['aldous', 'I would be very quick.'], ['hale', 'You took an hour over my doorstep.'], ['aldous', 'It has a SHELL in it, Hale!']],
  ], { hale: 'He is wrong about the Hollow. He is good company while he does it.', aldous: 'You find us in the middle of a debate! I have the facts. Hale has a sort of look.' }),

  m('aldous', 'tavi', [5], 9.5, 11, venueMap('museum'), { tavi: [13, 10] }, [
    [['aldous', 'Where precisely did you find it?'], ['tavi', 'By the third birch, nine paces north!'], ['aldous', 'Whose paces?'], ['tavi', 'Mine! ...They were longer last year.'], ['aldous', 'Oh dear.']],
    [['tavi', 'This label says "near a bridge".'], ['aldous', 'I was a young man.'], ['tavi', 'WHICH bridge?'], ['aldous', 'I was a young man in a hurry.']],
    [['tavi', 'Your old map has a river where the park is.'], ['aldous', 'There was a river where the park is.'], ['tavi', 'It MOVED?'], ['aldous', 'Everything does. You have to be quick.'], ['tavi', 'I am going to need a lot more paper.']],
  ], { aldous: 'We are putting the right thing in the right place. It has only taken forty years and a child with a compass.', tavi: 'Do you know how many things in here just say "a hill"? We have LOTS of hills!' }),

  m('pell', 'hester', [4], 15.5, 17, 'village', { pell: [5, 17], hester: [4, 17] }, [
    [['hester', 'You wrote "recieve" on the board.'], ['pell', 'It was a test for the class.'], ['hester', 'Did they pass?'], ['pell', 'No. It was up there until Thursday.']],
    [['pell', 'How did you make them sit still?'], ['hester', 'I never did.'], ['pell', 'We were terrified of you.'], ['hester', 'I was terrified of you, dear. There were nineteen of you.']],
    [['hester', 'And how is my chair?'], ['pell', 'It still creaks.'], ['hester', 'I put that creak there on purpose.'], ['pell', 'You did not!'], ['hester', 'One lean, and the whole room looked up.']],
  ], { pell: 'I am being marked. I am a grown adult with a school of my own, and I am being marked.', hester: 'Pell is doing splendidly. I shall not say so until we have been through the spelling.' }),

  m('hale', 'thorne', [2], 16, 17.5, venueMap('lodge'), { thorne: [8, 7] }, [
    [['hale', 'Cold up there?'], ['thorne', 'Some.'], ['hale', 'Sit nearer.'], ['thorne', 'I am near.'], ['hale', 'Good.']],
    [['thorne', 'Made you this.'], ['hale', 'It is a hare.'], ['thorne', 'It is a boot.'], ['hale', 'It is a good boot.']],
    [['hale', 'Heard something on the fortieth.'], ['thorne', 'Big?'], ['hale', 'Slow.'], ['thorne', 'Slow is worse.'], ['hale', 'That is what I thought.']],
  ], { hale: 'Thorne is telling me about the winter. We have reached November.', thorne: 'It is warm in here. Do not make it loud.' }),

  m('kit', 'emmet', [3], 13.5, 15, 'village', { emmet: [31, 9], kit: [30, 9] }, [
    [['emmet', 'It needs brakes.'], ['kit', 'It needs a FLAG.'], ['emmet', 'It is going to go down a hill, Kit.'], ['kit', 'With a flag, everybody will see it coming!'], ['emmet', '...That is nearly brakes.']],
    [['kit', 'Does your mum know about the cart?'], ['emmet', 'No. Does yours?'], ['kit', 'She thinks that it is a table.'], ['emmet', 'It has got wheels on.'], ['kit', 'She thinks that it is a bad table.']],
    [['emmet', 'How far do you think it would go?'], ['kit', 'To the bend!'], ['emmet', 'I was thinking of the city.'], ['kit', 'We are going to need sandwiches.']],
  ], { kit: 'You did not see a cart. This is a table. If anybody asks you, it is a table!', emmet: 'We are just talking about, um. Furniture. Do not tell my mother that we were talking about furniture.' }),

  m('corvin', 'wilmot', [0], 10.5, 11.5, venueMap('smithy'), { wilmot: [7, 8] }, [
    [['wilmot', 'It is a hair too thick.'], ['corvin', 'It is not.'], ['wilmot', 'Mine were thinner.'], ['corvin', 'Yours snapped.'], ['wilmot', 'They snapped very punctually.']],
    [['corvin', 'Done.'], ['wilmot', 'Already? In my day it took a week.'], ['corvin', 'In your day you talked.'], ['wilmot', 'We did. It was lovely.']],
    [['wilmot', 'Do you hear that? That is a perfect tick.'], ['corvin', 'That is the roof.'], ['wilmot', 'Then you have a very good roof.']],
  ], { corvin: 'He says that it is too thick. It is not too thick.', wilmot: 'It is a beautiful spring. It is far better than any of mine. I shall tell him in a year or two.' }),

  m('hob', 'lio', [2], 16, 17, TAVERN, { lio: [8, 7] }, [
    [['hob', 'Something cheerful tonight.'], ['lio', 'I have got a slow one about a drowned bell.'], ['hob', 'Is there a cheerful bit?'], ['lio', 'It stops raining at the end.'], ['hob', 'We will put it on after the pie.']],
    [['lio', 'Can I have my supper now?'], ['hob', 'You sing for your supper.'], ['lio', 'I do not sing. I fiddle.'], ['hob', 'Then you get the soup and not the dumpling.'], ['lio', 'La, la, la.']],
    [['hob', 'Who was that last tune for?'], ['lio', 'Nobody. It is just a tune.'], ['hob', 'Lad, I have run a tavern for thirty years.'], ['lio', '...Is there any more bread?']],
  ], { hob: 'I am choosing the music. Lio lets me think that. Then he plays whatever he likes, and I cry in the kitchen.', lio: 'We are doing the programme. Hob wants "a jolly one". They are all jolly if you play them in the right order.' }),

  m('sabine', 'emmet', [0], 9.5, 11, 'railway', { emmet: [13, 5] }, [
    [['sabine', 'You have not touched your sandwich.'], ['emmet', 'I am working, Mum.'], ['sabine', 'You are looking at the horizon.'], ['emmet', 'It is on the line. I am checking it.']],
    [['emmet', 'What if I did go? Just to see?'], ['sabine', 'I would want a postcard.'], ['emmet', 'You would not mind?'], ['sabine', 'I would mind dreadfully. I would want two.']],
    [['sabine', 'I thought that I heard it coming.'], ['emmet', 'It is Monday, Mum.'], ['sabine', 'It might be early.'], ['emmet', '...I will go and check the signal.'], ['sabine', 'You are a good boy.']],
  ], { sabine: 'He has got his father\'s feet. Always pointing down the line. Have you eaten? Emmet, give them half.', emmet: 'She has cut the crusts off. I am a railwayman. ...Do you want the other half?' }),

  m('ysolde', 'ferran', [3], 16.5, 18, 'village', { ysolde: [20, 15], ferran: [21, 15] }, [
    [['ysolde', 'Where are your shoes?'], ['ferran', 'With my other shoes.'], ['ysolde', 'And where are those?'], ['ferran', 'With an eel.']],
    [['ferran', 'I got nine!'], ['ysolde', 'That is wonderful. Where are they?'], ['ferran', 'I got nine, and then I sneezed.'], ['ysolde', 'Oh, Ferran.']],
    [['ysolde', 'You mended that yourself.'], ['ferran', 'How can you tell?'], ['ysolde', 'It is inside out.'], ['ferran', 'It still catches eels.'], ['ysolde', 'I know. I am quite proud of you, really.']],
  ], { ysolde: 'I am only asking my brother if he has had anything to eat today. He has gone very quiet.', ferran: 'I am being looked after. It is awful. Can you say that you need me for something?' }),
];
