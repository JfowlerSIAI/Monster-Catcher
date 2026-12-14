# v0.36 (Rob 12-14) evolution-level pattern. Idempotent: sets levels from the tables below.
#  2-stage: mid 20s (22-28, early-route lines at the low end).  3-stage: late teens + mid 30s.
#  Late bloomers (~10% of lines): ~10 levels late, first stage stronger for its tier (x1.08 once, flag `bloomer`).
#  Early 3-stage: early teens + early 20s, weaker for tier (Zebraling line already low BST).
import json, sys, os
ROOT = sys.argv[1]; p = os.path.join(ROOT, 'data/monsters.json'); D = json.load(open(p)); S = {s['id']: s for s in D['species']}
LATE2 = {'toothshard': 36, 'knotling': 35, 'bucketling': 35, 'bilgewisp': 35, 'podling': 36, 'glintfry': 35}
THREE = {'burrowee': (18, 35), 'snapling': (28, 46), 'zebraling': (12, 21)}   # snapling = late bloomer, zebraling = early
BLOOM = set(LATE2) | {'snapling'}
pre = {s['evolve']['to'] for s in D['species'] if s.get('evolve')}
for s in D['species']:
    if s['id'] in pre or not s.get('evolve'): continue
    ch = [s]
    while ch[-1].get('evolve'): ch.append(S[ch[-1]['evolve']['to']])
    ln = s['line']
    if len(ch) == 3: lv = THREE[ln]
    elif ln in LATE2: lv = (LATE2[ln],)
    else:
        cur = s['evolve'].get('orig', s['evolve']['level'])
        s['evolve']['orig'] = cur
        lv = (max(22, min(28, round(22 + (cur - 11) * 6 / 23))),)
    for c, l in zip(ch, lv): c['evolve']['level'] = l
    if ln in BLOOM and not s.get('bloomer'):
        s['bloomer'] = True
        s['base'] = {k: round(v * 1.08) for k, v in s['base'].items()}
# Springwyrm (legend) trimmed toward ~80% (was BST 560)
S[172]['base'] = {'hp': 90, 'atk': 50, 'def': 84, 'spa': 124, 'spd': 100, 'spe': 70}
json.dump(D, open(p, 'w'), indent=1, ensure_ascii=False)
for s in D['species']:
    if s.get('evolve') and s['id'] not in pre or False: pass
print('ok')
