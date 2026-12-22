# v0.58: FALLING WATERS data. Spec: design/specs/areas/10-falling-waters.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json')))
if 'falls' in D['routes']: print('already added'); sys.exit()
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '10-falling-waters.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0])
D['routes']['falls'] = S['routes']['falls']
wild = {i for k in ('day', 'night') for i, _ in S['routes']['falls'][k]}
for s in D['species']:
    if s['id'] in wild: s['home'] = s.get('home', '').replace(' - not yet wild', '').replace('Suwannee Trail', 'Longleaf Trail')
if 'sparring_tape' not in IT['items']:
    IT['items']['sparring_tape'] = {'name': 'SPARRING TAPE', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Fighting', 'mult': 1.2}}, 'desc': 'Held: Fighting moves deal 20% more damage.'}
POS = {'dell': (27, 22, 'right', 4), 'nadia': (26, 11, 'left', 4)}
TALK = {
    'dell': (['I free climb this sink before breakfast.', 'Spot me? No, battle me!'], ['Lost my grip.'], ['The old stone one only shows itself', 'up here on the rim.']),
    'nadia': (['I meditate under the falls.', 'You splashed my calm. Prepare!'], ['Calm returns.'], ['There is a dry spot', 'behind the falling water.']),
}
for k, (cls, name, spr, pay, team, hint) in S['trainers'].items():
    x, y, d, sight = POS[k]; b, l, a = TALK[k]; assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'falls', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
for k, pos in zip(S['pickups'], ['4,9', '13,21']): IT['pickups'][f'falls:{pos}'] = k
for k, pos in zip(S['hidden'], ['15,8']): IT['hiddenPickups'][f'falls:{pos}'] = k
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('falls data added')
