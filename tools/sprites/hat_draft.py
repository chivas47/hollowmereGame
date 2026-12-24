# 183e, 253: the hats, art/person3/hats.png, one hat per row (32 px), columns down, up, right, left (as art/person3/body.png's
# rows), each drawn over the farmer's short hair (art/person3/hair.png), so the builder keeps only what the hat adds.
# 253: every hat you can own has its own drawing, after Nuno's sheets (art/person3/hats-reference.png), which show the fronts;
# the backs and sides are drawn to match. The hood (raincoats) is the older drawing.
#   python3 tools/sprites/hat_draft.py [art/person3/hats.png] [--force]
# Letters: o d m l h the hat's ramp from its line to its highlight, recoloured to the look's hat colour (ramp[2] is the
# colour in src/data/clothing.js); b B W the band from its line to its lit shade, recoloured to the band colour; O the dark
# outline and every FIXED letter are drawn as they are, whatever the colours (a lantern, a lamp, flowers, rivets).
# Drafting only: the game never reads this script. Rerunning it overwrites Nuno's painting, so it refuses an existing
# file unless --force is given.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')

W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
OUTLINE = (40, 24, 28)
FIXED = {'O': OUTLINE, 'K': (46, 38, 44), 'w': (250, 246, 234), 'Y': (255, 234, 150), 'y': (240, 172, 60),   # dark glass, white, light and its edge
         's': (196, 194, 188), 'S': (134, 130, 128),                                                        # riveted steel
         'G': (58, 98, 46), 'g': (112, 164, 78), 'u': (122, 172, 226), 'v': (188, 160, 222)}                 # leaves, blue and lilac flowers
# each hat: ramp (line, shade, colour, light, highlight), band (line, colour, lit), then its views {view: (y0, x0, rows)}.
# 'up' and 'right' fall back to 'down' (the same from every side); facing left mirrors facing right at 22 - x.
HATS = {
    'straw': {   # a woven dome, an orange band, a flat brim over the brows
        'ramp': [(84, 46, 24), (164, 104, 50), (217, 160, 82), (236, 190, 114), (248, 216, 150)], 'band': [(140, 46, 20), (207, 80, 32), (234, 118, 54)],
        'down': (10, 2, ['........OOOO........',
                         '......OOhlhmOO......',
                         '.....OlhlhlmldO.....',
                         '....OlhlhlmlmldO....',
                         '....ObWWBBBBBBbO....',
                         '.OOOObBBBBBBBBbOOOO.',
                         'OmlhlhlhhlhllmlmlmdO',
                         '.OOdmdmdmdmdmdmdmOO.']),
    },
    'cap': {   # six panels with a seam, a short stiff peak (the band), the strap at the back
        'ramp': [(74, 18, 22), (146, 30, 34), (208, 48, 44), (232, 92, 80), (246, 140, 124)], 'band': [(108, 22, 28), (190, 40, 40), (228, 88, 76)],
        'down': (9, 5, ['.....OOOO.....',
                        '...OOllomdOO..',
                        '..OhhllomddmO.',
                        '.OhhlllommmdO.',
                        'OhhllllommmmdO',
                        'OhlllllommmmdO',
                        'OoBWWWBBBBBboO',
                        'OObBBBBBBBbbOO',
                        '.OOOOOOOOOOOO.']),
        'up': (9, 5, ['.....OOOO.....', '...OOllomdOO..', '..OhhllomddmO.', '.OhhlllommmdO.', 'OhhllllommmmdO', 'OhlllllommmmdO', 'OllllOOOOmmmdO', 'OdmmObBBbOmddO', '.OOOOOOOOOOOO.']),
        'right': (9, 5, ['......OOOO........', '...OOOllmmOO......', '..OhhlllommmO.....', '.OhhllllommmdO....', '.OhlllllommmmdO...', 'OhllllllommmmdOO..', 'OllllllmmmmmbBWWO.', 'OdmmmmmmmmmdbBBBBO', '.OOOOOOOOOOOOOOOO.']),
    },
    'beanie': {   # an acorn of a hat: ribs, a turned-up cuff (the band), a stalk
        'ramp': [(66, 36, 24), (124, 74, 44), (166, 106, 64), (196, 136, 88), (220, 168, 118)], 'band': [(92, 52, 32), (146, 90, 54), (182, 122, 78)],
        'down': (7, 5, ['......OO......',
                        '.....OlmO.....',
                        '....OOmdOO....',
                        '..OOhmhmldOO..',
                        '.OlmhmhmlmldO.',
                        'OmhmhmhmlmlmdO',
                        'OmhmhmhmlmlmdO',
                        'ObWbWbWbWbBbBO',
                        'ObWbWbWbWbBbBO',
                        '.OOOOOOOOOOOO.']),
        'right': (7, 5, ['.......OO......', '......OlmO.....', '.....OOmdOO....', '...OOhmhmldOO..', '..OlmhmhmlmldO.', '.OmhmhmhmlmlmdO', 'OmhmhmhmlmlmldO', 'ObWbWbWbWbBbBbO', 'ObWbWbWbWbBbBbO', '.OOOOOOOOOOOOO.']),   # a pixel deeper at the back, over the hair's nape
    },
    'beret': {   # soft felt slumped to one side, a stalk, a dark rim
        'turned': True, 'ramp': [(82, 28, 26), (142, 52, 44), (182, 74, 60), (206, 104, 86), (224, 136, 114)], 'band': [(70, 26, 24), (112, 40, 36), (142, 56, 48)],
        'down': (8, 3, ['..........O.......',
                        '.......OOOOOOO....',
                        '....OOOhhhlllmOO..',
                        '..OOhhhhhlllllmmO.',
                        '.OlhhhhhllllmmmmdO',
                        'OllhhhlllllmmmmddO',
                        'OmlllllllmmmmmdddO',
                        '.OmmmmmmmmmmddddO.',
                        '..OObBBBBBBBBbOO..']),
    },
    'bucket': {   # soft cotton: a dented crown, a crease above the brim (the band), the brim sloping down all round
        'ramp': [(44, 66, 34), (74, 108, 56), (108, 146, 78), (142, 176, 104), (172, 200, 132)], 'band': [(52, 78, 40), (74, 108, 56), (108, 146, 78)],
        'down': (10, 4, ['....oooooooo....',
                         '...olhhhlllmo...',
                         '...ohhhllldmo...',
                         '..olhhllldmmdo..',
                         '..obBBBBBBBbbo..',
                         '.olhhhhllllmmdo.',
                         'olhhhhhllllmmmdo',
                         '.oooooooooooooo.']),
    },
    'fishing': {   # pale canvas with a stitched band
        'ramp': [(110, 82, 50), (166, 134, 90), (206, 178, 130), (228, 206, 162), (242, 226, 190)], 'band': [(112, 84, 52), (156, 122, 80), (228, 206, 162)],
        'down': (10, 4, ['....oooooooo....',
                         '...olhhhllmdo...',
                         '..olhhhhllmmdo..',
                         '..obBBBWBBBBbo..',
                         '..olhhhlllmmdo..',
                         '.olhhhhhlllmmdo.',
                         'olhhhhhhllllmmdo',
                         '.oommmmmmmmmmoo.',
                         '...oooooooooo...']),
    },
    'ranger': {   # a pinched felt crown, a dark band, a stiff flat brim
        'ramp': [(40, 24, 18), (78, 50, 30), (112, 74, 42), (142, 98, 58), (172, 126, 80)], 'band': [(30, 20, 18), (58, 40, 32), (90, 64, 48)],
        'down': (10, 2, ['.......oooooo.......',
                         '.....oohldlhmoo.....',
                         '....olhlldllmmdo....',
                         '....ohlllddlmmdo....',
                         '....olllmmmmmmdo....',
                         '.ooobBBBBBBBBBBbooo.',
                         'olhllllllllmmmmmmmdo',
                         '.oooooooooooooooooo.']),
    },
    'garland': {   # green leaves with small orange flowers, on the hair
        'ramp': [(34, 74, 28), (58, 118, 40), (92, 164, 54), (136, 204, 84), (180, 230, 120)], 'band': [(150, 52, 24), (226, 96, 44), (250, 170, 90)],
        'down': (13, 4, ['....l......l....',
                         '..mlBh.lm.lBh...',
                         'ohlBWBlhmhBWBlmo',
                         'omdlBdmdlmdBdlmo',
                         '.oo.oo.oo.oo.oo.']),
    },
    'wreath': {   # a thick ring of spring flowers: pink (the hat colour), blue, white and yellow, in leaves
        'ramp': [(150, 74, 102), (204, 108, 140), (236, 150, 178), (248, 184, 204), (254, 214, 226)], 'band': [(196, 134, 40), (240, 196, 84), (252, 226, 140)],
        'down': (12, 3, ['..hl.ww.....uu.hl.',
                        '.hlmgwBwgWBguuuhlm',
                        'ghmmgwwWBBBuuwgmmg',
                        '.gdGvvgGBBgGvgGdg.',
                        '..g..gG....Gg..g..']),
    },
    'top': {   # a tall crown flared at the top with a sheen, the gel band, a narrow curled brim
        'ramp': [(24, 32, 38), (40, 56, 62), (60, 82, 88), (94, 124, 126), (128, 158, 158)], 'band': [(72, 138, 38), (118, 194, 58), (178, 232, 104)],
        'down': (5, 4, ['..oooooooooooo..',
                        '..olhlmmmmmmdo..',
                        '...ohlmmmmddo...',
                        '...ohlmmmmddo...',
                        '...ohlmmmmddo...',
                        '...ohlmmmmddo...',
                        '...ohlmmmmddo...',
                        '...obWBBBBBbo...',
                        '...obWBBBBBbo...',
                        '.ooolmmmmmmdooo.',
                        'olllmmmmmmmmdddo',
                        '.oooooooooooooo.']),
    },
    'pointed': {   # a tall cone, its tip bent over with a lit lantern hanging from it, a gold band, a wide brim
        'turned': True, 'ramp': [(30, 28, 54), (50, 48, 90), (74, 72, 128), (102, 102, 162), (134, 136, 192)], 'band': [(160, 104, 44), (233, 182, 92), (250, 214, 136)],
        'down': (1, 2, ['...........ooooo....',
                        '..........olmmmdoo..',
                        '.........olmmoo.dmo.',
                        '.........olmo....o..',
                        '........olmdo..oooo.',
                        '........olmdo..yYYy.',
                        '.......olmmmdo.yYwy.',
                        '.......ohmmmdo.yYYy.',
                        '......olhmmmddooooo.',
                        '......olmmmmmdo.....',
                        '.....ollmmmmmddo....',
                        '.....obWWBBBBBbo....',
                        '....oobBBBBBBBboo...',
                        '..oolllmmmmmmmmddoo.',
                        'olhlllmmmmmmmmmmmddo',
                        '.oooooooooooooooooo.']),
    },
    'palm': {   # plaited palm leaf: a round crown, a cane band, a wide drooping brim
        'ramp': [(58, 82, 34), (92, 124, 52), (128, 162, 74), (162, 192, 100), (194, 216, 134)], 'band': [(150, 116, 66), (206, 170, 110), (230, 202, 146)],
        'down': (9, 2, ['........oooo........',
                        '......oohlhmoo......',
                        '.....ohlhlmlmdo.....',
                        '....olhlhlmlmldo....',
                        '....obWWBBBBBBbo....',
                        '..ooolhlhlmlmldooo..',
                        '.ohlhlhlhlmlmlmlmdo.',
                        'olmlmlmlmlmlmlmdmdmo',
                        '.oodododododododoo..']),
    },
    'visor': {   # a dealer's hat: purple straps over a green shade, trimmed in white
        'ramp': [(64, 32, 78), (94, 50, 112), (128, 74, 150), (162, 108, 182), (192, 144, 208)], 'band': [(34, 96, 52), (64, 158, 84), (128, 212, 140)],
        'down': (9, 4, ['....oooooooo....',
                        '...owWWBBBbwo...',
                        '..owWWBBBBBbwo..',
                        '..ohlllmmmmmdo..',
                        '..omlllmmmmddo..',
                        '.owwwwwwwwwwwwo.',
                        '.oWWWBBBBBBBbbo.',
                        'owwwwwwwwwwwwwwo',
                        '.oollllmmmmmmoo.']),
    },
    'mask': {   # a riveted leather helm down to the jaw, dark goggles over the brows
        'ramp': [(30, 30, 38), (54, 54, 66), (80, 82, 96), (112, 114, 130), (150, 152, 166)], 'band': [(60, 62, 74), (112, 114, 130), (160, 162, 176)],
        'down': (9, 5, ['....oooooo....',
                        '..oolmhlmdoo..',
                        '.olmlmhlmdmdo.',
                        '.omlmlhlmmdmo.',
                        'olmlmlhlmdmddo',
                        'omlmlmhlmmdmdo',
                        'oooooooooooooo',
                        'obWWWWBBBBBBbo',
                        'oBKKKKBBKKKKbo',
                        'olBKKBooBKKBdo',
                        'olmoo....oomdo',
                        'olmo......omdo',
                        '.oo........oo.']),
        'up': (9, 5, ['....oooooo....', '..oolmhlmdoo..', '.olmlmhlmdmdo.', '.omlmlhlmmdmo.', 'olmlmlhlmdmddo', 'omlmlmhlmmdmdo', 'oooooooooooooo', 'obBBBBWWBBBBbo', 'olmlmlhlmdmddo', 'omlmlmhlmmdmdo', 'olmlmlhlmdmddo', '.omlmmhlmmddo.', '..oooooooooo..']),
        'right': (9, 5, ['.....oooooo....', '...oolmlmlmoo..', '..olmlmlmlmmdo.', '.olmlmlmlmmmdo.', '.omlmlmlmmmddo.', 'olmlmlmlmmmmddo', 'ooooooooooooooo', 'obBBBBBBBBWWWWo', 'olmlmlmdobBKKKo', 'omlmlmldo.oBKKo', 'olmlmlmdo..ooo.', '.omlmmddo......', '..ooooooo......']),
    },
    'skull': {   # a beast's skull worn as a helm: a horn, empty sockets, a row of teeth over the brows
        'ramp': [(98, 78, 54), (168, 146, 108), (226, 212, 176), (242, 232, 204), (252, 248, 230)], 'band': [(40, 30, 26), (74, 58, 44), (110, 90, 68)],
        'down': (6, 5, ['......oo......',
                        '......olo.....',
                        '.....ohmo.....',
                        '...oohhmmoo...',
                        '..ohhhhllmdo..',
                        '.ohhhhhllllmo.',
                        'ohBBBhhllBBBmo',
                        'ohBbbhhllbbBmo',
                        'olhBhhBBlhBlmo',
                        'omlhhhhlllllmo',
                        'odlohohohohodo',
                        'olmo.o..o.omdo',
                        'olmo......omdo',
                        '.oo........oo.']),
        'up': (6, 5, ['......oo......', '.....olo......', '.....omho.....', '...oohhmmoo...', '..ohhhhllmdo..', '.ohhhhhllllmo.', 'ohhhhhhlllllmo', 'ohhhhhdlllllmo', 'olhhhhdllllmmo', 'omlhhhdlllmmdo', 'odlhhhllllmmdo', 'olmdldmdmdmmdo', 'oldodododododo', '.oo.oo.oo.oo..']),
        'right': (6, 5, ['.....oo........', '.....oloo......', '......ohmo.....', '....oohhmmoo...', '..oohhhhllllo..', '.ohhhhhhllllmo.', '.ohhhhhhhBBBlo.', 'ohhhhhhhhBbbBlo', 'olhhhhhlhhBhhBo', 'omlhhhhllhhhhlo', 'odlllllmohohoho', 'olmmmmmo.o.o.o.', 'odmmmdo........', '.ooooo.........']),
    },
    'crested': {   # a steel helm with cheek guards and a red brush of a crest
        'ramp': [(46, 48, 58), (92, 96, 104), (142, 146, 152), (182, 186, 190), (216, 220, 222)], 'band': [(98, 20, 28), (178, 38, 42), (222, 74, 70)],
        'down': (4, 5, ['....bbbbbb....',
                        '....bWBWBb....',
                        '....bBWBBb....',
                        '....bBBBBb....',
                        '....ooloo.....',
                        '...oohhlmoo...',
                        '..ohhhlllmmo..',
                        '.ohhhllllmmdo.',
                        '.odddddddddoo.',
                        'olhhhhlllmmmdo',
                        'ohhhllllmmmmdo',
                        'oooooooooooooo',
                        'olmo......olmo',
                        'olmo......olmo',
                        'olmo......olmo',
                        'olmmo....ollmo',
                        '.olmo....olmo.',
                        '..oo......oo..']),
        'up': (4, 5, ['....bbbbbb....', '....bWBWBb....', '....bBWBBb....', '....bWBWBb....', '....bBWBBb....', '...obWBWBbo...', '..ohbBWBBbmo..', '.ohhbWBWBbmdo.', '.oddbBWBBbddo.', 'olhhhbBBbmmmdo', 'ohhhllbbmmmmdo', 'oddddddddddddo', 'olhhhllllmmmdo', 'olhhhllllmmmdo', 'olhhlllllmmmdo', 'olhllllmmmmddo', '.oddddddddddo.', '..oooooooooo..']),
        'right': (4, 5, ['..bbbbbbbbbb...', '.bBWBWBWBWBWb..', '.bWBBBBBBBBBWb.', '.bBBbbbbbbbbBb.', 'bWBboooooooo.b.', 'bBboohhhllmmo..', 'bbohhhhhllmmmo.', '.ohhhhhllllmmdo', '.oddddddddddddo', 'olhhhhhlllmmmdo', 'ohhhhlllllmmmdo', 'ooooooooooooooo', 'olhlmdollmo....', 'olhlmdolmo.....', 'olhlmdolmo.....', 'ollmddollmo....', '.oddddoolmo....', '..oooo..ooo....']),
    },
    'horned': {   # an iron cap on steel straps with a nose guard, a horn (the band) on each side
        'ramp': [(52, 44, 42), (88, 76, 72), (122, 108, 102), (152, 138, 130), (182, 170, 160)], 'band': [(128, 106, 74), (222, 206, 166), (246, 238, 212)],
        'down': (6, 2, ['.b................b.',
                        'bWb..............bWb',
                        'bWBb.............WBb',
                        '.bWBb..oooooo..bWBb.',
                        '..bWBoohlsSmmoobWBb.',
                        '...bbhhllsSmmmdbbb..',
                        '...olhhllsSmmmmdo...',
                        '...olhlllsSmmmmdo...',
                        '...osSsSssSsSsSSo...',
                        '...oSSSSSsSSSSSSo...',
                        '...oooooosSoooooo...',
                        '........osSo........',
                        '.........oo.........']),
        'up': (6, 2, ['.b................b.', 'bWb..............bWb', 'bWBb.............WBb', '.bWBb..oooooo..bWBb.', '..bWBoohlsSmmoobWBb.', '...bbhhllsSmmmdbbb..', '...olhhllsSmmmmdo...', '...olhlllsSmmmmdo...', '...osSsSssSsSsSSo...', '...oSSSSSsSSSSSSo...', '...oooooooooooooo...']),
        'right': (6, 5, ['.......bb......', '......bWb......', '......bWBb.....', '....oobWWBboo..', '..oohhbWWBbmmo.', '.ohhhhlbWWBbmdo', '.olhhllbWWBbmdo', 'olhhlllobbbommo', 'osSsSsSsSsSsSso', 'oSSSSSSSSSSSSSo', '.oooooooooooSSo', '............osS', '.............oo']),
    },
    'veil': {   # a desert wrap, close to the head: a cord round the crown, the cloth drawn round the face and under the chin (every hairstyle is tucked in: data/people.js TUCKED_HATS)
        'ramp': [(120, 92, 56), (172, 142, 98), (214, 188, 142), (234, 214, 174), (246, 232, 202)], 'band': [(98, 70, 38), (150, 114, 64), (186, 150, 94)],
        'down': (10, 5, ['....oooooo....',
                        '..oolhhhlmoo..',
                        '.olhhhhhllmdo.',
                        '.oBWWBBBBBBbo.',
                        'obBbbbbbbbbBbo',
                        'ohhhhhhlllllmo',
                        'ohhdddddddddmo',
                        'ohd........dmo',
                        'old........dmo',
                        'ohd........dmo',
                        'old........dmo',
                        'ohhd......dlmo',
                        '.ohhddddddlmo.',
                        '..odhhhhllmo..',
                        '...oooooooo...']),
        'up': (10, 5, ['....oooooo....',
                        '..oolhhhlmoo..',
                        '.olhhhhhllmdo.',
                        '.oBWWBBBBBBbo.',
                        'obBBbbBBbbBBbo',
                        'ohhhhhBbllllmo',
                        'olhhhhBbdlllmo',
                        'ohhhhhlbdlllmo',
                        'ohhhhhldllllmo',
                        'olhhhhlldllmdo',
                        'ohhhhhllllmmdo',
                        '.ohhhhllllmdo.',
                        '.odlhhhlllddo.',
                        '..olddhhlmmo..',
                        '...oooooooo...']),
        'right': (10, 5, ['.....ooooooo...',
                        '...oolhhhlmoo..',
                        '..olhhhhhllmdo.',
                        '..oBWWBBBBBBbo.',
                        '.obBbbbbbbbbbBo',
                        '.ohhhhhhhllllmo',
                        '.ohhhhhhlddddo.',
                        '.olhhhhhd......',
                        '.ohhhhhhd......',
                        '.ohhhhhhd......',
                        '..ohhhhhld.....',
                        '..olhhhhhlddddo',
                        '..odlhhhhllllmo',
                        '...olddhhhlldo.',
                        '....oooooooooo.']),
    },
    'hardhat': {   # a miner's hard hat: a ridge, a strap with a lamp in front
        'ramp': [(112, 66, 20), (178, 118, 32), (233, 178, 56), (246, 206, 92), (254, 230, 148)], 'band': [(42, 38, 40), (74, 68, 66), (110, 102, 98)],
        'down': (9, 4, ['.....oooooo.....',
                        '...oolmhhmmmoo..',
                        '..olhlmhhmdmmdo.',
                        '..ohhlmKKmdmmdo.',
                        '.olhhlKwYKdmmmdo',
                        '.obBBBKYwKBBBBbo',
                        '.olhhllKKmmmmmdo',
                        'olhhhlllmmmmmmdo',
                        '.oooooooooooooo.']),
        'up': (9, 4, ['.....oooooo.....', '...oolmhhmmmoo..', '..olhlmhhmdmmdo.', '..ohhlmhhmdmmdo.', '.olhhlmhhmdmmmdo', '.obBBBBBBBBBBBbo', '.olhhlmhhmdmmmdo', 'olhhhlllmmmmmmdo', '.oooooooooooooo.']),
        'right': (9, 4, ['......oooooo.....', '....oohhhhmmoo...', '...olhlllllmmdo..', '..olhhlllmmmmKK..', '..ohhhlllmmmmKwK.', '..obBBBBBBBBBKYK.', '..olhhlllmmmmKK..', '.olhhhhllllmmmmdo', '..oooooooooooooo.']),
    },
    'hood': {   # a hoodie's hood (Nuno's references): a round soft hood, its edge a lit roll of cloth round the face, shadow
                # inside, drawstrings (the band) hanging on the chest. Front per Nuno's fix: the hair fills the opening, no chin flap
        'ramp': [], 'band': [(196, 198, 210), (240, 240, 246)], 'own': {'O': (40, 40, 40), 'D': (40, 48, 86), 'M': (58, 70, 120), 'L': (86, 102, 160), 'S': (16, 19, 34), 'r': (196, 198, 210), 'R': (240, 240, 246)},
        'down': (9, 2, ['.......OOOOOO.......', '....OOOOLLLMOOOO....', '...OOLLLLLMMMMMOO...', '..OOLLLLLLMMMMMMOO..', '.OOLLLLLLMMMMMMMMOO.', '.OLLLLLLLLLLLLMMMDO.', '.OLLLL........LMDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OOMML........LDDOO.', '..OOOO........OOOO..', '........R..R........', '........R..R........', '........r..r........']),
        'up': (9, 2, ['......OOOOOOOO......', '....OOOLLLLMMOOO....', '...OOLLLLLMMMMMOO...', '..OOLLLLLLMMMMMMOO..', '.OOLLLLLLMMMMMMMMOO.', '.OLLLLLLMMMMMMMMMDO.', '.OLLLLLLMMMMMMMMDDO.', '.OLLLLLMMMMMMMMDDDO.', '.OLLLLMMMMMMMMMDDDO.', '.OLLLLMMMMMMMMDDDDO.', '.OLLLMMMMMMMMDDDDDO.', '.OLLMMMMMMMMMDDDDDO.', '.OLLMMMMMMMMDDDDDDO.', '.OOMMMMMMMMDDDDDDOO.', '..OOOOOOOOOOOOOOOO..', '....................', '....................', '....................']),
        'right': (9, 2, ['.....OOOOOOO........', '...OOOLLLMMOOO......', '..OOLLLLLMMMMOOO....', '.OOLLLLLLMMMMMMOO...', '.OLLLLLLMMMMMMMMOO..', 'OOLLLLLMMMMMMLLLLLO.', 'OLLLLLLMMMMMLSSSSS..', 'OLLLLLMMMMML........', 'OLLLLMMMMMML........', 'OLLLLMMMMMML........', 'OLLLMMMMMMML........', 'OLLMMMMMMMML........', 'OOLMMMMMMMML........', '.OOMMMMMMMDDL.......', '..OOOOOOOOOOL.......', '....................', '....................', '....................']),
    },
}
ROWS = [*HATS]
BRIM = {'garland': 0, 'wreath': 0, 'hood': 0}   # the hair above row 16 is trimmed away (it is inside the hat), but for these

def ink(name):
    """{letter: colour}: the hat's ramp, its band, the fixed colours"""
    s = HATS[name]
    return {**FIXED, **dict(zip('odmlh', s['ramp'])), **dict(zip('bBW', s['band'])), **s.get('own', {})}

def layer(name, rgb):
    """the layer a painted colour of this hat is in: its hat colour, its band's, or ink (drawn as it is)"""
    s, own = HATS[name], HATS[name].get('own', {})
    if rgb in s['ramp'] or rgb in [own[k] for k in 'DMLS' if k in own]: return 'hat'
    return 'band' if rgb in s['band'] else 'ink'

def grid_px(name, view):
    g, INK = HATS[name], ink(name)
    y0, x0, rows = g.get('right' if view == 'left' else view) or g['down']
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': out[(22 - (x0 + i) if view == 'left' else x0 + i, y0 + j)] = INK[ch]
    if view == 'up' and g.get('turned'): out = {(2 * x0 + len(rows[0]) - 1 - x, y): c for (x, y), c in out.items()}   # one-sided, and the same but mirrored from behind
    return {q: c for q, c in out.items() if 0 <= q[0] < W}

def build(path, force=False):
    if os.path.exists(path) and not force:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    hair = Image.open(os.path.join(ROOT, 'art', 'person3', 'hair.png')).convert('RGBA')
    sheet = Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        for v, view in enumerate(VIEWS):
            cell = hair.crop((v * W, H, v * W + W, 2 * H))   # the short hair
            scalp = hair.crop((v * W, 0, v * W + W, H))
            for y in range(BRIM.get(name, 16)):                       # trimmed to sit inside the hat
                for x in range(W): cell.putpixel((x, y), scalp.getpixel((x, y)))
            for q, c in grid_px(name, view).items(): cell.putpixel(q, c + (255,))
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/hats.png', '--force' in sys.argv)
