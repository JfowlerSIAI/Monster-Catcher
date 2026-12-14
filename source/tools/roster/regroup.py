# v0.38 (Rob 12-14 "Build it"): roster toward Gen 1 proportions by re-linking existing species (every sprite used),
# plus 3 new finals. Idempotent via species flag `regroup`. Run before evolevels.py (which sets levels).
import json, sys, os, copy
ROOT = sys.argv[1]; p = os.path.join(ROOT, 'data/monsters.json'); D = json.load(open(p)); S = {s['id']: s for s in D['species']}
bst = lambda s: sum(s['base'].values())
def scale(s, target):
    f = target / bst(s); s['base'] = {k: max(5, round(v * f)) for k, v in s['base'].items()}
def link(a, b, lvl):
    S[a]['evolve'] = {'to': b, 'level': lvl}
# chains: (ids, target BSTs per stage (None = keep))
CHAINS = [
 ((20, 21, 113), (None, 400, 485)), ((165, 166, 164), (None, 400, 480)), ((44, 45, 131), (None, 400, 495)),
 ((13, 14, 175), (None, 400, 495)), ((60, 61, 152), (None, 400, 495)), ((62, 63, 153), (None, 400, 495)),
 ((111, 112, 79), (None, 400, 500)), ((147, 148, 18), (None, 400, 495)), ((48, 49, 168), (None, 400, 490)),
 ((15, 31, 30), (None, 365, 450)),                         # early line (12/21): lighter
 ((8, 104), (None, 440)), ((9, 163), (None, 430)), ((22, 126), (300, 440)),
]
NEW = [  # new finals on existing 2-stage lines
 dict(id=179, frm=2, name='MOSSTHANE', bst=505, mid=400, ev={'spa': 2, 'hp': 1}, ab=['deep_roots', 'steady_mind'],
      add=[[34, 'timber_slam']], desc='An old guardian of the woods, cloaked in moss and vines. Saplings sprout wherever it rests.',
      look='tall gentle forest guardian creature cloaked in thick green moss, a crown of curling fern fronds, vine-wrapped arms ending in leafy hands, a mossy beard, kind glowing green eyes, sturdy root-like feet'),
 dict(id=180, frm=47, name='CASCADON', bst=500, mid=400, ev={'atk': 3}, ab=['troop_call', 'river_play'],
      add=[[35, 'riptide']], desc='It stands in waterfalls to train. Its mane of white water never stops falling.',
      look='towering upright water brawler with a sleek blue-grey body, a wave-crest mane of falling white water, chest and forearms armoured in river-stone plates, fists wrapped in swirling water, a tail ending in a crashing wave, stern fierce eyes; NOT a realistic otter'),
 dict(id=181, frm=59, name='SENTRIJAY', bst=490, mid=400, ev={'spe': 2, 'atk': 1}, ab=['keen_eye', 'unshaken'],
      add=[[35, 'dive_peck']], desc='Keeps watch from the tallest oak. Its blue crest flares like a flame when danger comes near.',
      look='large crested jay creature with a tall blue crest that flares like a flame, armour-like acorn-cap plates on its shoulders, bright banded wings, sharp watchful eyes, perched upright like a sentry'),
]
for ids, tg in CHAINS:
    if S[ids[-1]].get('regroup'): continue
    root = S[ids[0]]
    for i, sid in enumerate(ids):
        s = S[sid]; s['regroup'] = 1; s['line'] = root['line']; s['stage'] = i
        if tg[i]: scale(s, tg[i])
        if i + 1 < len(ids): link(sid, ids[i + 1], 25 if len(ids) == 2 else (18 if i == 0 else 35))
        else: s.pop('evolve', None)
        if i:  # pool must start with the pre-evolution's pool and add more
            par = S[ids[i - 1]]['abilities']; own = [a for a in s['abilities'] if a not in par]
            s['abilities'] = par + own[:min(4, 10 - len(par))]
    # first stage of a former single: trim its pool to 4 so later stages can add
    if len(root['abilities']) > 4 and root['id'] in (15, 8, 9, 22):
        root['abilities'] = root['abilities'][:4]
        for j in range(1, len(ids)):
            par = S[ids[j - 1]]['abilities']; extra = [a for a in S[ids[j]]['abilities'] if a not in par]
            S[ids[j]]['abilities'] = par + extra[:min(4, 10 - len(par))]
def dk(h, f=.8): h = h.lstrip('#'); return '#' + ''.join('%02x' % int(int(h[i:i + 2], 16) * f) for i in (0, 2, 4))
for n in NEW:
    if n['id'] in S: continue
    m = S[n['frm']]; s = copy.deepcopy(m)
    scale(m, n['mid'])
    s.update(id=n['id'], name=n['name'], stage=m['stage'] + 1, catchRate=45, xp=225, evYield=n['ev'], desc=n['desc'], look=n['look'], regroup=1)
    scale(s, n['bst'] * bst(s) / bst(m) * bst(m) / bst(s))  # = n['bst']
    mv = list(m['moves'])
    for lv, x in n['add']:
        if [lv, x] not in mv: mv.append([lv, x])
    s['moves'] = sorted(mv, key=lambda e: e[0])
    s['abilities'] = m['abilities'] + [a for a in n['ab'] if a not in m['abilities']]
    s.pop('evolve', None); s.pop('bloomer', None)
    if isinstance(s.get('palette'), dict): s['palette'] = {k: (v if k in 'kw' else dk(v)) for k, v in s['palette'].items()}
    m['evolve'] = {'to': n['id'], 'level': 35}
    D['species'].append(s); S[n['id']] = s
D['species'].sort(key=lambda s: s['id'])
json.dump(D, open(p, 'w'), indent=1, ensure_ascii=False)
print('ok', len(D['species']))
