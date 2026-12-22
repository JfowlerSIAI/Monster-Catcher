# v0.52: COWPEN PRAIRIE (Route 9) data. Spec: design/specs/areas/04-cowpen.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json')))
if 'prairie' in D['routes']: print('already added'); sys.exit()
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '04-cowpen.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0])
D['routes']['prairie'] = S['routes']['prairie']
wild = {i for k in ('day', 'night') for i, _ in S['routes']['prairie'][k]}
for s in D['species']:
    if s['id'] in wild: s['home'] = s.get('home', '').replace(' - not yet wild', '')
POS = {'buck': (14, 48, 'right', 4), 'wiley': (2, 34, 'right', 4), 'loretta': (36, 33, 'left', 3), 'sky': (12, 11, 'right', 4)}
TALK = {
    'buck': (['Herd won\'t budge, and neither will I.'], ['Well, rope me.'],
             ['The herd blocks the road.', 'Go around, by the pond or the burnt field.']),
    'wiley': (['Smoke in your eyes? Mine too. Battle!'], ['Put out cold.'],
              ['Little owls live in holes out here.', 'They only come up at night.']),
    'loretta': (['My cattle are fine. Your team, I doubt.'], ['I stand corrected.'],
                ['Burned ground looks sad for a week.', 'Then it grows back greener than ever.']),
    'sky': (['Feel that? Storm coming. So am I!'], ['Blown clean over.'],
            ['Lightning hits that lone pine every summer.', 'Have a good look around it.']),
}
for k, (cls, name, spr, pay, team, hint) in S['trainers'].items():
    x, y, d, sight = POS[k]; b, l, a = TALK[k]; assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'prairie', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
for k, pos in zip(S['pickups'], ['34,29', '3,25', '22,37', '30,14']): IT['pickups'][f'prairie:{pos}'] = k
IT['hiddenPickups']['prairie:21,3'] = S['hidden'][0]
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('cowpen data added')
