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
    "Match the art style of the attached example exactly: same chunky pixel size, same bold dark navy 1-pixel outline around every shape, same soft 2-3 tone "
    "shading lit from the top left, same rounded proportions, same flat pure magenta #FF00FF background. "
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
    15: "REDRAW: a tiny pink KRILL (shrimp-like crustacean with a curled segmented tail, many small legs, two long feelers), NOT a bunny, NO fire; small pink krill creature that clearly GLOWS: bright yellow bioluminescent spots and a yellow-white glow on its feelers, cute face, solid (not see-through) body.",
    21: "evolved SHELLHATCH: a big sea-turtle-like creature with a FACE clearly visible (head out of the shell, looking at the viewer), sandy shell crusted with barnacles.",
    69: "a small road-sign creature: the sign board is its face with two eyes and a mouth, a post body and two stubby legs, orange traffic-barrel feet.",
    70: "a signpost creature with three arrow boards pointing different ways; a sly face on the post; stubby legs.",
    76: "a small sandy-brown burrowing OWL on long legs (NO fire), bobbing head.",
    98: "a young alligator, whole body visible, standing on its own (NO water, NO ground), striped dark green.",
    91: "an evolved boxing monkey with wrapped fists and a scrappy grin-less fighting face.",
    108: "a WOODPECKER bird (not a bug): black-and-white body, red crest, strong chisel beak, a leaf-green wing patch.",
    112: "a tall longleaf PINE tree creature with a face on its trunk; its needle tips glow like little candle flames.",
    145: "a small round blob of white sea foam with a face, a few bubbles; solid white, not see-through.",
    146: "the ghost of a drowned sailor: pale blue-grey solid body, tattered coat and sailor hat, hollow glowing eyes.",
    163: "an old porch lantern creature: a face (two eyes, mouth) inside its glass, little metal legs, warm glow.",
    24: "a floating blue sail-shaped jellyfish creature (a gas float with a crest like a sail) trailing short stinging tentacles, cute face on the float.",
    29: "a PELICAN-like water bird: long bill with a big stretchy throat pouch, white and grey feathers, wings folded.",
    25: "a MANATEE / sea cow: big gentle round grey-blue body, paddle flippers, flat round tail, whiskered snout (NOT a duck or platypus bill), a soft pink flower-like mark on its back.",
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
    look = s.get('look') or NOTES.get(s['id'], s['desc'])
    return (f"{s['name'].title()} ({'/'.join(s['types'])} type): {look}{evo_note(s)} "
            f"Main colours: {hexes(s)}.")


sheets, prompts = [], []
# species whose see-through parts came out magenta-tinted: slicer re-tints them cyan (Dewmite's dew bubble)
GLASS = {8, 12, 24, 30, 31}
# ---- monster sheets: 4 species per sheet, one per row; cols = front, back, night front (unused: night is a code recolor), 32px icon.
# Layout matches the style-lock sheet s1 Rob made (2026-12-13). s1 Coquill row (hermit crab) is off-spec -> redrawn on s4.
# Done sheets (old layout: 1 species/row; cols front, back, night (unused), icon). Cells listed = what is kept.
# s1-s4: ChatGPT/Gemini app. s5: first Nano Banana run (OpenRouter) - it copied the reference, so only some cells are usable.
DONE = {'s1': [(1, 0), (9, 2)], 's2': [(2, 0), (4, 1), (5, 2), (6, 3)], 's3': [(7, 0), (8, 1), (11, 2), (12, 3)],
        's4': [(10, 0), (13, 1), (14, 2), (15, 3)]}
S5 = [('mon2F', 0, 0, 48, 2), ('mon2B', 0, 1, 48, 2), ('mon2I', 0, 0, 16, 2), ('mon16F', 2, 0, 48, 16), ('mon16I', 2, 0, 16, 16)]
for sid, rows in DONE.items():
    sh = {'id': sid, 'kind': 'monsters', 'grid': [4, 4], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    for mid, r in rows:
        f = .9 if SP[mid].get('evolve') else 1; gl = mid in GLASS
        sh['cells'] += [{'row': r, 'col': 0, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl},
                        {'row': r, 'col': 1, 'name': f'mon{mid}B', 'group': f'mon{mid}', 'fill': f, 'glass': gl},
                        {'row': r, 'col': 3, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl}]
    sheets.append(sh)
sheets.append({'id': 's5', 'kind': 'monsters', 'grid': [4, 4], 'defaults': {'colors': 16, 'anchor': 'bottom'},
               'cells': [{'row': r, 'col': c, 'name': n, 'size': [z, z], 'colors': 16 if z > 16 else 10, 'group': f'mon{g}' if z > 16 else n} for n, r, c, z, g in S5]})
# m01 (kit v3, Nano Banana, front/back rows): fronts good, backs mostly failed (faces / copies). Keep fronts + Duneback back only.
M01 = [('mon3F', 0, 0, 3), ('mon16F', 1, 0, 16), ('mon17F', 1, 2, 17), ('mon18F', 2, 0, 18), ('mon19F', 2, 2, 19), ('mon20F', 3, 0, 20)]
c_ = []
for n, r, c, g in M01:
    f = .9 if SP[g].get('evolve') else 1
    c_ += [{'row': r, 'col': c, 'name': n, 'size': [48, 48], 'group': f'mon{g}', 'fill': f}, {'row': r, 'col': c, 'name': f'mon{g}I', 'size': [16, 16], 'colors': 10}]
sheets.append({'id': 'm01', 'kind': 'monsters', 'grid': [4, 4], 'defaults': {'colors': 16, 'anchor': 'bottom'}, 'cells': c_})
# species whose art is final; everything else goes on new sheets. Remove an id to queue a redraw.
APPROVED = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19, 20}
# Kit v4 (2026-12-13): FRONTS ONLY, 16 species per sheet (backs failed twice: Nano Banana repeats the front).
# No mon<id>B -> the game shows the player's monster as the mirrored front. Icons are downscaled from the front.
# Reference = raw/style-fronts.png (4 fronts: Thornet, Glimmoth, Puffstone, Fluffinch), style example only.
REF2 = 'raw/style-fronts.png'
LAYOUT2 = ("The attached image shows four example creatures. Use it ONLY for art style, outline, shading and scale; "
           "do NOT copy or redraw those creatures.\nMake a 4 x 4 grid of 16 cells, numbered left to right, top to bottom (do not draw numbers). "
           "Each cell holds ONE different NEW creature from the list below, in FRONT view (facing the viewer, face visible, standing or "
           "hovering in a relaxed battle-ready pose). Every creature must match its own description and look clearly different from "
           "the others; evolved forms are visibly bigger and more developed than their earlier stage.")
# f01-f10 (kit v4, 4x4, names in prompt): order drifted, frames/labels/scenery on f02-f05. Only cells checked by eye are kept:
# ACCEPT[sheet] = {cell (1-based, as drawn): species id}. f02-f05 rejected whole (frames, labels, pink bg, ground patches).
ACCEPT = {'f01': {1: 15, 2: 21, 3: 22, 4: 23, 5: 24, 7: 26, 8: 27, 9: 28, 10: 30, 11: 33, 12: 31, 13: 32, 14: 34, 16: 35},
          'f06': {3: 102, 4: 103, 8: 107, 13: 113, 14: 114, 15: 115},
          'f07': {3: 118, 4: 119, 5: 120, 7: 124, 8: 125, 10: 127, 12: 128, 13: 130, 16: 131},
          # f02/f05/f09 had frames + labels: the slicer drops frame and label blobs
          'f02': {1: 36, 2: 37, 3: 38, 4: 39, 5: 44, 6: 41, 7: 42, 8: 43, 9: 46, 11: 47, 13: 48, 14: 50, 15: 51},
          'f05': {1: 84, 2: 85, 5: 88, 6: 89, 9: 92, 10: 93, 14: 97, 16: 99},  # 86/87/94 lost to grid lines
          'f08': {1: 132, 2: 133, 3: 134, 4: 135, 5: 136, 6: 137, 7: 138, 8: 139, 9: 140, 13: 143, 14: 144, 15: 149},
          'f09': {1: 147, 2: 148, 3: 150, 6: 154, 9: 156, 10: 159, 11: 160, 12: 157, 13: 158, 14: 161, 15: 162},
          'f10': {2: 165, 5: 168, 10: 170, 12: 175, 14: 173, 15: 174}}
for sid, acc in ACCEPT.items():
    sh = {'id': sid, 'kind': 'monsters', 'grid': [4, 4], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    for cell, mid in acc.items():
        r, c = divmod(cell - 1, 4); f = .9 if SP[mid].get('evolve') else 1; gl = mid in GLASS
        sh['cells'] += [{'row': r, 'col': c, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl},
                        {'row': r, 'col': c, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl}]
    sheets.append(sh)
DONE_IDS = APPROVED | {m for acc in ACCEPT.values() for m in acc.values()}

# Kit v5 (2026-12-14): 3 x 3 grid, 9 per sheet; NO names or type labels in the prompt (the model wrote them on the image);
# types become theme words; every creature needs a face; explicit ban on frames, text, ground and scenery.
THEME = {'Normal': 'everyday animal', 'Fire': 'fire', 'Water': 'water', 'Grass': 'plant', 'Electric': 'electric', 'Ice': 'ice',
         'Fighting': 'martial-arts', 'Poison': 'poison', 'Ground': 'earth', 'Flying': 'sky', 'Psychic': 'psychic', 'Bug': 'bug',
         'Rock': 'rock', 'Ghost': 'ghostly', 'Dragon': 'dragon', 'Dark': 'shadowy', 'Steel': 'metal-plated', 'Fairy': 'fairy'}
LAYOUT3 = ("The attached image shows example creatures: use it ONLY for art style, outline, shading and scale; do NOT copy them.\n"
           "Make a 3 x 3 grid of 9 equal square cells, read left to right, top to bottom. Each cell holds exactly ONE creature, "
           "in the same order as the list below, front view, facing the viewer. EVERY creature, even plant-, object- or "
           "shell-based ones, has a face with two clear eyes. Faces are NOT all cute or smiling: give each creature the expression "
           "named in its line (neutral, wary, fierce, sleepy, grumpy, proud, eerie...). No default smiles, no blush marks or rosy cheeks. "
           "These are MONSTERS, not real animals: each one needs clearly fantastical features (unnatural colour patterns, "
           "elemental parts, extra horns, crests, glowing markings, odd proportions) so none looks like a plain real-world animal. "
           "Metal / steel creatures are living creatures with metal plating or armour grown into their bodies, never ordinary objects "
           "like signs, machines or furniture. Creatures float on the background: no ground, no water "
           "surface, no grass, no rocks, no nests, no props, no scenery, no effects around them. Nothing held, worn or floating: no tools, weapons, hats, bubbles, hearts or objects; every feature grows from the body. Do NOT draw frames, boxes, "
           "cell borders, grid lines, text, names, labels or numbers anywhere. The background is one flat pure magenta "
           "#FF00FF (255,0,255) everywhere, not pink.")


def expr(s_):
    """a fitting, varied facial expression (Rob 12-14: too many smiley faces)."""
    t = set(s_['types']); d = s_['desc'].lower(); evo = s_.get('stage', 0) > 0
    if t & {'Ghost'}: return 'eerie, hollow-eyed'
    if t & {'Dragon', 'Fighting'} or any(w in d for w in ('fight', 'brawl', 'bold', 'raid', 'hunt', 'bite', 'jaw')): return 'fierce'
    if t & {'Dark', 'Poison'}: return 'sly, narrow-eyed' if not evo else 'menacing'
    if any(w in d for w in ('shy', 'hides', 'vanish', 'still', 'warn')): return 'wary'
    if any(w in d for w in ('gentle', 'calm', 'graze', 'old', 'ancient', 'spirit')): return 'calm, half-lidded'
    if any(w in d for w in ('grump', 'tough', 'hard', 'armor', 'shell')): return 'grumpy'
    if any(w in d for w in ('play', 'curious', 'noisy', 'chirp', 'bounce')): return 'curious, open-mouthed'
    return ['neutral', 'alert', 'proud', 'sleepy', 'determined'][s_['id'] % 5] if not evo else ['proud', 'stern', 'determined'][s_['id'] % 3]


def desc3(s_):
    pre = [o for o in SP.values() if (o.get('evolve') or {}).get('to') == s_['id']]
    look = (LOOKX.get(s_['id']) or s_.get('look') or NOTES.get(s_['id'], s_['desc'])).strip()
    look += '' if look.endswith('.') else '.'
    evo = " Evolved form of the creature in the previous cell: same colours, clearly bigger and more developed." if pre and pre[0]['id'] in _cur else ""
    theme = ' and '.join(THEME[t] for t in s_['types'])
    mood = (' ' + MOOD[s_['id']]) if s_['id'] in MOOD and s_['id'] not in LOOKX else ''
    return f"{theme} themed creature, {expr(s_)} expression. {look}{mood}{evo} Main colours: {hexes(s_)}."


_lines = {}
for _s in M['species']:
    if _s['id'] not in DONE_IDS: _lines.setdefault(_s['line'], []).append(_s['id'])
_bins = []
for _l in sorted(_lines.values(), key=min):
    _l = sorted(_l, key=lambda i: (SP[i]['stage'], i))
    for _b in _bins:
        if len(_b) + len(_l) <= 9: _b.extend(_l); break
    else: _bins.append(list(_l))
# Rounds of 3x3 sheets: g (kit v5), h (redos after g). Each round's layout is frozen once made; a round's sheets that came
# back are sliced only for the cells in GACCEPT (cell number as drawn -> species id); the rest go to the next round.
GACCEPT = {
    'g01': {i + 1: m for i, m in enumerate([25, 29, 40, 45, 49, 52, 53, 54, 55])},
    'g02': {i + 1: m for i, m in enumerate([56, 57, 58, 59, 60, 61, 62, 63, 79])},
    'g03': {1: 64, 2: 65, 3: 66, 4: 67, 5: 68, 7: 71, 8: 72},
    'g04': {1: 73, 2: 74, 3: 75, 4: 77, 5: 78, 7: 80, 8: 81},
    'g05': {1: 82, 2: 83, 3: 90, 4: 95, 5: 96, 6: 100, 7: 101, 9: 104},
    'g06': {1: 105, 2: 106, 4: 109, 5: 110, 6: 111, 8: 116, 9: 117},
    'g07': {1: 121, 2: 122, 3: 123, 4: 126, 5: 129, 6: 141, 7: 142},
    'g08': {1: 151, 2: 152, 3: 153, 4: 155, 6: 164, 7: 166, 8: 167, 9: 169},
    'g09': {1: 171},
    'h02': {1: 112, 2: 145, 3: 146, 4: 163},  # Springwyrm not drawn; Porchglow drawn under Candlepine
}
CELLOPT = {('rd03', 22): {'holes': 110, 'nodefringe': True, 'outline': True}}  # per-cell slicer options (Rob 12-14: Paleclaw pink pockets, faded claw)
REGION = {('rx08', 136): [.032, .033, .345, .342], ('rx05', 159): [.02, .36, .33, .66], ('rx05', 164): [.68, .35, .985, .66], ('h02', 112): [0, 0, .34, .462], ('h02', 163): [.05, .449, .29, .7]}
DROPHUE = {('h02', 163): [55, 170]}  # tree stacked on lantern
# Redesign redraw (build thread 12-14, Rob: no plain real animals; Steel = metal-plated creatures, not objects).
# Art briefs come from monsters.json `look`. Priority lines first. Old art stays until the redraw comes back.
_RD = '5 6 13 14 20 21 22 25 26 27 29 35 36 37 40 41 44-51 54-76 80-87 90 91 92 95-99 102 103 104 107-110 113 114 115 118-144 147-156 159 160 163 164 167 170 171 173 175 172'
REDRAW = []
for t in _RD.split():
    a, _, b = t.partition('-'); REDRAW += range(int(a), int(b or a) + 1)
REDRAW_FIRST = [97, 98, 99, 69, 70, 122, 123, 147, 148, 150, 151, 152, 153, 154, 155, 156, 163, 164]
RDACCEPT = {  # sheet -> {cell as drawn: id} once checked by eye; default = all cells as listed
    'rd01': {1: 69, 6: 122, 8: 123, 9: 148},  # 2 = copy of Signit, 3-5 gators too friendly (Rob), 7 = copy of 6, no Coinclaw
    'rd02': {1: 150, 3: 152, 4: 153, 5: 154, 6: 155, 7: 156},
    'rd03': {1: 5, 2: 6, 3: 13, 5: 20, 6: 21, 7: 22, 8: 25, 9: 29},
    'rd04': {2: 27, 3: 35, 4: 36, 5: 37, 7: 41, 8: 44, 9: 45},
    'rd05': {3: 48, 4: 49, 5: 50, 6: 51, 7: 54, 8: 55, 9: 92},
    'rd06': {1: 56, 2: 57, 3: 58, 4: 59, 5: 60, 6: 61, 7: 62, 8: 63, 9: 104},
    'rd07': {2: 65, 7: 72, 8: 73},
    'rd08': {1: 75, 2: 76, 3: 80, 4: 81, 5: 82, 6: 83, 7: 84, 8: 85, 9: 113},
    'rd09': {2: 87, 5: 95, 6: 96, 7: 102, 8: 103},
    'rd10': {1: 107, 2: 108, 3: 109, 4: 110, 5: 114, 6: 115},
    'rd11': {1: 120, 2: 121, 5: 127, 8: 131},
    'rd12': {1: 132, 2: 133, 3: 134, 6: 137, 7: 138, 8: 139, 9: 149},
    'rd13': {6: 160, 7: 167, 8: 170, 9: 171},
    'rd14': {1: 172, 3: 175, 5: 173},  # Springwyrm tail drawn in cell 4 (dropped)
    'ra10': {4: 178, 5: 179, 6: 180, 7: 181, 8: 182},  # 1 Fortwarden had floating keys; 2-3 drew cats, not Stormcrest/Thornbuck
    'rx01': {1: 70, 2: 97, 3: 98, 7: 99, 5: 147},
    'rx02': {1: 14, 3: 40, 6: 64, 8: 67},
    'rx03': {2: 74},
    'rx04': {2: 128, 3: 129, 5: 135, 7: 140},
    'rx05': {1: 143, 2: 144, 4: 159, 5: 163, 6: 164},
}
# Failed twice (12-14): plain-animal ones keep their current art, no more redraws.
GIVEUP = set()  # 12-14: build thread reworked the 10 twice-failed concepts (look field) -> redrawn in rx07+
# Failed twice with props: concept rewritten so the prop idea is a body feature (overrides monsters.json `look`).
LOOKX = {
    174: 'ghostly owl-like warden creature with a hood of dark feathers, a lantern-glow shining from inside its chest, notched tail feathers, hollow glowing eyes, wings folded around its body like a cloak; NOT a human; no keys, no lantern object, no props',
    178: 'massive clam-turtle creature whose coquina shell has grown into stacked shell-stone arches, stubby stone legs, a broad face with heavy-lidded eyes peering from the central arch, a barnacle crown. A living creature, NOT a building',
    # ra09 (coordinator's hand prompt, 12-14): Seancat redraw, top-left; Liminyx (Seankit final) top-middle once it has an id.
    160: 'lithe young spirit cat, clearly the grown-up form of a kitten with a third-eye gem: the violet third-eye gem now larger on its brow, twin tails each tipped with a small candle flame, its paws and tail tips fading into pale wisps, faint glowing sigil markings on its flanks, sitting very still',
    # Cascadon: match the reworked Riverlash (rx07, not an otter); no grin (Rob: no default smiles).
    180: 'towering upright water brawler with a sleek blue-grey body, a wave-crest mane of falling white water, chest and forearms armoured in river-stone plates, fists wrapped in swirling water, a tail ending in a crashing wave, stern fierce eyes; NOT a realistic otter',
    # Gladewyrm line redo (Rob 12-14): ambush predator hidden in tea-dark swamp water (Dark) -> the glades' ancient dragon-king (Dragon).
    97: 'small dragon-gator hatchling lurking low, dark tea-brown scales like swamp water with drifting shadow stripes, glowing marsh-green eyes, a row of sawgrass-blade spines, stubby nub horns, ambush crouch, tiny bared fangs',
    98: 'young dragon-gator ambush predator: long low body of dark tea-brown scales fading into living shadow along its belly and tail like murky water, bark-ridged back with sawgrass spines, swept-back horns, narrowed glowing green eyes, jaws parted showing fangs',
    99: 'ancient dragon-king of the glades: massive crocodilian dragon with a crown of curved horns, leathery wings folded along its back, a mane of sawgrass blades, dark scales split by glowing green rune-like seams, shadow pouring from its jaws, rearing on powerful legs, rows of fangs; regal and terrifying',
    124: 'bright green parrot chick with a big puffed-out throat sac that glows soft cream, short ruffled crest feathers, curious eyes',
    125: 'large parrot with a huge flared ruff of feathers around its head like a frilled lizard, mirror-sheen wing feathers, multicolour crest',
    126: 'small mole-crab with a smooth flat oval shell with one fin ridge down its middle, digging claws, feathery antennae',
    142: 'dark seabird with a big red balloon-like throat pouch, ragged black wings with holes like torn sails, a hooked beak, a white mask-shaped marking on its face feathers',
    66: 'huge ancient tortoise with head and legs, its shell a mossy grassy mound with wildflowers growing in it, a long moss beard; the shell is one smooth unbroken mound',
    68: 'large beetle-like bug with a rounded red-and-black shell, glowing red joints, acid-green drips from its mandibles',
    151: 'tall praying-mantis insect with a green-grey exoskeleton, riveted steel plates grown over its forelimbs, glowing blue coil-like joints, fierce insect face with mandibles',
    86: 'pale cricket with long curved bow-shaped hind legs and two thin antennae with tiny forked tips',
    141: 'large spiral conch snail with a crown of tall spikes on its shell, a glowing pink shell opening, stern eyes on stalks',
}
# Extra art direction appended to a species' brief (Rob 12-14: Gladewyrm looked happy, not dangerous).
MOOD = {
    97: 'Small but hostile: crouched, glaring narrowed eyes, tiny bared teeth, NO smile.',
    98: 'Menacing ambush predator: low predatory stance, narrowed glowing eyes, bared teeth, NO smile, dangerous not cute.',
    99: 'Terrifying apex dragon: low predatory stance, narrowed glowing eyes, jaws open showing rows of bared fangs, NO smile, dangerous not cute, much bigger and more draconic than the previous cell.',
    70: 'Evolved form of a small orange-and-white plated lizard: longer, leaner and darker, purple-black shadow stripes over the plates, three crest plates fanning out like arrows, sly narrowed eyes.',
    147: 'Small hermit crab peeking from a shell made of stacked gold coins.',
    14: "Much bigger adult with a clearly different silhouette from a chick.",
    26: "No blush, no smile; Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    40: "Shell is a clear blue water whirlpool with NO orbs or bumps.",
    46: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    47: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    64: "Tiny, NO holes in its shell.",
    66: "Clearly a tortoise with head, legs and shell (the shell top is a grassy hill); NOT a house, box or block.",
    67: "No floating hearts.",
    68: "One single creature body made of fused bugs, NOT a heart-shaped pile; no floating hearts.",
    71: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions. No rope.",
    74: "No weapon, stick or held object.",
    86: "Its legs are bow-shaped; it holds nothing.",
    90: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    91: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    126: "Its own shell is shaped like a surfboard; nothing under it.",
    118: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    119: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    130: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    124: "The crest is feathers shaped like a speech bubble growing from its head; no floating bubble.",
    125: "Crest feathers flare in a cone; no megaphone or object.",
    128: "No gears or clockwork.",
    129: "A butterfly, NOT a bird.",
    142: "No hat, no bones, no props.",
    135: "A raccoon-like beast, NOT a bird.",
    136: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    140: "Small conch snail, clearly different from the next cell.",
    143: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    144: "Push it far from the real animal: unnatural colours, elemental body parts, odd proportions.",
    159: "Purple psionic glow, NO flames.",
    151: "Living insect body with grown metal plating, NOT a robot or mech.",
    163: "Clear face with two hollow glowing eyes.",
    164: "An animal with head, face and four legs; only its round mouth looks like a cannon bore.",
}
_prev = set(DONE_IDS) | set(REDRAW); _all_bins = []
for rnd in ('g', 'h', 'i'):
    _lines = {}
    for _s in M['species']:
        if _s['id'] not in _prev: _lines.setdefault(_s['line'], []).append(_s['id'])
    _bins = []
    for _l in sorted(_lines.values(), key=min):
        _l = sorted(_l, key=lambda i: (SP[i]['stage'], i))
        for _b in _bins:
            if len(_b) + len(_l) <= 9: _b.extend(_l); break
        else: _bins.append(list(_l))
    _LAY = os.path.join(AI, f'layout-{rnd}.json')  # frozen once Rob has the prompts
    if os.path.exists(_LAY): _bins = [v for k, v in sorted(json.load(open(_LAY)).items())]
    elif _bins: json.dump({f'{rnd}{n + 1:02d}': b for n, b in enumerate(_bins)}, open(_LAY, 'w'))
    if not _bins: break
    _all_bins += _bins; _back = False
    for n_, ids in enumerate(_bins):
        sid = f'{rnd}{n_ + 1:02d}'; _cur = set()
        got = os.path.exists(os.path.join(AI, 'raw', sid + '.png'))
        acc = GACCEPT.get(sid, {i + 1: m for i, m in enumerate(ids)} if got else {})
        _back |= got
        sh = {'id': sid, 'kind': 'monsters', 'grid': [3, 3], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
        for cell, mid in acc.items():
            r, c = divmod(cell - 1, 3); f = .9 if SP[mid].get('evolve') else 1; gl = mid in GLASS
            rg = ({'region': REGION[(sid, mid)]} if (sid, mid) in REGION else {}) | ({'drop_hue': DROPHUE[(sid, mid)]} if (sid, mid) in DROPHUE else {})
            sh['cells'] += [{'row': r, 'col': c, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl, **rg},
                            {'row': r, 'col': c, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl, **rg}]
            _prev.add(mid)
        lines = []
        for i, mid in enumerate(ids):
            lines.append(f"Cell {i + 1}: {desc3(SP[mid])}"); _cur.add(mid)
        lay = LAYOUT3 + (f" Leave cells {len(ids) + 1}-9 empty (plain magenta, no lines)." if len(ids) < 9 else "")
        sheets.append(sh)
        prompts.append({'id': sid, 'ref': REF2, 'prompt': STYLE.replace('The image is an exact 4 x 4 grid of equal square cells; every', 'Every').replace(' no labels, no numbers, no grid lines,', '').replace('All designs are original creatures', 'All designs are original') + "\n\n" + lay + "\n\n" + "\n".join(lines)})
    if not _back: break
_rl = {}
for _m in REDRAW: _rl.setdefault(SP[_m]['line'], []).append(_m)
_order = sorted(_rl.values(), key=lambda l: (0 if set(l) & set(REDRAW_FIRST) else 1, min(l)))
_rb = []
for _l in _order:
    _l = sorted(_l, key=lambda i: (SP[i]['stage'], i))
    for _b in _rb:
        if len(_b) + len(_l) <= 9: _b.extend(_l); break
    else: _rb.append(list(_l))
_LAY = os.path.join(AI, 'layout-rd.json')
if os.path.exists(_LAY): _rb = [v for k, v in sorted(json.load(open(_LAY)).items())]
else: json.dump({f'rd{n + 1:02d}': b for n, b in enumerate(_rb)}, open(_LAY, 'w'))
# rx = redo sheets for redraw cells rejected on review (append-only, frozen as made). A sheet is reviewed once it has an
# RDACCEPT entry (cell as drawn -> id); unreviewed arrived sheets count as fully accepted.
_LAYX = os.path.join(AI, 'layout-rx.json')
_rx = json.load(open(_LAYX)) if os.path.exists(_LAYX) else {}
_sheets_rd = {f'rd{n + 1:02d}': b for n, b in enumerate(_rb)} | _rx
_arr = lambda k: os.path.exists(os.path.join(AI, 'raw', k + '.png'))
_ok = {m for k, b in _sheets_rd.items() if _arr(k) for m in (RDACCEPT[k].values() if k in RDACCEPT else b)}
_open = {m for k, b in _rx.items() if not _arr(k) for m in b}
_todo = [m for m in REDRAW if m not in _ok and m not in _open and m not in GIVEUP and any(_arr(k) and m in b for k, b in _sheets_rd.items())]
if _todo:
    _tl = {}
    for _m in _todo: _tl.setdefault(SP[_m]['line'], []).append(_m)
    _nb = []
    for _l in sorted(_tl.values(), key=min):
        _l = sorted(_l, key=lambda i: (SP[i]['stage'], i))
        for _b in _nb:
            if len(_b) + len(_l) <= 9: _b.extend(_l); break
        else: _nb.append(list(_l))
    for _b in _nb: _rx[f'rx{len(_rx) + 1:02d}'] = _b
    json.dump(_rx, open(_LAYX, 'w'))
POS = ['Top-left', 'Top-middle', 'Top-right', 'Middle-left', 'Centre', 'Middle-right', 'Bottom-left', 'Bottom-middle', 'Bottom-right']
NODIGIT = (" The position words below are only for you: never write any digit, number or word in the image. "
           "Every creature is a different design: never draw the same creature twice; an evolved form must differ "
           "clearly in body shape and features, not only in size.")
for sid, ids in list({f'rd{n + 1:02d}': b for n, b in enumerate(_rb)}.items()) + sorted(_rx.items()):
    _cur = set()
    got = _arr(sid)
    acc = RDACCEPT.get(sid, {i + 1: m for i, m in enumerate(ids)} if got else {})
    sh = {'id': sid, 'kind': 'monsters', 'grid': [3, 3], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    for cell, mid in acc.items():
        r, c = divmod(cell - 1, 3); f = .9 if SP[mid].get('evolve') else 1; gl = mid in GLASS
        rg = ({'region': REGION[(sid, mid)]} if (sid, mid) in REGION else {}) | CELLOPT.get((sid, mid), {})
        sh['cells'] += [{'row': r, 'col': c, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl, **rg},
                        {'row': r, 'col': c, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl, **rg}]
    lines = []
    for i, mid in enumerate(ids):
        lines.append(f"{POS[i]}: {desc3(SP[mid])}"); _cur.add(mid)
    lay = LAYOUT3 + NODIGIT + (" Leave the remaining positions empty (plain magenta, no lines)." if len(ids) < 9 else "")
    sheets.append(sh)
    prompts.append({'id': sid, 'ref': REF2, 'prompt': STYLE.replace('The image is an exact 4 x 4 grid of equal square cells; every', 'Every').replace(' no labels, no numbers, no grid lines,', '').replace('All designs are original creatures', 'All designs are original') + "\n\n" + lay + "\n\n" + "\n".join(lines)})
_rb = _rb + list(_rx.values())
# ra = monster-readability redo (Rob 12-14: Rootwade + audit of sprites that read as plants/objects/rocks/blobs/people).
# Briefs rewritten by the build thread in monsters.json `look`. Layout frozen in layout-ra.json.
NODEF = {('ra03', 145)}  # pale lavender foam body: defringe ate it
AUDIT = [28, 23, 34, 38, 39, 52, 53, 77, 78, 79, 93, 94, 105, 111, 112, 116, 117, 169, 17, 18, 33, 153, 168, 31, 145, 146, 166, 174]
_LAYA = os.path.join(AI, 'layout-ra.json')
if os.path.exists(_LAYA): _ra = json.load(open(_LAYA))
else:
    _al = {}
    for _m in AUDIT: _al.setdefault(SP[_m]['line'], []).append(_m)
    _nb = []
    for _l in sorted(_al.values(), key=min):
        _l = sorted(_l, key=lambda i: (SP[i]['stage'], i))
        for _b in _nb:
            if len(_b) + len(_l) <= 9: _b.extend(_l); break
        else: _nb.append(list(_l))
    _ra = {f'ra{n + 1:02d}': b for n, b in enumerate(_nb)}; json.dump(_ra, open(_LAYA, 'w'))
for sid, ids in sorted(_ra.items()):
    _cur = set(); got = _arr(sid)
    acc = RDACCEPT.get(sid, {i + 1: m for i, m in enumerate(ids)} if got else {})
    sh = {'id': sid, 'kind': 'monsters', 'grid': [3, 3], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    for cell, mid in acc.items():
        r, c = divmod(cell - 1, 3); f = .9 if SP[mid].get('evolve') else 1; gl = mid in GLASS
        rg = {'region': REGION[(sid, mid)]} if (sid, mid) in REGION else {}
        rg |= {'nodefringe': True} if (sid, mid) in NODEF else {}
        sh['cells'] += [{'row': r, 'col': c, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': gl, **rg},
                        {'row': r, 'col': c, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': gl, **rg}]
    lines = []
    for i, mid in enumerate(ids):
        lines.append(f"{POS[i]}: {desc3(SP[mid])}"); _cur.add(mid)
    lay = LAYOUT3 + NODIGIT + (" Leave the remaining positions empty (plain magenta, no lines)." if len(ids) < 9 else "")
    sheets.append(sh)
    prompts.append({'id': sid, 'ref': REF2, 'prompt': STYLE.replace('The image is an exact 4 x 4 grid of equal square cells; every', 'Every').replace(' no labels, no numbers, no grid lines,', '').replace('All designs are original creatures', 'All designs are original') + "\n\n" + lay + "\n\n" + "\n".join(lines)})
_rb = _rb + list(_ra.values())
# Hand-prompted sheets (coordinator/Rob wrote the prompt; free layout): sheet -> [(cell row, col, id, region)].
HAND = {
    'lx01': [(0, 0, 160, [.03, .02, .34, .33])],  # Seancat redraw
    'lx03': [(1, 1, 183, [.33, .30, .70, .68])],  # Liminyx (Veil Walker): compact pose reads bigger than lx01's long stride  # Seancat redraw + Liminyx (Veil Walker); lx02/lx03 alternates in rejected/
}
for sid, cells in HAND.items():
    if not _arr(sid): continue
    sh = {'id': sid, 'kind': 'monsters', 'grid': [3, 3], 'defaults': {'size': [48, 48], 'colors': 16, 'outline': False, 'anchor': 'bottom'}, 'cells': []}
    for r, c, mid, reg in cells:
        f = .9 if (SP.get(mid) or {}).get('evolve') else 1
        sh['cells'] += [{'row': r, 'col': c, 'name': f'mon{mid}F', 'group': f'mon{mid}', 'fill': f, 'glass': False, 'region': reg},
                        {'row': r, 'col': c, 'name': f'mon{mid}I', 'size': [16, 16], 'colors': 10, 'glass': False, 'region': reg}]
    sheets.append(sh)
_all_bins += _rb
_bins_all = _all_bins
covered = DONE_IDS | {i for b in _bins_all for i in b} | {c[2] for v in HAND.values() for c in v}
assert covered >= set(SP), set(SP) - covered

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
TSTYLE = STYLE.replace('Match the attached reference sheet exactly', 'Match the art style of the attached example exactly (it shows creatures; draw only what is asked below)').replace('original monster-collecting RPG', 'original monster-collecting RPG (overworld tiles, top-down 3/4 view like classic handheld RPG towns)') \
    .replace('All designs are original creatures and must not resemble any existing franchise character.', 'Original designs only.')
prompts.append({'id': 't01-route1', 'ref': REF2, 'prompt': TSTYLE + "\n\nOverworld tiles for a sunny Florida-like coastal trail. Number the cells left to right, top to bottom (do not draw the numbers):\n" + "\n".join(tl)})
bs = {'id': 't02-buildings', 'kind': 'tiles', 'grid': [2, 2], 'defaults': {'colors': 16}, 'cells': []}
bl = []
for i, (n, size, d) in enumerate(BUILD):
    bs['cells'].append({'row': i // 2, 'col': i % 2, 'name': n, 'size': size})
    bl.append(f"Cell {i + 1}: {d}. Front-facing, door at the bottom centre.")
sheets.append(bs)
prompts.append({'id': 't02-buildings', 'ref': REF2, 'prompt': TSTYLE.replace('4 x 4 grid', '2 x 2 grid') + "\n\nBuildings for a Florida-like seaside town, top-down 3/4 view (roof and front wall visible):\n" + "\n".join(bl)})

# ---- move effects: one sheet per type; rows = 4 effects, columns = 4 animation frames (32x32 each)
FX = {
    'Normal': 'white impact stars and speed lines', 'Fire': 'flames, embers and fireballs', 'Water': 'water jets, bubbles and splashes',
    'Grass': 'leaves, vines and seeds', 'Electric': 'yellow lightning bolts and sparks', 'Ice': 'ice shards, snowflakes and frost',
    'Fighting': 'fists, kicks and impact bursts', 'Poison': 'purple bubbling sludge, droplets and toxic clouds', 'Ground': 'dirt clods, sand and cracking earth',
    'Flying': 'wind gusts, feathers and air slashes', 'Psychic': 'PURPLE psionic energy: mind-wave ripples, concentric violet rings, warping distortion, glowing third-eye glyphs (purple and violet, NOT pink)', 'Bug': 'tiny stingers, silk threads and swarming specks',
    'Rock': 'tumbling stones and rock shards', 'Ghost': 'purple wisps, spectral flames and shadow hands', 'Dragon': 'violet draconic energy and claw slashes',
    'Dark': 'black-purple shadow slashes and dark orbs', 'Steel': 'metallic silver slashes, bright sparks, sharp glints, flying steel shards and hard impact flashes (NO gears, NO machinery)', 'Fairy': 'MYSTICAL fey magic: pale moonlight beams, star-shaped sparkles, glowing rune circles and glyphs, drifting flower petals, soft silver-lilac glow (NO hearts)',
}
FXCOL = {'Psychic': '#8a4ad0', 'Fairy': '#c8b8f0'}
ROWS_FX = ['a physical HIT burst on impact', 'a flying PROJECTILE moving left to right', 'a status AURA rising around a target', 'a big FIELD BLAST filling the cell']
for t in TY['types']:
    sid = f"fx-{t.lower()}"
    sh = {'id': sid, 'kind': 'fx', 'grid': [4, 4], 'defaults': {'size': [32, 32], 'colors': 8, 'anchor': 'center', 'speck': 0.0, 'fill': 1.0, 'trim': 0.04}, 'cells': []}
    for r, kind in enumerate(['hit', 'shot', 'aura', 'blast']):
        for c in range(4):
            sh['cells'].append({'row': r, 'col': c, 'name': f'fx_{t.lower()}_{kind}{c}', 'group': f'fx_{t.lower()}_{kind}'})
    sheets.append(sh)
    rows = "\n".join(f"Row {r + 1}: {d}, 4 animation frames left to right (start small, peak in frame 3, fade/break up in frame 4)." for r, d in enumerate(ROWS_FX))
    prompts.append({'id': sid, 'ref': REF2, 'prompt': STYLE.replace('All designs are original creatures and must not resemble any existing franchise character.', '')
                    + f"\n\nBattle move effects for the {t.upper()} type (main colour {FXCOL.get(t, TY['colors'][t])}): {FX.get(t, t)}. No creatures, effects only.\n" + rows})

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
