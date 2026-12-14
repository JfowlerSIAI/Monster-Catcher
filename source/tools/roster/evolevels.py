# v0.36 (Rob 12-14) evolution-level pattern. Idempotent: sets levels from the tables below.
#  2-stage: mid 20s (22-28, early-route lines at the low end).  3-stage: late teens + mid 30s.
#  Late bloomers (~10% of lines): ~10 levels late, first stage stronger for its tier (x1.08 once, flag `bloomer`).
#  Early 3-stage: early teens + early 20s, weaker for tier (Zebraling line already low BST).
import json, sys, os
ROOT = sys.argv[1]; p = os.path.join(ROOT, 'data/monsters.json'); D = json.load(open(p)); S = {s['id']: s for s in D['species']}
LATE2 = {'toothshard': 36, 'knotling': 35, 'bucketling': 35, 'bilgewisp': 35, 'podling': 36, 'glintfry': 35}
THREE = {'burrowee': (18, 35), 'snapling': (28, 46), 'zebraling': (12, 21),   # snapling = late bloomer, zebraling = early
         'fluffinch': (12, 21), 'burrbit': (12, 21), 'coquill': (12, 21),
         'lampkrill': (12, 21), 'mossling': (16, 34)}   # v0.38 regroup: other 3-stage lines get std() = late teens / mid 30s
import hashlib
def std(ln): h = int(hashlib.md5(ln.encode()).hexdigest(), 16); return (16 + h % 4, 32 + (h >> 8) % 5)           # v0.37 early 3-stage lines (finals 176-178, tools/roster/early3.py)
BLOOM = set(LATE2) | {'snapling'}
pre = {s['evolve']['to'] for s in D['species'] if s.get('evolve')}
for s in D['species']:
    if s['id'] in pre or not s.get('evolve'): continue
    ch = [s]
    while ch[-1].get('evolve'): ch.append(S[ch[-1]['evolve']['to']])
    ln = s['line']
    if len(ch) == 3: lv = THREE.get(ln) or std(ln)
    elif ln in LATE2: lv = (LATE2[ln],)
    else:
        cur = s['evolve'].get('orig', s['evolve']['level'])
        s['evolve']['orig'] = cur
        lv = (max(22, min(28, round(22 + (cur - 11) * 6 / 23))),)
    for c, l in zip(ch, lv): c['evolve']['level'] = l
    # late bloomers: first stage x1.15 (v0.36 was x1.08, flag True); 2-stage finals x1.05 (v0.37, sim: still weak at Lv 30)
    if ln in BLOOM and s.get('bloomer') != 1.15:
        f = 1.15 / 1.08 if s.get('bloomer') is True else 1.15
        s['bloomer'] = 1.15; s['base'] = {k: round(v * f) for k, v in s['base'].items()}
        if len(ch) == 2: ch[1]['base'] = {k: round(v * 1.05) for k, v in ch[1]['base'].items()}
# Springwyrm (legend) trimmed toward ~80% (was BST 560)
S[172]['base'] = {'hp': 85, 'atk': 50, 'def': 82, 'spa': 105, 'spd': 90, 'spe': 70}  # v0.37: 518 -> 482 (sim still ~88%)
S[172]['abilities'] = [a if a != 'bright_mind' else 'unshaken' for a in S[172]['abilities']]
json.dump(D, open(p, 'w'), indent=1, ensure_ascii=False)
for s in D['species']:
    if s.get('evolve') and s['id'] not in pre or False: pass
print('ok')
