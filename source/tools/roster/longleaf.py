# v0.57: LONGLEAF TRAIL (Route 14) data + the KNELLET line. Spec: design/specs/areas/09-suwannee.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); AB = json.load(open(P('abilities.json')))
if 'suwannee' in D['routes']: print('already added'); sys.exit()
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '09-suwannee.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0])
AB['abilities']['dusk_bell'] = {'name': 'DUSK BELL', 'desc': "Its first move after coming in strikes first.", 'hook': 'first_priority', 'params': {}, 'added_in': '0.57'}
base = [[1, 'bump'], [1, 'gust'], [3, 'mind_ping'], [8, 'shrill_cry'], [13, 'swoop'], [18, 'echo_pulse'], [23, 'muddle_eye'], [29, 'fly_by'], [34, 'gale_burst'], [39, 'dizzy_pulse']]
pool = ['dusk_bell', 'echo_sense', 'quick_feet', 'scout']
SPR = {
 'knellet': ['...y.......y....', '....y..k..y.....', '..kk..kAk..kk...', '.kBBkkAAAkkBBk..', '.kBbBkAAAkBbBk..', '..kBkAAAAAkBk...', 'kk.kAwkAwkAk.kk.', 'kaakAkkAkkAkaak.', 'kaaakAAAAAkaaak.', 'kakaakAkAkaakak.', 'k.k.kkAAAkk.k.k.', '.....kaaak......', '......kkk.......', '......k.k.......', '................', '................'],
 'campanoct': ['.yyy..k....k.yyy', 'y.....kk..kk...y', 'y....kBk..kBk..y', 'k....kBkkkkBk..k', 'kk...kAAAAAAk.kk', 'kak.kAwkAAwkAkak', 'kaakkAkkAAkkAaak', 'kaaakkAAAAAkaaak', 'kaaaakbbbbbkaaak', 'kaakakbbbbbkakak', 'kak.kakbbbkak.ak', 'kk...kAbbbAk..kk', 'k.....kAAAk....k', 'y.....kk.kk....y', '.y.............y', '..yy.........yy.']}
for x, st in zip(S['species'], (0, 1)):
    final = st == 1
    sp = {'id': x['id'], 'name': x['name'], 'line': x['line'], 'stage': st, 'types': x['types'], 'base': dict(zip(['hp', 'atk', 'def', 'spa', 'spd', 'spe'], x['base'])),
          'catchRate': 45 if final else 150, 'xp': 180 if final else 64}
    if x['evolve']: sp['evolve'] = {'to': x['evolve'][0], 'level': x['evolve'][1]}
    sp.update({'home': 'Longleaf Trail (Route 14)' + (' (evolve; not in the wild)' if final else ', at night'),
        'moves': base + ([[27, 'blow_away'], [46, 'astral_ray']] if final else []),
        'desc': 'When it calls, a halo spreads across the sky and every insect goes silent.' if final else 'It hangs in old towers and hums the hour.',
        'mirror': False, 'palette': {'k': '#24242e', 'A': '#4a4668', 'a': '#7a72a8', 'B': '#a87848', 'b': '#c89458', 'w': '#f4ecd8', 'y': '#f8e488'}, 'sprite': SPR[x['line'] if not final else 'campanoct'],
        'abilities': pool + (['levitate', 'momentum', 'breezy', 'keen_eye'] if final else []), 'evYield': {'spe': 2, 'spa': 1} if final else {'spe': 1},
        'tutor': [], 'seed': ['clear_wind', 'perch_rest'], 'niche': 'Fast night disruptor and pivot.',
        'moveTheme': {'can': ['Psychic', 'Flying', 'Normal'], 'why': 'It thinks in echoes, flies, and shrieks.'},
        'eggGroups': ['Avian', 'Mammalian'], 'female': 0.5,
        'look': ('long-winged bat creature with bronze-furred chest and three rings of glowing sound-light around it' if final else
                 'round bat creature with bell-shaped ears and a faint ring of light')})
    D['species'].append(sp)
D['routes']['suwannee'] = S['routes']['suwannee']
wild = {i for k in ('day', 'night') for i, _ in S['routes']['suwannee'][k]}
for s in D['species']:
    if 'Suwannee Trail' in s.get('home', ''):
        h = s['home'].replace('Suwannee Trail', 'Longleaf Trail').replace('(Route 13)', '(Route 14)')
        s['home'] = h.replace(' - not yet wild', '') if s['id'] in wild else h
    elif s['id'] in wild: s['home'] = s.get('home', '').replace(' - not yet wild', '')
POS = {'willa': (52, 18, 'down', 3), 'jeb': (46, 5, 'down', 3), 'tuck': (31, 26, 'down', 3), 'dov': (31, 8, 'down', 3), 'opaline': (13, 13, 'down', 3)}
TALK = {
    'jeb': (['Burn season is done. Tapping season starts.', 'You first!'], ['Sticky end.'], ['Folks think fire kills a forest.', 'These pines need fire to open their cones.']),
    'opaline': (['Careful where you sniff.', 'Better yet, battle me instead.'], ['Wilted.'], ['Bog flowers smell sweet', 'right before they bite. So do I.']),
    'tuck': (['Been fishing this river since sunup.', 'You are the best bite all day!'], ['Snapped my line.'], ['The shoals are a shortcut', 'if you mind the ledges.']),
    'willa': (['Hush! You will scare the...', 'Oh, too late. Battle!'], ['Flew off.'], ['Look for the halo of sound', 'at dusk, by the old bridge.']),
    'dov': (['Surface air feels strange.', 'So does losing. Let us see.'], ['Out of breath.'], ['A waterfall hides north', 'of the river bluff.']),
}
for k, (cls, name, spr, pay, team, hint) in S['trainers'].items():
    x, y, d, sight = POS[k]; b, l, a = TALK[k]; assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'suwannee', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
for k, pos in zip(S['pickups'], ['60,25', '34,13', '8,7', '39,28']): IT['pickups'][f'suwannee:{pos}'] = k
for k, pos in zip(S['hidden'], ['59,10', '23,3']): IT['hiddenPickups'][f'suwannee:{pos}'] = k
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR), ('abilities.json', AB)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('longleaf data added')
