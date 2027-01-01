# 267: the one command after any change to a picture, in art/ or assets/sprites/ (art/README.md):
#   python3 tools/sprites/build_art.py            tidies what changed, rebuilds the sheets built from art/, and checks them all
#   python3 tools/sprites/build_art.py --resized  the same, when a sheet in assets/sprites/ was given another size on purpose
# If anything is wrong it says what, and leaves every file as it was before the build.
import glob, hashlib, io, os, re, shutil, subprocess, sys, traceback
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, ArtError, looks, record, remember, undoing

BUILT = ('person3-', 'monsters.png', 'guardians.png', 'statues.png', 'buildings', 'title-')   # from art/, or (title-) by tools/title_art.mjs: never painted directly
painted = lambda: sorted(p for p in glob.glob('assets/sprites/*.png') if not os.path.basename(p).startswith(BUILT))

def pictures(pattern):
    for path in sorted(glob.glob(pattern, recursive=True)):
        try: yield path, Image.open(path).convert('RGBA')
        except OSError: raise ArtError(f'{path} is not a picture that can be read: save it again as PNG')

def tidy():
    """An editor's soft brush leaves see-through pixels, which the game would draw as a halo: each becomes solid or clear."""
    for path, img in [q for p in ('art/person3/**/*.png', 'art/monsters3/*.png', 'art/guardians/*.png') for q in pictures(p)]:
        a = img.getchannel('A'); soft = sum(a.histogram()[1:255])
        if not soft: continue
        img.putalpha(a.point(lambda v: 255 if v >= 128 else 0)); img.save(path, optimize=True)
        print(f'tidied {path}: {soft} see-through pixels made solid or clear')
    from building_sheet import tidied
    for path, img in pictures('art/buildings/*.png'):   # 271: these keep their shadows, which are see-through black
        img, soft = tidied(img)
        if soft: img.save(path, optimize=True); print(f'tidied {path}: {soft} see-through pixels made solid or clear')

def sizes(resized=False):
    """Painted sheets are cut up by place, so one of another size would show the wrong pictures (or none) in the game."""
    known, bad = record(), []
    for path in painted():
        img = Image.open(path); was = known.get(path, {})
        if was.get('size') == list(img.size): continue
        if resized or not was: remember(path, img, was.get('drawn'))
        else: bad.append(f'{path} is {img.width} x {img.height}, not {was["size"][0]} x {was["size"][1]}')
    if bad: raise ArtError('; '.join(bad) + '.\nPut the canvas back to its size, or pass --resized if the game\'s layout (src/data/sprites.js) changed with it')

def people_pages(make):
    """builds the people's pages; when they and their layout come out the same, the files stay as they were, bytes and stamp"""
    js, bare = 'src/data/personSheet3.js', lambda b: re.sub(rb'"rev": "\w+"', b'', b)
    read = lambda: {p: open(p, 'rb').read() for p in [js, *glob.glob('assets/sprites/person3-*.png')]}
    look = lambda f: {p: looks(Image.open(io.BytesIO(b))) if p != js else bare(b) for p, b in f.items()}
    was = read(); make(); now = read()
    if now != was and look(now) == look(was):
        for p, b in was.items():
            with open(p, 'wb') as f: f.write(b)

def build(resized=False):
    import people, monsters, guardian_sheet, building_sheet, placed, crops   # here, as they read the art when loaded: after it is tidied
    kept = people.refit()
    people_pages(people.P.build); monsters.build('assets/sprites/monsters.png'); guardian_sheet.build(); building_sheet.build()
    placed.sizes()   # 298
    crops.sizes()   # 301
    if kept: print('kept as painted by hand:', ', '.join(kept))
    sizes(resized)

def title_is_old():
    """436: the title screen's pictures are painted from some of the sheets (src/data/titleArt.js says which, and how they were)"""
    now = lambda n: hashlib.sha256(open(f'assets/sprites/{n}.png', 'rb').read()).hexdigest()[:12]
    with open('src/data/titleArt.js', encoding='utf-8') as f: was = re.findall(r"^    '([\w-]+)': '(\w+)',$", f.read(), re.M)
    return [n for n, h in was if now(n) != h]

def main():
    os.chdir(ROOT); resized = '--resized' in sys.argv
    try:
        with undoing(['art', 'assets/sprites', 'src/data']) as changed:
            tidy(); build(resized)
            import check_art; check_art.main()
        if shutil.which('node'): subprocess.run(['node', 'tools/preload.mjs'], check=True, stdout=subprocess.DEVNULL)   # the lists of files to load
        done = changed()
        print('Rebuilt: ' + ', '.join(sorted(done)) if done else 'Nothing needed rebuilding.')
        old = title_is_old()
        if old: print(f'The title screen was painted from {", ".join(old)}, changed since: run node tools/title_art.mjs to paint it again.')
    except (ArtError, SystemExit) as e: sys.exit(f'{e}\nNothing was changed. Your picture is as you saved it.')
    except subprocess.CalledProcessError as e: sys.exit(f'tools/preload.mjs failed ({e}).\nNothing was changed. Your picture is as you saved it.')
    except Exception as e:
        traceback.print_exc()
        sys.exit(f'The build could not read the art ({type(e).__name__}: {e}).\nMost often a part of the farmer was painted in another family of colour '
                 '(the shirt is teal, the trousers brown: art/README.md, "Parts by colour").\nNothing was changed. Your picture is as you saved it.')

if __name__ == '__main__': main()
