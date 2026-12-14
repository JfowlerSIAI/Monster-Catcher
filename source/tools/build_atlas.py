#!/usr/bin/env python3
"""Builds web/assets.js (sprite atlas as a data URI + rects) from the CC0 art in art/.
Usage: python3 -I tools/build_atlas.py <source_dir>"""
import sys, os, io, json, base64, colorsys
from PIL import Image
SRC = sys.argv[1]
ART = os.path.join(SRC, 'art', 'armm1998-zelda-like')
OW = Image.open(os.path.join(ART, 'Overworld.png')).convert('RGBA')
CH = Image.open(os.path.join(ART, 'character.png')).convert('RGBA')
T = 16
def tile(x, y, w=1, h=1): return OW.crop((x*T, y*T, (x+w)*T, (y+h)*T))
def over(base, top, dx=0, dy=0):
    b = base.copy(); b.alpha_composite(top, (dx, dy)); return b
GRASS = tile(0, 0)
items = []  # (name, image)
def add(n, im): items.append((n, im))
add('grass', GRASS)
add('tall', tile(12, 5))
tt = Image.new('RGBA', (16, 16)); tt.paste(tile(12, 5).crop((0, 9, 16, 16)), (0, 9)); add('tallTop', tt)
fl = tile(3, 11); add('flower0', fl); add('flower1', over(Image.new('RGBA', (16, 16)), fl, 1, 0))
g2 = Image.new('RGBA', (32, 32))
for i in range(2):
    for j in range(2): g2.paste(GRASS, (i*16, j*16))
add('tree', over(g2, tile(5, 16, 2, 2)))
add('treeT', tile(5, 16, 2, 2))
add('bush', over(GRASS, tile(2, 14)))
add('fenceL', tile(2, 17)); add('fenceR', tile(3, 17)); add('fenceM', tile(4, 17))
add('fenceV', tile(0, 17)); add('fenceV2', tile(0, 18))
add('sign', tile(34, 2)); add('sack', tile(32, 0))
add('water0', tile(3, 3)); add('water1', tile(4, 4))
# autotile sources: 3x3 outer block + 2x2 inner-corner block
add('waterA', tile(2, 6, 3, 3)); add('waterI', tile(2, 9, 2, 2))
add('pathA', tile(0, 3, 3, 3)); add('pathI', tile(0, 6, 2, 2))
# buildings
house1 = tile(6, 0, 5, 5)
house2 = tile(11, 0, 5, 5)
lab = house2.copy(); lab.paste(house1.crop((0, 44, 80, 80)), (0, 44))
def recolor_hue(im, hue, sat_mul=1.0, mask=None):
    out = im.copy(); px = out.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0 or (mask and not mask(x, y, r, g, b)): continue
            h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
            if s < 0.12: continue
            r2, g2_, b2 = colorsys.hls_to_rgb(hue, l, min(1, s*sat_mul))
            px[x, y] = (round(r2*255), round(g2_*255), round(b2*255), a)
    return out
# roof tints (only above the eave line, y < 40) so walls stay natural wood
add('houseRed', recolor_hue(house1, 0.0, 1.5, lambda x, y, *c: y < 41))
add('houseGreen', recolor_hue(house1, 0.33, 1.1, lambda x, y, *c: y < 41))
add('lab', recolor_hue(lab, 0.6, 1.4, lambda x, y, *c: y < 41 and not (y < 20 and (16 <= x < 30 or 50 <= x < 64))))
# healing center (INN): house1 with a lilac roof
heal = recolor_hue(house1, 0.78, 1.3, lambda x, y, *c: y < 41)
add('healHall', heal)
# market stall (ACORN MARKET): orange awning, a shopkeeper behind the counter
stall = tile(18, 22, 5, 6)
def awning(x, y, r, g, b):
    h, l, s_ = colorsys.rgb_to_hls(r/255, g/255, b/255)
    return 0.5 < h < 0.7 and s_ > 0.3
stall = recolor_hue(stall, 0.07, 1.1, lambda x, y, *c: y < 66 and awning(x, y, *c))
# characters: 4 frames x 4 dirs (down,right,up,left), 16x32 each
hero = CH.crop((0, 0, 64, 128))
HAIR = [(67, 46, 39), (106, 72, 52)]; SHIRT = [(196, 60, 60), (136, 46, 46), (104, 28, 28)]; PANTS = [(101, 101, 155), (85, 134, 185)]
def swap(im, m):
    out = im.copy(); px = out.load()
    for y in range(im.height):
        for x in range(im.width):
            p = px[x, y]
            if p[:3] in m: px[x, y] = m[p[:3]] + (p[3],)
    return out
def pal(src, dst): return dict(zip(src, dst))
add('player', hero)
merchant = swap(hero, {**pal(HAIR, [(150, 90, 40), (190, 120, 60)]), **pal(SHIRT, [(240, 160, 40), (190, 110, 30), (140, 80, 20)])})
st2 = stall.copy(); st2.alpha_composite(merchant.crop((0, 0, 16, 32)), (32, 40)); st2.paste(stall.crop((0, 64, 80, 96)), (0, 64), stall.crop((0, 64, 80, 96)))
add('stall', st2)
add('nurse', swap(hero, {**pal(HAIR, [(170, 70, 120), (210, 110, 160)]), **pal(SHIRT, [(245, 245, 245), (200, 200, 210), (150, 150, 170)])}))
add('elder', swap(hero, {**pal(HAIR, [(150, 150, 160), (205, 205, 212)]), **pal(SHIRT, [(120, 96, 60), (84, 66, 40), (60, 46, 28)])}))
add('girl', swap(hero, {**pal(HAIR, [(52, 30, 20), (84, 50, 30)]), **pal(SHIRT, [(232, 112, 170), (170, 70, 120), (120, 40, 84)]), **pal(PANTS, [(200, 140, 40), (240, 180, 60)])}))
add('boy', swap(hero, {**pal(HAIR, [(30, 30, 38), (52, 52, 64)]), **pal(SHIRT, [(70, 170, 100), (40, 112, 64), (28, 80, 44)])}))
# AI art (tools/ai_slice.py -> art/ai/out/*.png): new sprites, or replacements when the name matches an atlas key
AIO = os.path.join(SRC, 'art', 'ai', 'out')
if os.path.isdir(AIO):
    for f in sorted(os.listdir(AIO)):
        if f.endswith('.png'):
            n = f[:-4]; items[:] = [it for it in items if it[0] != n]; add(n, Image.open(os.path.join(AIO, f)).convert('RGBA'))
def fx_key(im):  # v0.42: the rock FX sheet was sliced with its pink cell box: flood-fill it away from the edges
    w, h = im.size; px = im.load(); st = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]; seen = set()
    while st:
        x, y = st.pop()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h): continue
        seen.add((x, y)); p = px[x, y]
        if not (p[3] > 0 and p[2] > p[1] + 25): continue
        px[x, y] = (0, 0, 0, 0); st += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 150 and b > 120 and g < 100: px[x, y] = (0, 0, 0, 0)
    return im
# move FX frames (v0.39): art/ai/out-fx/fx_<type>_<kind><n>.png, 32x32
FXO = os.path.join(SRC, 'art', 'ai', 'out-fx')
if os.path.isdir(FXO):
    for f in sorted(os.listdir(FXO)):
        if f.endswith('.png'):
            im = Image.open(os.path.join(FXO, f)).convert('RGBA')
            add(f[:-4], fx_key(im) if f.startswith('fx_rock_') else im)
# shelf-pack
W = 256; x = y = rowh = 0; rects = {}
for n, im in sorted(items, key=lambda it: -it[1].height):
    if x + im.width > W: x = 0; y += rowh; rowh = 0
    rects[n] = [x, y, im.width, im.height]; x += im.width; rowh = max(rowh, im.height)
H = y + rowh
atlas = Image.new('RGBA', (W, H))
for n, im in items: atlas.paste(im, tuple(rects[n][:2]))
atlas.save(os.path.join(SRC, 'art', 'atlas.png'))
buf = io.BytesIO(); atlas.save(buf, 'PNG', optimize=True)
js = ('// Generated by tools/build_atlas.py from CC0 art (see CREDITS.txt). Do not edit.\n'
      'const ATLAS_SRC = "data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode() + '";\n'
      'const ATLAS = ' + json.dumps(rects) + ';\n')
open(os.path.join(SRC, 'web', 'assets.js'), 'w').write(js)
print('atlas', W, H, len(js), 'bytes')
