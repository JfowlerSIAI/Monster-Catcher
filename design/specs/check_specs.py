#!/usr/bin/env python3
"""Validates design/specs/areas/*.md against source/data. Usage: python3 -I design/specs/check_specs.py (from the repo root)."""
import glob, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', '..', 'source', 'data')
J = lambda f: json.load(open(os.path.join(DATA, f)))
MON = {s['id']: s for s in J('monsters.json')['species']}; MV = J('moves.json')['moves']; IT = J('items.json'); ITEMS = set(IT['items'])
TR = J('trainers.json')['trainers']; QS = J('quests.json')['quests']; TYPES = set(J('types.json')['types']); AB = J('abilities.json')['abilities']
SPRITES = {t['sprite'] for t in TR.values()}
BUILT = {'sugarsand', 'town', 'trail', 'gate', 'beacon', 'beach', 'grove', 'lagoon', 'ridge', 'cape', 'beachline', 'launch', 'river', 'river_n', 'reef', 'bone', 'spirit', 'fort', 'starlight', 'cane', 'lox', 'bigwater', 'prairie', 'scrub', 'silverrun', 'springrun', 'suwannee', 'falls', 'prairieton'}
errs = []; warn = []
def bad(f, *a): errs.append(f + ': ' + ' '.join(map(str, a)))
specs = {}
for p in sorted(glob.glob(os.path.join(HERE, 'areas', '*.md'))):
    f = os.path.basename(p); blocks = re.findall(r'```json\n(.*?)```', open(p).read(), re.S)
    if len(blocks) != 1: bad(f, 'needs exactly one json block, has', len(blocks)); continue
    try: specs[f] = json.loads(blocks[0])
    except ValueError as e: bad(f, 'json', e)
new_sp = {}
for f, s in specs.items():
    for x in s.get('species', []):
        if s.get('id') in BUILT and x['id'] in MON: continue  # already shipped
        assert x['id'] not in MON and x['id'] not in new_sp, x; new_sp[x['id']] = x
        if any(m['name'] == x['name'] for m in MON.values()): bad(f, 'name taken', x['name'])
KNOWN = set(MON) | set(new_sp)
MINLV = {}
for _ in range(4):
    for i in KNOWN:
        e = MON[i].get('evolve') if i in MON else (dict(to=new_sp[i]['evolve'][0], level=new_sp[i]['evolve'][1]) if new_sp[i]['evolve'] else None)
        if e: MINLV[e['to']] = max(MINLV.get(e['to'], 1), e['level'], MINLV.get(i, 1))
def table(f, name, t, top=None):
    if sum(w for _, w in t) != 100: bad(f, name, 'sums to', sum(w for _, w in t))
    if len({i for i, _ in t}) != len(t): bad(f, name, 'duplicate species')
    for i, _ in t:
        if i not in KNOWN: bad(f, name, 'unknown species', i)
        elif top and MINLV.get(i, 1) > top: bad(f, name, 'species', i, 'evolves at', MINLV[i], '> levels max', top)
def team(f, tid, t):
    for i, lv in t:
        if i not in KNOWN: bad(f, tid, 'unknown species', i)
        elif lv < MINLV.get(i, 1): bad(f, tid, i, 'Lv', lv, 'below evolution level', MINLV[i])
def sets(f, who, ss, lv):
    for i, ms in ss.items():
        s = MON[int(i)]; legal = {m for l, m in s['moves'] if l <= lv} | set(s['tutor']) | set(s['seed'])
        for m in ms:
            if m not in legal: bad(f, who, s['name'], 'cannot know', m)
        if len(ms) > 6: bad(f, who, i, 'more than 6 moves')
def forms(i):
    out = [i]
    while MON[i].get('evolve'): i = MON[i]['evolve']['to']; out.append(i)
    return out
new_items = {k for s in specs.values() for k in s.get('shop', {}).get('items', {})}
OK = ITEMS | new_items; tids = {}; qids = {}; areas = {s['id']: (f, s) for f, s in specs.items() if 'id' in s}
beats = {b for s in specs.values() for b in s.get('beats', {})}
def item(f, w, i):
    if i not in OK: bad(f, w, 'unknown item', i)
def addt(f, tid, sprite):
    built = tid in TR and (TR[tid].get('beat') or TR[tid].get('area') == specs[f].get('id'))  # this spec already shipped
    if (tid in TR and not built) or tid in tids: bad(f, 'trainer id taken', tid)
    tids[tid] = f
    if sprite not in SPRITES: bad(f, tid, 'sprite', sprite)
for f, s in specs.items():
    for k, r in s.get('routes', {}).items():
        for part in ('day', 'night'): table(f, k + '.' + part, r[part], r['levels'][1])
        for part in ('daySeason', 'nightSeason'):
            for x in r.get(part, []): table(f, k + '.' + part, x['table'], r['levels'][1])
        if not 2 <= r['band'][0] < r['band'][1] <= 100: bad(f, 'band', r['band'])
    for grp in ('trainers', 'campus'):
        for tid, t in s.get(grp, {}).items():
            if len(t) != 6: bad(f, tid, 'needs 6 fields'); continue
            addt(f, tid, t[2]); team(f, tid, t[4])
            wild = {i for r in s.get('routes', {}).values() for tb in (r['day'], r['night']) for i, _ in tb}
            for i, _ in t[4]:
                if i in wild and grp == 'trainers': warn.append(f'{f}: {tid} uses {i}, wild here')
    g = s.get('gym')
    if g:
        addt(f, g['leader'], 'keeper'); item(f, 'gift', g['gift']); item(f, 'aceItem', g['aceItem']); item(f, 'teamItem', g['teamItem'][1])
        ids = {i for p in g['poolTiers'].values() for i in p}
        for i in ids:
            if MINLV.get(i, 1) > 1: bad(f, 'gym pool: use first stage, not', i)
            fin = str(forms(i)[-1])
            if fin not in g['sets']: bad(f, 'no set for', fin, MON[int(fin)]['name'])
        for i in g['sets']:
            if int(i) not in {x for j in ids for x in forms(j)}: bad(f, 'set for species not in pool', i)
        sets(f, 'gym', g['sets'], 94)
        for i, ab in g.get('abil', {}).items():
            for a in ab:
                if a not in MON[int(i)]['abilities']: bad(f, 'abil', a, 'not in pool of', MON[int(i)]['name'])
        for tid, t in g['support'].items():
            addt(f, tid, t[2])
            for i in t[3]:
                if i not in ids: warn.append(f'{f}: support {tid} uses {i} outside the leader pool')
        # pool must not be wild in this town's neighbors
        for e in s['exits']:
            n = areas.get(e[2]); r = n and n[1].get('routes', {}).get(e[2])
            if r and not s.get('gate', {}).get(e[2]):
                w = {i for tb in (r['day'], r['night']) for i, _ in tb}; hit = [i for i in ids if set(forms(i)) & w]
                if hit: bad(f, 'gym species wild next door in', e[2], hit)
    for who, t in s.get('league', {}).items():
        addt(f, who, t['sprite']); team(f, who, t['team']); sets(f, who, t['sets'], min(l for _, l in t['team'])); item(f, who, t['aceItem'])
    for qid, q in s.get('quests', {}).items():
        if qid in QS or qid in qids: bad(f, 'quest id taken', qid)
        qids[qid] = f
        if q[0] == 'show' and q[3] not in KNOWN: bad(f, qid, 'species')
        if q[0] == 'give': item(f, qid, q[3])
        if q[0] == 'deliver' and q[3].split('@')[1] not in BUILT | set(areas): bad(f, qid, 'area', q[3])
        if 'item' in q[4]: item(f, qid, q[4]['item'])
    sh = s.get('shop', {})
    for i in sh.get('extra', []) + sh.get('seeds', []) + s.get('cafe', {}).get('stock', []) + s.get('gifts', {}).get('stock', []) + s.get('pickups', []) + s.get('hidden', []): item(f, 'stock', i)
    for k, v in sh.get('items', {}).items():
        if k in ITEMS and s.get('id') not in BUILT: bad(f, 'item exists already', k)
        if k.startswith('skill_'):
            m = k[6:]
            if m not in MV: bad(f, 'no such move', m)
            elif not any(m in x['tutor'] + x['seed'] or any(m == y for _, y in x['moves']) for x in MON.values()): bad(f, 'nobody learns', m)
        elif 'boost' in v and v['boost'] not in TYPES or any(t not in TYPES for t in v.get('pod', [])): bad(f, k, 'type')
    for b, v in s.get('beats', {}).items():
        for n in v['need'].get('beats', []):
            if n not in beats: bad(f, b, 'needs unknown beat', n)
        if v['battle'] and v['battle'] not in {t for x in specs.values() for t in list(x.get('trainers', {})) + list(x.get('league', {}))}: bad(f, b, 'battle', v['battle'])
    for k, t in s.get('storm', {}).items(): table(f, 'storm.' + k, t)
    W, H = s.get('size', (0, 0)); seen = {}
    for side, a, other, os_, b in s.get('exits', []):
        lim = W if side in 'NS' else H
        if not 2 <= a <= lim - 4: bad(f, 'exit outside the map', side, a)
        if any(x[0] == side and abs(x[1] - a) < 4 for x in seen): bad(f, 'exits too close', side, a)
        seen[(side, a)] = 1
        if {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}[side] != os_: bad(f, 'sides do not face', side, os_)
        if other in areas:
            if [os_, b, s['id'], side, a] not in areas[other][1]['exits']: bad(f, 'no matching exit in', other)
        elif other not in BUILT: bad(f, 'exit to unknown area', other)
wild_now = {i for s in specs.values() for r in s.get('routes', {}).values() for k in ('day', 'night') for i, _ in r[k]} | {i for r in J('monsters.json')['routes'].values() for k in ('day', 'night') for i, _ in r[k]}
wild_now |= {i for s in specs.values() for r in s.get('routes', {}).values() for x in r.get('daySeason', []) for i, _ in x['table']}
season = {i for r in J('monsters.json')['routes'].values() for x in r.get('daySeason', []) + r.get('nightSeason', []) for i, _ in x['table']}
reach = {j for i in wild_now | season | {1} for j in ([i] if i in new_sp else forms(i))} | {s['legend']['species'] for s in specs.values() if 'legend' in s}
miss = [f"{i} {MON[i]['name']}" for i in MON if i not in reach]
shipped_rooms = BUILT | {'gym1', 'gym2', 'gym3', 'gym4'}
for f, s in specs.items():  # old saves: no shipped id reused, no gate on an area that is open today, beats reachable from any badge count
    for i in [s.get('id'), s.get('gym', {}).get('area'), s.get('cave', {}).get('id')] + [t['room'] for t in s.get('league', {}).values()]:
        if i in shipped_rooms: bad(f, 'area id already shipped', i)
    if s.get('id') in BUILT and s.get('gate'): bad(f, 'gates a shipped area')
    for b, v in s.get('beats', {}).items():
        if set(v['need']) - {'badges', 'beats', 'champion', 'legendDone'}: bad(f, b, 'needs something other than a count or a flag')
need = {b: v['need'] for s in specs.values() for b, v in s.get('beats', {}).items()}
for n in range(1, 9):  # a save that already has n badges must be able to finish every beat open at n
    done = set()
    for _ in need: done |= {b for b, r in need.items() if r.get('badges', 0) <= n and not r.get('champion') and not r.get('legendDone') and set(r.get('beats', [])) <= done}
    if n in (2, 3): print(f'save with {n} badges can play beats:', len(done))
    if 'b1_lab' not in done: bad('beats', 'first beat unreachable at', n)
if n == 8 and [b for b, r in need.items() if b not in done and not (r.get('champion') or r.get('legendDone'))]: bad('beats', 'some never open')
made = set(ITEMS); LATER = {('10', 'sparring_tape'), ('16', 'neon_pod')}  # the area file says to create these early
for f, s in specs.items():  # build order: an item must exist by the time an area uses it
    made |= set(s.get('shop', {}).get('items', {})); g = s.get('gym', {})
    use = s.get('pickups', []) + s.get('hidden', []) + s.get('shop', {}).get('extra', []) + s.get('shop', {}).get('seeds', []) + s.get('gifts', {}).get('stock', []) + [q[4]['item'] for q in s.get('quests', {}).values() if 'item' in q[4]] + [q[3] for q in s.get('quests', {}).values() if q[0] == 'give'] + ([g['gift'], g['aceItem'], g['teamItem'][1]] if g else [])
    for i in use:
        if i not in made and (f[:2], i) not in LATER: bad(f, 'uses', i, 'before a later area creates it')
print('specs', len(specs), '| trainers', len(tids), '| quests', len(qids), '| new items', len(new_items), '| new species', len(new_sp))
print('species never obtainable:', miss or 'none')
for w in warn: print('note', w)
for e in errs: print('FAIL', e)
print('OK' if not errs else f'{len(errs)} problems'); sys.exit(bool(errs))
