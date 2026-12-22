# v0.53: SANDPINE SCRUB (Route 10) data. Spec: design/specs/areas/05-ocala.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json')))
if 'scrub' in D['routes']: print('already added'); sys.exit()
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '05-ocala.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0])
D['routes']['scrub'] = S['routes']['scrub']
wild = {i for k in ('day', 'night') for i, _ in S['routes']['scrub'][k]}
for s in D['species']:
    if s['id'] in wild: s['home'] = s.get('home', '').replace(' - not yet wild', '')
    if 'Ocala Scrub' in s.get('home', ''): s['home'] = s['home'].replace('Ocala Scrub', 'Sandpine Scrub')
POS = {'dunn': (8, 46, 'left', 3), 'burt': (14, 30, 'right', 3), 'moss': (21, 38, 'down', 4), 'ivy': (25, 17, 'right', 4)}
TALK = {
    'burt': (['I watch the whole scrub from up there.', 'I saw you coming!'], ['Smoked out.'],
             ['From the tower you can see', 'gaps in the ridges.']),
    'ivy': (['Careful where you step! Battle me instead.'], ['Down the funnel I go.'],
            ['Round pits in the sand are traps.', 'Walk the rim.']),
    'moss': (['Shh... you scared it. Now battle!'], ['My tent fell down.'],
             ['The singing at night comes from', 'one very shy bug.']),
    'dunn': (['Sand in my boots, fire in my heart!'], ['Buried.'],
             ['These dunes were beaches', 'when the sea was higher.']),
}
for k, (cls, name, spr, pay, team, hint) in S['trainers'].items():
    x, y, d, sight = POS[k]; b, l, a = TALK[k]; assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'scrub', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
for k, pos in zip(S['pickups'], ['16,18', '35,33', '2,52']): IT['pickups'][f'scrub:{pos}'] = k
for k, pos in zip(S['hidden'], ['36,13', '4,23']): IT['hiddenPickups'][f'scrub:{pos}'] = k
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('ocala data added')
