#!/usr/bin/env python3
"""Battle Sim launcher icons: the main game's icon with a red "VS" badge. Usage: make_icon.py <main_res> <out_res>"""
import sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
for d in sorted(os.listdir(src)):
    p = os.path.join(src, d, 'ic_launcher.png')
    if not d.startswith('mipmap') or not os.path.exists(p): continue
    im = Image.open(p).convert('RGBA'); w, h = im.size
    dr = ImageDraw.Draw(im)
    bw, bh = int(w * .62), int(h * .30); x0, y0 = w - bw - int(w * .04), h - bh - int(h * .04)
    dr.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=bh // 3, fill=(184, 50, 90, 255), outline=(21, 24, 42, 255), width=max(1, w // 48))
    # pixel "VS": 7x5 glyph grid scaled to the badge
    V = ["1...1", "1...1", ".1.1.", ".1.1.", "..1.."]; S = [".111", "1...", ".11.", "...1", "111."]
    cell = max(1, min(bh * 60 // 100 // 5, bw * 80 // 100 // 10)); gx = x0 + (bw - cell * 10) // 2; gy = y0 + (bh - cell * 5) // 2
    for r in range(5):
        for c, ch in enumerate(V[r]):
            if ch == '1': dr.rectangle([gx + c * cell, gy + r * cell, gx + c * cell + cell - 1, gy + r * cell + cell - 1], fill='white')
        for c, ch in enumerate(S[r]):
            if ch == '1': dr.rectangle([gx + (6 + c) * cell, gy + r * cell, gx + (6 + c) * cell + cell - 1, gy + r * cell + cell - 1], fill='white')
    os.makedirs(os.path.join(out, d), exist_ok=True); im.save(os.path.join(out, d, 'ic_launcher.png'))
