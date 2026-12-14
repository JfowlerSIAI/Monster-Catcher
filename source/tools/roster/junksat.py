# v0.40 (Rob 12-14): Junksat doesn't fit as Pylosprey's evolution and reads as a first stage.
# Perchspark > Pylosprey becomes a 2-stage line (Pylosprey final). Junksat becomes the base of its own line
# with one new final, ORBITERN (id 182). Idempotent (skips when 182 exists). Run after regroup.py / evolevels.py,
# then fixlevels.py.
import json, sys, os, copy
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); S = {s['id']: s for s in D['species']}
if 182 in S: print('already split'); sys.exit()
bst = lambda s: sum(s['base'].values())
def scale(s, t): f = t / bst(s); s['base'] = {k: max(5, round(v * f)) for k, v in s['base'].items()}
per, pyl, jun = S[60], S[61], S[152]
# Perchspark > Pylosprey: 2-stage, mid-20s evolution, Pylosprey at a 2-stage final's power
per['evolve'] = {'to': 61, 'level': 24, 'orig': 24}; scale(per, 300)   # was a 3-stage base (265)
pyl.pop('evolve', None); scale(pyl, 480); pyl['xp'] = 172
pyl['home'] = 'Beachline power lines (Route 8); Launch Range'
# Orbitern: Junksat's old power level (it was the final), new look
orb = copy.deepcopy(jun)
scale(orb, 490)
orb.update(id=182, name='ORBITERN', line='junksat', stage=1, catchRate=45, xp=180, evYield={'spe': 2, 'atk': 1},
           home='Launch Range night sky (evolve; not in the wild yet)',
           desc='It made it back up. At night it rides the winds over the launch towers, panel wings glinting like a star.',
           look='sleek tern-like steel bird creature with long swept wings plated in dark-blue solar-cell scales that glint, twin antenna crest feathers with glowing tips, streaming jet-trail tail feathers, sharp bright eyes. A living creature, NOT a satellite or machine')
orb['abilities'] = ['orbit_speed', 'steel_core', 'plated', 'keen_eye', 'charge_sink', 'gale_rally', 'iron_rally', 'swoop']
orb['moves'] = sorted(jun['moves'] + [[50, 'girder_swing']], key=lambda e: e[0])
orb['palette'] = {k: (v if k in 'kw' else '#' + ''.join('%02x' % int(int(v[i:i + 2], 16) * .8) for i in (1, 3, 5))) for k, v in jun['palette'].items()}
orb.pop('regroup', None)
# Junksat: base stage of its own line
jun.update(line='junksat', stage=0, catchRate=120, xp=64, evYield={'spe': 1}, evolve={'to': 182, 'level': 28, 'orig': 28},
           home='Launch Range night sky (dead end off Cape Halcyon) - wild since v0.40 (after LIFTOFF BADGE)')
scale(jun, 330)
jun['abilities'] = ['orbit_speed', 'steel_core', 'plated', 'keen_eye']
D['species'].append(orb)
# Junksat joins the Launch Range night table (it was swapped out while it was a stage-3 final)
r = D['routes']['launch_range']
if not any(e[0] == 152 for e in r['night']):
    r['night'].append([152, 15])
    for e in r['night']: e[1] = {15: 25, 61: 10}.get(e[0], e[1])   # keep the table at 100
json.dump(D, open(P('monsters.json'), 'w'), indent=1, ensure_ascii=False)
# Gym trainers: Junksat slots that scale past Lv 28 (non-leader ace 11+10b, leader 14+10b) become Orbitern
T = json.load(open(P('trainers.json')))
for tid, t in T['trainers'].items():
    if not t.get('gym') or not t.get('poolTiers') or not any(152 in v for v in t['poolTiers'].values()): continue
    base = 14 if t.get('leader') else 11
    tiers = {int(k): v for k, v in t['poolTiers'].items()}
    cut = next(b for b in range(9) if base + 10 * b > 28)   # first badge count where the ace is past 28
    if cut not in tiers: tiers[cut] = list(tiers[max(k for k in tiers if k < cut)])
    for b in tiers:
        if b >= cut: tiers[b] = [182 if x == 152 else x for x in tiers[b]]
    t['poolTiers'] = {str(k): tiers[k] for k in sorted(tiers)}
    if t.get('sets', {}).get('152'): t['sets']['182'] = list(t['sets']['152'])
    print('gym', tid, 'Junksat -> Orbitern from badge', cut)
json.dump(T, open(P('trainers.json'), 'w'), indent=1, ensure_ascii=False)
print('split done')
