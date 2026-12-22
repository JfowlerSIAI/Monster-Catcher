# v0.50: CYPRESS RIVER (Route 4) data. Spec: design/specs/areas/02-loxahatchee.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json')))
if 'lox' in D['routes']: print('already added'); sys.exit()
D['routes']['lox'] = {'name': 'CYPRESS RIVER', 'levels': [11, 17], 'band': [7, 21],
    'day': [[46, 25], [48, 25], [50, 25], [52, 15], [8, 10]],
    'night': [[54, 30], [46, 20], [52, 20], [50, 15], [8, 15]]}
wild = {i for t in (D['routes']['lox']['day'], D['routes']['lox']['night']) for i, _ in t}
for s in D['species']:
    h = s.get('home', '')
    if 'Loxahatchee River' in h:
        h = h.replace('Loxahatchee River', 'Cypress River')
        s['home'] = h.replace(' - not yet wild', '') if s['id'] in wild else h
def t(k, cls, name, x, y, d, sight, spr, pay, team, before, lose, after):
    assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'lox', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': before, 'lose': lose, 'after': after}
t('fern', 'NATURALIST', 'Fern', 33, 11, 'right', 4, 'girl', 22, [[23, 13], [33, 14]],
  ['Hush. I am listening to the swamp.'], ['So much for quiet.'],
  ['After dark, something armored hunts here.', 'Come back at night, if you dare.'])
t('paddy', 'CANOEIST', 'Paddy', 29, 27, 'down', 4, 'sailor', 20, [[28, 13], [95, 14]],
  ['I hauled my canoe all the way in here. Battle me!'], ['Capsized!'],
  ['The boardwalk crosses the river three times.', 'There is a side loop with a mud slide, too. Something lies below it.'])
t('huck', 'ANGLER', 'Huck', 13, 2, 'down', 4, 'hiker', 20, [[95, 13], [13, 13], [143, 14]],
  ['Nothing biting today. You will do!'], ['You got away from me.'],
  ['Last week the river ran backwards for a whole minute.', 'I have fished here thirty years. Never saw that.'])
IT['pickups']['lox:43,27'] = 'kelp_pod'
IT['pickups']['lox:16,11'] = 'herb_tonic'
IT['pickups']['lox:15,25'] = 'mend_berry'
IT['hiddenPickups']['lox:48,4'] = 'panacea_moss'
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('cypress data added')
