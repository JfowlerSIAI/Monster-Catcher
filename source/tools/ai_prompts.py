#!/usr/bin/env python3
"""Generates the AI art prompt pack from game data, so new species/types get prompts automatically.

Usage: python3 -I tools/ai_prompts.py <source_dir>
Writes art/ai/prompts.json  (one entry per sheet: id, prompt, reference image; read by tools/ai_batch.py)
       art/ai/sheets.json   (cell layout per sheet; read by tools/ai_slice.py)
       art/ai/PROMPTS.md    (copy-paste pack for ChatGPT / Gemini app / AI Studio)
Sheets already in art/ai/raw/ are marked DONE in PROMPTS.md. Edit DONE_SPECIES / NOTES below to steer redraws.
"""
import sys, os, json
SRC = sys.argv[1]
AI = os.path.join(SRC, 'art', 'ai')
M = json.load(open(os.path.join(SRC, 'data', 'monsters.json')))
TY = json.load(open(os.path.join(SRC, 'data', 'types.json')))
SP = {s['id']: s for s in M['species']}
REF = 'raw/s1.png'  # the locked style reference (Rob's first sheet, 2026-12-13)

STYLE = (
    "Pixel-art sprite sheet for an original monster-collecting RPG in the style of 2000s handheld games (GBA era). "
    "Match the attached reference sheet exactly: same chunky pixel size, same bold dark navy 1-pixel outline around every shape, same soft 2-3 tone "
    "shading lit from the top left, same cute rounded proportions, same flat pure magenta #FF00FF background. "
    "No anti-aliasing, no gradients, no glow halos, no drop shadows or ground shadows under the subjects, no text, "
    "no labels, no numbers, no grid lines, nothing semi-transparent (draw glass, bubbles and water as solid light blue that never lets the magenta show through), no borders, no watermark. The image is an exact 4 x 4 grid of equal square "
    "cells; every subject sits centred and fully inside its own cell with a small magenta margin, nothing touches or "
    "crosses a cell edge. All designs are original creatures and must not resemble any existing franchise character."
)
# visual notes that sharpen/override the in-game description for the artist (kept short)
NOTES = {
    3: "small brown bunny whose fur is studded with round spiky green-brown BURRS (seed pods). NO flowers on it yet.",
    4: "evolved BURRBIT: taller lean hare, a crown of purple thistle blooms between its long ears, a few burrs left on its legs.",
    10: "a CLAM, not a crab or snail: two-part hinged shell made of packed peach and white coquina shell fragments, "
        "shell slightly open showing two eyes peeking out, tiny clam foot, no legs.",
    11: "evolved COQUILL: bigger clam whose shell has grown upward into a stone ARCH (like a little rock bridge) of grey stone and coquina.",
    12: "grumpy round grey boulder creature with a blowhole on top puffing a small spray of sea water, stubby rock feet.",
    15: "small glowing pink krill/shrimp creature, solid pink body, yellow bioluminescent spots, long feelers.",
    2: "evolved MOSSLING, clearly different silhouette: a TALLER upright body standing on two short legs, two long curling vine arms, the head sprout grown into a curling vine with leaves. About 1.5x Mossling's height.",
    15: "REDRAW: small pink krill creature that clearly GLOWS: bright yellow bioluminescent spots and a yellow-white glow on its feelers, cute face, solid (not see-through) body.",
    24: "a floating blue sail-shaped jellyfish creature (a gas float with a crest like a sail) trailing short stinging tentacles, cute face on the float.",
    25: "a big gentle round grey-blue sea cow creature with flippers, a whiskered snout and a soft pink flower-like mark (Fairy).",
    26: "a small playful grey dolphin-like creature with a rounded forehead.",
    30: "a small oval comb-jelly creature with rainbow-striped comb rows down its body, drawn as solid light blue, cute face.",
    31: "a cluster of tiny glowing blue plankton specks forming one cloud-shaped creature with a single face, drawn as one connected blob.",
    33: "a small round unripe green-orange citrus fruit creature with a leaf on top and little feet.",
    34: "evolved RINDLET: a small old grove-tree spirit with a citrus-tree crown bearing oranges and white blossoms, gentle face.",
    9: "night moth: dark purple body and wings with glowing yellow spots.",
}


def hexes(s):
    p = s.get('palette') or {'g': '#9be35a', 'G': '#4f9e2f', 'f': '#7fd0a0', 'c': '#ff94ad'}
    return ', '.join(v for k, v in p.items() if k not in ('k', 'w'))


def evo_note(s):
    pre = [o for o in SP.values() if (o.get('evolve') or {}).get('to') == s['id']]
    if pre: return f" It is the evolved form of {pre[0]['name'].title()}: same colours and features, larger and more mature."
    if s.get('evolve'): return " First stage: small and simple."
    return ""


def mon_line(s):
    look = NOTES.get(s['id'], s['desc'])
    return (f"{s['name'].title()} ({'/'.join(s['types'])} type): {look}{evo_note(s)} "
            f"Main colours: {hexes(s)}.")


sheets, prompts = [], []
# species whose see-through parts came out magenta-tinted: slicer re-tints them cyan (Dewmite's dew bubble)
GLASS = {8, 12, 24, 30, 31}
# ---- monster sheets: 4 species per sheet, one per row; cols = front, back, night front (unused: night is a code recolor), 32px icon.
# Layout matches the style-lock sheet s1 Rob made (2026-12-13). s1 Coquill row (hermit crab) is off-spec -> redrawn on s4.
MSHEETS = {'s1': [1, 3, 9, None], 's2': [2, 4, 5, 6], 's3': [7, 8, 11, 12], 's4': [10, 13, 14, 15], 's5': [2, 3, 16, 17],
          's6': [18, 19, 20, 21], 's7': [22, 23, 24, 25], 's8': [26, 27, 28, 29], 's9': [30, 31, 32, 35], 's10': [33, 34, 15, None]}  # s5 = redraws (Mossvine too close to Mossling; Burrbit had Thistlehare's flowers)
LAYOUT = ("Layout: one creature per row. Column 1 = FRONT view (facing the viewer). Column 2 = BACK view (seen from behind). "
          "Column 3 = the front view again in cool night-time colours. Column 4 = a small simplified icon of the creature "
          "(about a third of the cell). Same creature, same proportions and colours across its row.")
for sid, ids in MSHEETS.items():
    sh = {'id': sid, 'kind': 'monsters', 'grid': [4, 4],
          'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    lines = []
    for r, mid in enumerate(ids):
        if mid is None: continue
        s_ = SP[mid]; f = .9 if s_.get('evolve') else 1; gl = mid in GLASS
        sh['cells'] += [{'row': r, 'col': 0, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl},
                        {'row': r, 'col': 1, 'name': f'mon{mid}B', 'group': f'mon{mid}', 'fill': f, 'glass': gl},
                        {'row': r, 'col': 3, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl}]
        lines.append(f"Row {r + 1}: {mon_line(s_)}")
    sheets.append(sh)
    empty = [str(r + 1) for r, i in enumerate(ids) if i is None]
    lay = LAYOUT + (f" Leave row(s) {', '.join(empty)} empty (plain magenta)." if empty and sid != 's1' else "")
    if sid != 's1': prompts.append({'id': sid, 'ref': REF, 'prompt': STYLE + "\n\n" + lay + "\n\n" + "\n".join(lines)})
missing = set(SP) - {i for v in MSHEETS.values() for i in v if i}
if missing: print('WARNING: species with no sheet yet:', sorted(missing), '-> add them to MSHEETS')

# ---- tiles: hybrid. ArMM1998 CC0 ground stays; AI replaces key objects. Names = atlas keys / tile ids the build uses.
TILES = [  # (name, size, key, description)
    ('tree', [32, 32], True, 'a round leafy broadleaf tree seen from the front-top, 2x2 tiles big, trunk at the bottom'),
    ('bush', [16, 16], True, 'a small round dark-green bush'),
    ('palm', [16, 16], True, 'a low saw palmetto: dark green fan-shaped fronds'),
    ('rock', [16, 16], True, 'a grey beach boulder'),
    ('sign', [16, 16], True, 'a small wooden signpost with a blank board'),
    ('sack', [16, 16], True, 'a small brown cloth item sack tied at the top'),
    ('flower0', [16, 16], True, 'a cluster of small yellow and white wildflowers'),
    ('flower1', [16, 16], True, 'the same wildflower cluster swaying slightly to the right (animation frame 2)'),
    ('tall', [16, 16], False, 'tall wild grass filling the whole cell edge to edge, seamless, no magenta'),
    ('grass', [16, 16], False, 'short lawn grass filling the whole cell edge to edge, seamless, no magenta'),
    ('sand', [16, 16], False, 'pale beach sand filling the whole cell edge to edge, seamless, no magenta'),
    ('water0', [16, 16], False, 'shallow blue sea water filling the whole cell edge to edge, seamless, no magenta'),
    ('fenceM', [16, 16], True, 'a straight horizontal wooden picket fence section reaching both side edges'),
    ('fenceV', [16, 16], True, 'a vertical wooden fence section seen from above, reaching top and bottom edges'),
    ('ledge', [16, 16], False, 'a grassy one-way ledge: grass on top, a short shaded dirt drop on the bottom third, filling the cell'),
    ('boat', [32, 32], True, 'a small wooden rowboat seen from above, beached'),
]
BUILD = [
    ('lighthouse', [48, 80], 'a red and white striped coastal lighthouse with a yellow lamp room and a wooden door'),
    ('healHall', [80, 80], 'an inn / healing centre: teal tiled roof, cream plaster walls, a gold hanging sign with a moon symbol, lanterns by the door'),
    ('gymRock', [80, 80], 'a sturdy stone gym hall built of coquina rock, a shell crest above the big double door'),
    ('houseRed', [80, 80], 'a cosy small house with a red roof, wooden walls, one door and two windows'),
]
ts = {'id': 't01-route1', 'kind': 'tiles', 'grid': [4, 4], 'defaults': {'colors': 12}, 'cells': []}
tl = []
for i, (n, size, key, d) in enumerate(TILES):
    ts['cells'].append({'row': i // 4, 'col': i % 4, 'name': n, 'size': size, 'key': key, 'fill': 1.0 if size[0] > 16 else .95})
    tl.append(f"Cell {i + 1} (row {i // 4 + 1}, column {i % 4 + 1}): {d}.")
sheets.append(ts)
TSTYLE = STYLE.replace('original monster-collecting RPG', 'original monster-collecting RPG (overworld tiles, top-down 3/4 view like classic handheld RPG towns)') \
    .replace('All designs are original creatures and must not resemble any existing franchise character.', 'Original designs only.')
prompts.append({'id': 't01-route1', 'ref': REF, 'prompt': TSTYLE + "\n\nOverworld tiles for a sunny Florida-like coastal trail. Number the cells left to right, top to bottom (do not draw the numbers):\n" + "\n".join(tl)})
bs = {'id': 't02-buildings', 'kind': 'tiles', 'grid': [2, 2], 'defaults': {'colors': 16}, 'cells': []}
bl = []
for i, (n, size, d) in enumerate(BUILD):
    bs['cells'].append({'row': i // 2, 'col': i % 2, 'name': n, 'size': size})
    bl.append(f"Cell {i + 1}: {d}. Front-facing, door at the bottom centre.")
sheets.append(bs)
prompts.append({'id': 't02-buildings', 'ref': REF, 'prompt': TSTYLE.replace('4 x 4 grid', '2 x 2 grid') + "\n\nBuildings for a Florida-like seaside town, top-down 3/4 view (roof and front wall visible):\n" + "\n".join(bl)})

# ---- move effects: one sheet per type; rows = 4 effects, columns = 4 animation frames (32x32 each)
FX = {
    'Normal': 'white impact stars and speed lines', 'Fire': 'flames, embers and fireballs', 'Water': 'water jets, bubbles and splashes',
    'Grass': 'leaves, vines and seeds', 'Electric': 'yellow lightning bolts and sparks', 'Ice': 'ice shards, snowflakes and frost',
    'Fighting': 'fists, kicks and impact bursts', 'Poison': 'purple bubbling sludge, droplets and toxic clouds', 'Ground': 'dirt clods, sand and cracking earth',
    'Flying': 'wind gusts, feathers and air slashes', 'Psychic': 'pink rings, waves and mind sparkles', 'Bug': 'tiny stingers, silk threads and swarming specks',
    'Rock': 'tumbling stones and rock shards', 'Ghost': 'purple wisps, spectral flames and shadow hands', 'Dragon': 'violet draconic energy and claw slashes',
    'Dark': 'black-purple shadow slashes and dark orbs', 'Steel': 'silver metal shards, gears and glints', 'Fairy': 'pink hearts, sparkles and moon glimmers',
}
ROWS_FX = ['a physical HIT burst on impact', 'a flying PROJECTILE moving left to right', 'a status AURA rising around a target', 'a big FIELD BLAST filling the cell']
for t in TY['types']:
    sid = f"fx-{t.lower()}"
    sh = {'id': sid, 'kind': 'fx', 'grid': [4, 4], 'defaults': {'size': [32, 32], 'colors': 8, 'anchor': 'center', 'speck': 0.0, 'fill': 1.0}, 'cells': []}
    for r, kind in enumerate(['hit', 'shot', 'aura', 'blast']):
        for c in range(4):
            sh['cells'].append({'row': r, 'col': c, 'name': f'fx_{t.lower()}_{kind}{c}', 'group': f'fx_{t.lower()}_{kind}'})
    sheets.append(sh)
    rows = "\n".join(f"Row {r + 1}: {d}, 4 animation frames left to right (start small, peak in frame 3, fade/break up in frame 4)." for r, d in enumerate(ROWS_FX))
    prompts.append({'id': sid, 'ref': REF, 'prompt': STYLE.replace('All designs are original creatures and must not resemble any existing franchise character.', '')
                    + f"\n\nBattle move effects for the {t.upper()} type (main colour {TY['colors'][t]}): {FX.get(t, t)}. No creatures, effects only.\n" + rows})

json.dump({'outline': '#1b1b2a', 'sheets': sheets}, open(os.path.join(AI, 'sheets.json'), 'w'), indent=1)
json.dump({'style': STYLE, 'prompts': prompts}, open(os.path.join(AI, 'prompts.json'), 'w'), indent=1)
have = {os.path.splitext(f)[0] for f in os.listdir(os.path.join(AI, 'raw'))} if os.path.isdir(os.path.join(AI, 'raw')) else set()
md = ["# AI art prompt pack (generated by tools/ai_prompts.py, do not hand-edit)", "",
      "How: open ChatGPT (or Gemini app / AI Studio), attach `art/ai/raw/s1.png` as the reference, paste one prompt, "
      "generate a square image (1024+ px), and upload the result named as the sheet id (e.g. `s2.png`). "
      "Then `python3 -I tools/ai_slice.py .` slices it. Regenerate a sheet rather than editing it.", ""]
for p in prompts:
    md += [f"## {p['id']}" + ("  (DONE)" if p['id'] in have else ""), "", "```", p['prompt'], "```", ""]
open(os.path.join(AI, 'PROMPTS.md'), 'w').write("\n".join(md))
print(len(prompts), 'prompts,', len(sheets), 'sheets')
