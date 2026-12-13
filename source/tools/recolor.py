#!/usr/bin/env python3
"""Code recolors for sprites/tiles: night, seasons, hue-shifted palette variants, exact palette swaps.
Saves image-generation money: one AI sheet -> many variants.

Usage: python3 -I tools/recolor.py <mode> <in.png|dir> <out.png|dir> [options]
  modes:  night            darker, blue-shifted, lit windows/lamps stay bright (pixels with l>0.85 and warm hue)
          dusk             warm orange evening tint
          autumn           greens -> orange/red/gold, rest untouched
          winter           greens -> frosted blue-white, desaturated
          hue  --deg N [--sat X] [--only H1-H2]   rotate hue (optionally only hues H1..H2 in degrees)
          swap --map map.json                      exact colour swap {"#rrggbb": "#rrggbb", ...}
  A dir input recolors every .png in it (e.g. art/ai/out) and writes <name><suffix>.png (--suffix, default _<mode>).
Examples:
  python3 -I tools/recolor.py autumn art/ai/out/tree.png art/ai/out/treeAutumn.png
  python3 -I tools/recolor.py hue art/ai/out/mon9F.png /tmp/mon9F_rare.png --deg 140
  python3 -I tools/recolor.py night art/ai/out art/ai/night --suffix N
"""
import sys, os, json, colorsys, argparse
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('mode', choices=['night', 'dusk', 'autumn', 'winter', 'hue', 'swap'])
ap.add_argument('src'); ap.add_argument('dst')
ap.add_argument('--deg', type=float, default=0); ap.add_argument('--sat', type=float, default=1.0)
ap.add_argument('--only', default=None, help='hue range in degrees, e.g. 60-170 (greens)')
ap.add_argument('--map', default=None); ap.add_argument('--suffix', default=None)
A = ap.parse_args()
HEX = lambda h: tuple(int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
SWAP = {HEX(k): HEX(v) for k, v in json.load(open(A.map)).items()} if A.map else {}
RNG = tuple(float(v) for v in A.only.split('-')) if A.only else None
GREEN = (55, 170)


def in_rng(hdeg, r):
    lo, hi = r
    return lo <= hdeg <= hi if lo <= hi else hdeg >= lo or hdeg <= hi


def px(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); hd = h * 360
    m = A.mode
    if m == 'swap': return SWAP.get((r, g, b), (r, g, b))
    if m == 'night':
        if l > .8 and s > .3 and (hd < 70 or hd > 330): return (r, g, b)  # lamps / lit windows
        nr, ng, nb = r * .45, g * .5, b * .75 + 30
        return (round(nr), round(ng), round(min(255, nb)))
    if m == 'dusk':
        return (round(min(255, r * .95 + 25)), round(g * .8 + 5), round(b * .7))
    if m in ('autumn', 'winter'):
        if s < .15 or not in_rng(hd, GREEN): return (r, g, b)
        if m == 'autumn':
            # spread greens over orange..red..gold by their original hue, keep lightness
            nh = (10 + (hd - GREEN[0]) / (GREEN[1] - GREEN[0]) * 35) / 360
            return tuple(round(v * 255) for v in colorsys.hls_to_rgb(nh, l * .95, min(1, s * 1.1)))
        return tuple(round(v * 255) for v in colorsys.hls_to_rgb(200 / 360, min(1, l * 1.15 + .12), s * .25))
    if m == 'hue':
        if s < .12 or (RNG and not in_rng(hd, RNG)): return (r, g, b)
        return tuple(round(v * 255) for v in colorsys.hls_to_rgb(((hd + A.deg) % 360) / 360, l, min(1, s * A.sat)))


def recolor(src, dst):
    im = Image.open(src).convert('RGBA'); p = im.load(); cache = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = p[x, y]
            if not a: continue
            k = (r, g, b)
            if k not in cache: cache[k] = px(*k)
            p[x, y] = cache[k] + (a,)
    im.save(dst)


if os.path.isdir(A.src):
    os.makedirs(A.dst, exist_ok=True); suf = A.suffix if A.suffix is not None else '_' + A.mode
    for f in sorted(os.listdir(A.src)):
        if f.endswith('.png'): recolor(os.path.join(A.src, f), os.path.join(A.dst, f[:-4] + suf + '.png'))
else:
    recolor(A.src, A.dst)
print('ok')
