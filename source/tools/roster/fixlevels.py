# v0.38: after evo-level changes, swap evolved forms that appear below their evolution level for their pre-evolution
# (route tables, route trainers). Gym trainers keep their designed teams (underLevelOk). Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); S = {s['id']: s for s in D['species']}
PRE = {s['evolve']['to']: s['id'] for s in D['species'] if s.get('evolve')}
def minlv(i): p = PRE.get(i); return max(S[p]['evolve']['level'], minlv(p)) if p else 1
log = []
for rk, r in D['routes'].items():
    tabs = [r['day'], r['night']] + [ns['table'] for ns in r.get('nightSeason', []) + r.get('daySeason', [])]
    for tb in tabs:
        for e in tb:
            while minlv(e[0]) > r['levels'][1]: log.append(f"route {rk}: {S[e[0]]['name']} -> {S[PRE[e[0]]]['name']}"); e[0] = PRE[e[0]]
        merged = {}
        for i, w in tb: merged[i] = merged.get(i, 0) + w
        tb[:] = [[i, w] for i, w in merged.items()]
json.dump(D, open(P('monsters.json'), 'w'), indent=1, ensure_ascii=False)
T = json.load(open(P('trainers.json')))
for tid, t in T['trainers'].items():
    if t.get('underLevelOk'): continue
    bad = [e for e in t['team'] if e[1] < minlv(e[0])]
    if not bad: continue
    if t.get('gym'): t['underLevelOk'] = True; log.append(f'gym trainer {tid}: keeps team (underLevelOk)'); continue
    for e in bad:
        while e[1] < minlv(e[0]): log.append(f"trainer {tid}: {S[e[0]]['name']} -> {S[PRE[e[0]]]['name']}"); e[0] = PRE[e[0]]
json.dump(T, open(P('trainers.json'), 'w'), indent=1, ensure_ascii=False)
print('\n'.join(log) or 'nothing to fix')
