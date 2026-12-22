# v0.55: SPRING RUN (Route 11) data + the INKWEEVIL line. Spec: design/specs/areas/07-springrun.md. Idempotent.
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); AB = json.load(open(P('abilities.json')))
if 'springrun' in D['routes']: print('already added'); sys.exit()
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '07-springrun.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0])
AB['abilities']['margin_notes'] = {'name': 'MARGIN NOTES', 'desc': "Takes notes on the foe: copies its stat rises as they happen.", 'hook': 'copy_rises', 'params': {}, 'added_in': '0.55'}
base = [[1, 'bump'], [1, 'mind_ping'], [3, 'silk_snare'], [8, 'dust_glow'], [13, 'still_mind'], [18, 'echo_pulse'], [24, 'drone_hum'], [29, 'guard_wall'], [34, 'mind_surge'], [40, 'dusk_pulse']]
pool = ['margin_notes', 'blind_eye', 'scout', 'steady_mind']
SPR = {
 'inkweevil': ['........', '.....kk.', '......kB', '.....kkk', '...kkAAA', '..kAAaaA', '.kkAwkaA', 'kwkAkkaA', 'kwwkAAAk', 'kwkAAkAk', '.kkAaaAk', '..kAaaAk', '..kAAAAk', '...kkAAk', '..kk.kkk', '........'],
 'foliarch':  ['......kB', '.....kBB', 'kk....kk', 'kwk..kAA', 'kwwkkAaa', 'kwwwkAwk', 'kwBwkAkk', 'kwwBwkAA', 'kwBwwkAB', 'kwwBwkAA', 'kwBwwkAB', '.kwwwkAA', '..kwwkAA', '...kkAAk', '..kk.kk.', '.kk..k..']}
for x, st in zip(S['species'], (0, 1)):
    final = st == 1
    sp = {'id': x['id'], 'name': x['name'], 'line': x['line'], 'stage': st, 'types': x['types'], 'base': dict(zip(['hp', 'atk', 'def', 'spa', 'spd', 'spe'], x['base'])),
          'catchRate': 45 if final else 150, 'xp': 185 if final else 62}
    if x['evolve']: sp['evolve'] = {'to': x['evolve'][0], 'level': x['evolve'][1]}
    sp.update({'home': 'Spring Run (Route 11)' + (' (evolve; not in the wild)' if final else ''),
        'moves': base + ([[26, 'mirror_wall'], [46, 'astral_ray']] if final else []),
        'desc': 'Its shell is written over in a script no one can read. It can.' if final else 'It eats one page a night and remembers every word.',
        'mirror': True, 'palette': {'k': '#24282e', 'A': '#6a4a9a', 'a': '#a890d0', 'B': '#e8d060', 'w': '#f4ecd8'}, 'sprite': SPR['foliarch' if final else 'inkweevil'],
        'abilities': pool + (['mirror_hide', 'bright_mind', 'echo_sense', 'quick_trick'] if final else []), 'evYield': {'spa': 2, 'spd': 1} if final else {'spa': 1},
        'tutor': [], 'seed': ['dizzy_pulse', 'muddle_eye'], 'niche': 'Screen setter that punishes setup sweepers.',
        'moveTheme': {'can': ['Bug', 'Dark', 'Normal', 'Psychic'], 'why': 'It reads minds like pages and fights with ink and quills.'},
        'eggGroups': ['Insectoid'], 'female': 0.5,
        'look': ('tall scholar beetle creature with a cape of long quill-feather wings, glowing script running along its violet shell, ink-drop horn' if final else
                 'plump violet bookworm beetle creature with a small ink-drop horn on its head and two tiny quill feathers for wings, round curious eyes')})
    D['species'].append(sp)
D['routes']['springrun'] = S['routes']['springrun']
wild = {i for k in ('day', 'night') for i, _ in S['routes']['springrun'][k]} | {i for r in S['routes']['springrun']['daySeason'] for i, _ in r['table']}
for s in D['species']:
    if s['id'] in wild: s['home'] = s.get('home', '').replace(' - not yet wild', '')
POS = {'gail': (20, 40, 'down', 3), 'perry': (26, 17, 'down', 3), 'quinn': (12, 15, 'right', 4), 'ferdie': (39, 26, 'left', 4)}
TALK = {
    'gail': (['The water is perfect! Battle first,', 'float later.'], ['Splashed!'], ['Hop on a TUBE DOCK and drift downstream.', 'Quickest way back there is.']),
    'perry': (['I came up to look underwater.', 'You will do instead!'], ['Glub.'], ['In winter the big gentle ones swim up', 'the run to keep warm.']),
    'quinn': (['Have you seen a page blow past?', 'No? Then battle me.'], ['Overdue.'], ['The campus library keeps losing pages.', 'Something is eating them.']),
    'ferdie': (['Mind the ferns! Some are older than me.'], ['Trampled.'], ['One fish here likes water colder', 'than anyone else can stand.']),
}
for k, (cls, name, spr, pay, team, hint) in S['trainers'].items():
    x, y, d, sight = POS[k]; b, l, a = TALK[k]; assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'springrun', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
for k, pos in zip(S['pickups'], ['4,23', '40,20', '37,44', '4,36']): IT['pickups'][f'springrun:{pos}'] = k
IT['hiddenPickups']['springrun:3,12'] = S['hidden'][0]
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR), ('abilities.json', AB)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('springrun data added')
