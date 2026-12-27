# 318: every tame animal, drawn in letters: tools/sprites/beasts/<kind>.txt -> animals.png (coop, barn, Tamsin's pen, the
# horse) and pets.png (greys the game tints). Nuno picked each of these drawings.
#   python3 tools/sprites/beasts.py [preview.png]     with a name it writes only a preview
# A sheet painted by hand since is kept (artsrc.save_frames), and only rows it has nothing in yet are drawn into it.
#
# A file is a palette, a letter a line, then the ten poses. A colour is #rrggbb, drawn as it is, or for a pet a layer and
# its grey ("body 190"). A pose is [name], for a pet with "hat x y" (the middle of its hat's brim; the same numbers stand
# in PETS.hat, src/data/beasts.js), then its rows, S wide, the last one the feet; "." is empty. Facing right, the middle
# of the feet at S / 2. The poses are the sheet's columns, the same for every kind (FRAMES).
import os, re, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from artsrc import ArtError, run, save_frames

S = 32
POSES = ['stand', 'walk1', 'walk2', 'walk3', 'walk4', 'feed', 'chew', 'look', 'call', 'rest']
ANIMALS = ['chicken', 'duck', 'rabbit', 'mossback', 'cow', 'goat', 'sheep', 'pig', 'strider', 'horse']
PETS = {'cat': ['body', 'acc', 'ink'], 'dog': ['body', 'acc', 'ear', 'ink'], 'turtle': ['body', 'acc', 'ink']}
LOOKS = {'cat': ['e8a35e fff3e0', '5a5048 d9d4cc', 'f4ead2 c98f5c', '9aa0a8 e4e6ea'], 'dog': ['a5753f f4ead2 6e4626', '2b211a c9b68e c9b68e', 'e9c46a fff8e0 fff8e0'],
         'turtle': ['5d8a4a c9b68e', '7a5a3a e9c46a', '3f6b6e bfe0d8']}   # for the preview: PET_LOOKS and Pudding's
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def read(kind):
    """{pose: {(x, y): (layer, rgb)}} of a kind's file"""
    name = f'tools/sprites/beasts/{kind}.txt'; pal, poses, rows = {}, {}, None
    for n, line in enumerate(open(os.path.join(HERE, 'beasts', f'{kind}.txt')), 1):
        line = line.strip(); wrong = lambda why: ArtError(f'{name}, line {n}: {why}')
        if not line: continue
        if line[0] == '[':
            pose = line[1:line.index(']')] if ']' in line else line
            if pose not in POSES or pose in poses: raise wrong(f'"{pose}" is not a pose, or is there twice (the poses: {", ".join(POSES)})')
            rows = poses[pose] = []
        elif rows is None:
            m = re.fullmatch(r'(\S) (?:#([0-9a-f]{6})|(\w+) (\d+))', line)
            if not m or (m[3] and m[3] not in PETS.get(kind, [])): raise wrong(f'"{line}" is not a letter and its colour')
            pal[m[1]] = ('ink', hexc(m[2])) if m[2] else (m[3], (int(m[4]),) * 3)
        else:
            if len(line) != S: raise wrong(f'a row is {S} letters wide, this one is {len(line)}')
            if set(line) - set(pal) - {'.'}: raise wrong(f'no colour for {" ".join(sorted(set(line) - set(pal) - {"."}))}')
            rows.append(line)
    bad = [p for p in POSES if not 0 < len(poses.get(p, [])) <= S]
    if bad: raise ArtError(f'{name}: {", ".join(bad)}: missing, or over {S} rows')
    return {p: {(x, S - len(rs) + y): pal[ch] for y, r in enumerate(rs) for x, ch in enumerate(r) if ch != '.'} for p, rs in poses.items()}

def strip(frames, tint):
    """a row of the ten poses. tint(layer): what multiplies that layer's colour, or None to leave it out"""
    im = Image.new('RGBA', (S * len(POSES), S))
    for i, p in enumerate(POSES):
        for (x, y), (layer, rgb) in frames[p].items():
            t = tint(layer)
            if t: im.putpixel((i * S + x, y), tuple(a * b // 255 for a, b in zip(rgb, t)) + (255,))
    return im

def stack(strips):
    im = Image.new('RGBA', (S * len(POSES), S * len(strips)))
    for i, s in enumerate(strips): im.paste(s, (0, i * S))
    return im

def main():
    AS_IS = (255, 255, 255)
    animals = [strip(read(k), lambda layer: AS_IS) for k in ANIMALS]
    if len(sys.argv) > 1:
        for k, looks in LOOKS.items():
            for look in looks:
                tint = dict(zip(PETS[k], map(hexc, look.split()))); animals.append(strip(read(k), lambda layer: tint.get(layer, AS_IS) if layer != 'ink' else AS_IS))
        im = stack(animals); o = Image.new('RGBA', im.size, (106, 152, 84, 255)); o.alpha_composite(im)
        return o.resize((o.width * 4, o.height * 4), 0).save(sys.argv[1])
    pets = [strip(read(k), lambda layer, want=want: AS_IS if layer == want else None) for k, layers in PETS.items() for want in layers]
    out = os.path.join(HERE, '../../assets/sprites')
    save_frames(stack(animals), f'{out}/animals.png', S, S); save_frames(stack(pets), f'{out}/pets.png', S, S)

if __name__ == '__main__': run(main)
