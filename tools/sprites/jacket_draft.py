# 250: the five jackets of data/clothing.js, from Nuno's sheet (art/person3/jackets-reference.png: that sheet at its own
# pixels), redrawn at our size in shirt_draft.py's rows of letters and laid over every frame of art/person3/body.png.
# Writes art/person3/outfits/<name>.png. The long coat neighbours wear (and their raincoat) is outfit_draft's own.
#   python3 tools/sprites/jacket_draft.py [name ...] [--force]
#
# As a shirt's, with: a seventh row for a coat to the knee; hood, two rows above the collar (x 4..19); bare, the arms
# (and every '.') left as the shirt under it has them; quilt, the rows of a side view a seam runs along; bib, from the
# side only the front of it; F f fur, kept as drawn.
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import shirt_draft as SHIRTS

JACKETS = {
    'cardigan': {'ramp': [(140, 106, 68), (186, 150, 104), (228, 200, 156), (238, 216, 176), (250, 234, 204)], 'cuff': 'd', 'collar': 'h', 'hem': 'md',
        'front': ['mlh....hlm', 'mlmh..hmlm', 'dmlmhbmlmd', 'dlmlhdlmld', 'dmlmhbmlmd', '.mdmddmdm.'],
        'back':  ['mllllllllm', 'mlmlmlmlmm', 'dmlmlmlmld', 'dlmlmlmlmd', 'dmlmlmlmld', '.mdmdmdmd.']},
    'downcoat': {'ramp': [(98, 42, 22), (146, 68, 34), (190, 104, 52), (208, 124, 66), (226, 148, 88)], 'cuff': 'd', 'collar': 'h', 'hem': 'ml', 'long': True, 'quilt': (3,),
        'hood': ['.oo..........oo.', '.oml........lmo.'],
        'front': ['mlhd..dhlm', 'dmlhodhlmd', 'dmllodllmd', 'dddmodmddd', 'dmlhodhlmd', 'dmllodllmd', 'oddddddddo'],
        'back':  ['mdlllllldm', 'mdmllllmdm', 'dmddddddmd', 'dmllllllmd', 'dddddddddd', 'dmllllllmd', 'oddddddddo']},
    'apron': {'ramp': [(82, 54, 28), (126, 88, 48), (184, 140, 88), (198, 156, 102), (214, 176, 124)], 'bare': True, 'bib': True, 'long': True,
        'front': ['.d......d.', '.dmddddmd.', '.dlmmmmld.', '.dmllllmd.', '.dlddddld.', '.dmdmmdmd.', '.oddddddo.'],
        'back':  ['.d......d.', '..d....d..', '...dddd...', '..........', 'ddddlhdddd', '....dd....', '..........']},
    'vest': {'ramp': [(50, 28, 56), (72, 38, 78), (100, 54, 106), (122, 72, 126), (176, 116, 164)], 'bare': True, 'hem': 'dm',
        'front': ['dm......md', 'dmd....dmd', 'dmmdhhdmmd', 'dlmmommmld', 'dmlmohmlmd', '.omo..omo.'],
        'back':  ['dmmmmmmmmd', 'dmllllllmd', 'dmmllllmmd', 'ddddGddddd', 'dmmmmmmmmd', '.odmmmmdo.']},
    'frostcoat': {'ramp': [(104, 130, 164), (144, 170, 198), (198, 218, 232), (212, 228, 238), (230, 241, 247)], 'cuff': 'F', 'collar': 'F', 'hem': 'ml', 'long': True,
        'hood': ['.ff..........ff.', '.fFF........FFf.'],
        'front': ['mFFf..fFFm', 'dmlFffFlmd', 'dmllhdllmd', 'dlmlFdlmld', 'dmFdhddFmd', 'dmllFdllmd', 'dddddddddd'],
        'back':  ['mfmllllmfm', 'mFmllllmFm', 'dmFFFFFFmd', 'dmllllllmd', 'dllllllmld', 'dmlldmllmd', 'dddddddddd']},
}

def build(name, force=False): SHIRTS.lay(JACKETS[name], os.path.join('outfits', name + '.png'), force)

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if not a.startswith('--')] or list(JACKETS): build(n, '--force' in sys.argv)
