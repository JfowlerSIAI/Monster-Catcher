# v0.49: CANEFIELD ROAD (Route 3) data. Spec: design/specs/areas/01-canefield.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); ST = json.load(open(P('story.json')))
if 'cane' in D['routes']: print('already added'); sys.exit()
D['routes']['cane'] = {'name': 'CANEFIELD ROAD', 'levels': [8, 14], 'band': [6, 18],
    'day': [[36, 25], [38, 25], [40, 20], [44, 20], [3, 10]],
    'night': [[40, 25], [38, 25], [36, 20], [42, 20], [9, 10]],
    'daySeason': [{'months': [10, 11, 12, 1, 2, 3], 'table': [[42, 25], [36, 20], [38, 20], [44, 20], [40, 15]]}]}
wild = {i for t in (D['routes']['cane']['day'], D['routes']['cane']['night'], D['routes']['cane']['daySeason'][0]['table']) for i, _ in t}
for s in D['species']:
    if s['id'] in wild and 'Canefield Road' in s.get('home', ''): s['home'] = s['home'].replace(' - not yet wild', '')
def t(k, cls, name, x, y, d, sight, spr, pay, team, before, lose, after):
    assert k not in TR['trainers'], k
    TR['trainers'][k] = {'class': cls, 'name': name, 'area': 'cane', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr,
        'pay': pay, 'team': team, 'before': before, 'lose': lose, 'after': after}
t('ozzie', 'CANE CUTTER', 'Ozzie', 45, 2, 'down', 4, 'picker', 20, [[56, 11], [33, 12]],
  ['Watch your step! The cane is sharp and so am I.'], ['Cut down to size!'],
  ['In winter we burn the fields before harvest.', 'That brings the fire moths out in broad daylight.'])
t('birdie', 'BIRDER', 'Birdie', 31, 23, 'right', 4, 'birder', 20, [[29, 12], [24, 13]],
  ['Shh! You\'ll scare them off... too late!'], ['Well, there they go.'],
  ['The birds out here hunt snails.', 'Watch along the canals and you\'ll see them.'])
t('clyde', 'PUMP WORKER', 'Clyde', 17, 10, 'right', 4, 'hiker', 22, [[158, 13]],
  ['Canal\'s my job. Battling is my break!'], ['Break\'s over, I guess.'],
  ['Walk the south bank and look for the ledge.', 'Hop down and you\'re right back on the road.'])
t('posy', 'SNAIL HUNTER', 'Posy', 50, 24, 'left', 4, 'girl', 18, [[12, 11], [10, 11]],
  ['I\'m counting snails. You made me lose count!'], ['...one, two... oh, I lost.'],
  ['Those pink eggs on the stalks are poisonous.', 'Carry a cure, just in case.'])
IT['pickups']['cane:30,10'] = 'herb_tonic'
IT['pickups']['cane:44,30'] = 'sprout_pod'
IT['pickups']['cane:39,29'] = 'skill_headlong'
IT['hiddenPickups']['cane:3,28'] = 'herb_elixir'
ST['beats']['b1_lab']['after'][1] = 'The farm road west of town heads that way. The far end is still closed.'
for f, d in (('monsters.json', D), ('items.json', IT), ('trainers.json', TR), ('story.json', ST)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('canefield data added')
