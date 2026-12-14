# v0.37 (Rob 12-14: "a few three stage mons evolve early... weaker for their tier"): new finals for three
# early-route lines. Idempotent (skips ids that exist). Run evolevels.py after it (sets 12 / 21).
import json, sys, os, copy
ROOT = sys.argv[1]; p = os.path.join(ROOT, 'data/monsters.json'); D = json.load(open(p)); S = {s['id']: s for s in D['species']}
NEW = [
 dict(id=176, frm=6, name='STORMCREST', base=dict(hp=70, atk=78, def_=62, spa=72, spd=64, spe=104), ev={'spe': 3},
      add=[[1, 'air_dart'], [21, 'air_dart'], [46, 'jet_stream']], ab=['storm_drift', 'feeding_frenzy'],
      desc='It rides the leading edge of summer storms. Its crest of cloud feathers swells before the first gust.',
      look='sleek swift-like bird with a crest of swirling grey storm-cloud feathers, long scythe wings edged with wind-curl markings, three long ribbon tail streamers, piercing gold eyes, a fierce forward-leaning posture'),
 dict(id=177, frm=4, name='THORNBUCK', base=dict(hp=75, atk=98, def_=66, spa=52, spd=62, spe=97), ev={'atk': 1, 'spe': 2},
      add=[[1, 'trample'], [21, 'trample']], ab=['stampede', 'adrenaline'],
      desc='Its antlers are thistle stems in full bloom. One drum of its hind feet sends the whole warren bolting.',
      look='tall jackalope-like hare-stag with branching antlers made of thistle stems tipped with purple blooms, a burr-studded mane, long ears, powerful hind legs, alert amber eyes, proud stance'),
 dict(id=178, frm=11, name='COQUALITH', base=dict(hp=80, atk=92, def_=120, spa=55, spd=75, spe=33), ev={'def': 3},
      add=[[1, 'stone_roll'], [21, 'stone_roll']], ab=['brace', 'treasure_pile'],
      desc='Its shell has grown into a fortress of coquina arches. Tide pools form in the walls, and small creatures move in.',
      look='massive clam-turtle creature whose coquina shell has grown into a small fortress of stacked shell-stone arches, stubby stone legs, a broad face with calm heavy-lidded eyes peering from the central arch, a barnacle crown, tiny tide pools in its walls'),
]
for n in NEW:
    if n['id'] in S: continue
    m = S[n['frm']]; s = copy.deepcopy(m)
    s.update(id=n['id'], name=n['name'], stage=m['stage'] + 1, catchRate=45, xp=210, evYield=n['ev'], desc=n['desc'], look=n['look'])
    s['base'] = {('def' if k == 'def_' else k): v for k, v in n['base'].items()}
    mv = [x for x in m['moves']]
    for lv, x in n['add']:
        if not any(y == x and l == lv for l, y in mv): mv.append([lv, x])
    s['moves'] = sorted(mv, key=lambda e: e[0])
    s['abilities'] = m['abilities'] + [a for a in n['ab'] if a not in m['abilities']]
    s.pop('evolve', None); s.pop('bloomer', None)
    m['evolve'] = {'to': n['id'], 'level': 21}
    D['species'].append(s); S[n['id']] = s
D['species'].sort(key=lambda s: s['id'])
json.dump(D, open(p, 'w'), indent=1, ensure_ascii=False)
print('ok')
