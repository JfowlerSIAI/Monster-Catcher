#!/usr/bin/env python3
"""Validates data/*.json and writes web/data.js. Usage: python3 -I tools/build_data.py <source_dir>"""
import sys, os, json, re
SRC = sys.argv[1]
M = json.load(open(os.path.join(SRC, 'data', 'monsters.json')))
MV = json.load(open(os.path.join(SRC, 'data', 'moves.json')))['moves']
AB = json.load(open(os.path.join(SRC, 'data', 'abilities.json')))['abilities']
NA = json.load(open(os.path.join(SRC, 'data', 'natures.json')))['natures']
IT = json.load(open(os.path.join(SRC, 'data', 'items.json')))
TR = json.load(open(os.path.join(SRC, 'data', 'trainers.json')))['trainers']
QS = json.load(open(os.path.join(SRC, 'data', 'quests.json')))['quests']
TY = json.load(open(os.path.join(SRC, 'data', 'types.json')))
ABILITY_HOOKS = {'entry_lower', 'switch_heal', 'hit_raise', 'ko_raise', 'absorb_type', 'stab_boost', 'sure_hit', 'pinch_stat', 'status_cure', 'full_hp_boost', 'nve_boost', 'contact_lower', 'guts', 'low_hp_boost', 'type_boost', 'night_boost', 'day_boost', 'regen', 'escape', 'contact_recoil', 'contact_poison', 'damage_taken_mult', 'no_stat_drop', 'endure_full', 'stat_mult', 'crit_up', 'status_immune', 'resist_type', 'extra_type', 'ko_heal', 'status_hit_boost', 'se_reduce', 'veil_entry', 'free_switch', 'pass_mend', 'entry_weather', 'entry_screen', 'contact_spikes', 'entry_scout', 'contact_pivot', 'faint_guard', 'speed_boost', 'status_priority', 'first_priority', 'slow_start', 'faint_strike', 'contrary', 'amplify', 'drop_spite', 'unaware', 'bounce_drops', 'copy_rises', 'contact_status', 'status_mirror', 'poison_heal', 'no_confuse', 'max_hits', 'double_effect', 'hustle', 'pressure', 'steady', 'decoy', 'full_guard', 'levitate', 'sure_footing', 'shadow_trap', 'weather_speed', 'weather_heal'}  # v0.47 catalog
EGGS = {'Avian', 'Mammalian', 'Reptilian', 'Mineral', 'Insectoid', 'Botanical', 'Anomalous'}
ids = set(); types = set(TY['types'])
for s in M['species']:
    assert s['id'] not in ids, s['id']; ids.add(s['id'])
    for t in s['types']: assert t in types, (s['name'], t)
    for lv, mv in s['moves']: assert mv in MV, (s['name'], mv)
    for a in s['abilities']: assert a in AB, (s['name'], a)
    assert 1 <= len(set(s['abilities'])) == len(s['abilities']) <= 10, (s['name'], 'ability pool: 1-10 distinct')
    # v0.26.12: abilities = pool; individuals roll 2 (evolves) or 4 (final), checked below
    assert s.get('eggGroups') and 1 <= len(s['eggGroups']) <= 2 and all(e in EGGS for e in s['eggGroups']), (s['name'], 'eggGroups')
    assert 'female' in s and (s['female'] is None or 0 <= s['female'] <= 1), (s['name'], 'female ratio')
    assert 'hiddenAbility' not in s, (s['name'], 'no hidden abilities (Rob v0.16)')
    th = s.get('moveTheme'); assert th and th.get('why'), (s['name'], 'missing moveTheme')
    for mv in [x for _, x in s['moves']] + s['tutor'] + s['seed']: assert MV[mv]['type'] in set(th['can']) | set(s['types']), (s['name'], mv, 'off-theme move type', MV[mv]['type'])
    assert s.get('niche'), (s['name'], 'missing niche dev note')
    assert set(s['base']) == {'hp','atk','def','spa','spd','spe'}, s['name']
    for t in s['tutor'] + s['seed']: assert t in MV, (s['name'], t)
    assert not set(s['tutor']) & set(s['seed']), s['name']
    s['teach'] = s['tutor'] + s['seed']  # any Skill Seed move (tutor or seed list)
    assert set(s['evYield']) <= {'hp','atk','def','spa','spd','spe'}, s['name']
    if isinstance(s['sprite'], list):
        assert len(s['sprite']) == 16, s['name']
        w = 8 if s.get('mirror') else 16
        for r in s['sprite']: assert len(r) == w, (s['name'], r)
        for r in s['sprite']:
            for ch in r: assert ch == '.' or ch in s['palette'], (s['name'], ch)
_SPB = {x['id']: x for x in M['species']}
for x in M['species']:  # v0.41 (Rob): a type-boosting ability needs a damaging level-up move of that type
    _lt = {MV[m]['type'] for _, m in x['moves'] if MV[m]['category'] != 'status'}
    for a in x['abilities']:
        _t = (AB[a].get('params') or {}).get('type')
        assert not (AB[a]['hook'] in ('type_boost', 'low_hp_boost') and _t and _t not in _lt), (x['name'], a, 'boosts', _t, 'but it learns no damaging', _t, 'move')
for x in M['species']:  # v0.26: evolutions keep every earlier ability and add more on top
    if 'evolve' in x:
        c = _SPB[x['evolve']['to']]; assert c['abilities'][:len(x['abilities'])] == x['abilities'] and len(c['abilities']) > len(x['abilities']), (x['name'], '->', c['name'], 'must keep and add abilities')
    assert len(set(x['abilities'])) == len(x['abilities']) and len(x['abilities']) >= (2 if x.get('evolve') else 4) + 2, (x['name'], 'ability pool must be bigger than the roll (Rob v0.26.12: individuals differ)')
    for a in x['abilities']: assert AB[a]['hook'] in ABILITY_HOOKS, (x['name'], a, AB[a]['hook'])
    for a in x['abilities']: assert AB[a]['hook'] != 'extra_type' or len(x['types']) == 2, (x['name'], a, 'extra-type abilities only on dual-type species (Rob v0.26.7: must give a real third type)')
# (Rob 12-14 after review: existing flat damage boosts stay, so no cap is enforced; new abilities are play-shaping)
for x in M['species']:
    for o, nw in (x.get('abilSwap') or {}).items(): assert o in AB and nw in x['abilities'] and o not in x['abilities'], (x['name'], 'abilSwap', o, nw)
for k, it in IT['items'].items():  # Rob v0.26.9: specialty pods (catch + cond) cost $300
    e = it.get('effect', {})
    if e.get('kind') == 'catch' and e.get('cond'): assert it['price'] == 300, (k, 'specialty pods cost 300')
for m in MV.values(): assert m['type'] in types and m['category'] in ('physical','special','status'), m
for r in M['routes'].values():
    b = r.get('band'); assert b and len(b) == 2 and 2 <= b[0] < b[1] <= 100, (r['name'], 'band [min,max] required (v0.26.2)')
    assert 'expected' not in r, (r['name'], 'expected replaced by band')
    for k in ('day', 'night'):
        assert sum(w for _, w in r[k]) == 100, (r['name'], k)
        for i, _ in r[k]: assert i in ids
    for ns in r.get('nightSeason', []) + r.get('daySeason', []):  # v0.25: month-based night tables (v0.30: day too)
        assert all(1 <= mo <= 12 for mo in ns['months']), r['name']
        assert sum(w for _, w in ns['table']) == 100, (r['name'], ns['months'])
        for i, _ in ns['table']: assert i in ids
out = '// Generated by tools/build_data.py from data/*.json. Do not edit.\nconst DATA = ' + json.dumps({'species': [{k: v for k, v in s.items() if k not in ('niche', 'moveTheme', 'look', 'learnAdded')} for s in M['species']], 'moves': MV, 'abilities': AB, 'natures': NA, 'items': IT['items'], 'shops': IT['shops'], 'pickups': IT['pickups'], 'hiddenPickups': IT['hiddenPickups'], 'legacyPickups': IT['legacyPickups'], 'wildHeld': IT.get('wildHeld', []), 'trainers': TR, 'quests': QS, 'legacyItems': IT['legacy'], 'currency': IT['currency'], 'routes': M['routes'], 'types': TY}, separators=(',', ':')) + ';\n'
open(os.path.join(SRC, 'web', 'data.js'), 'w').write(out)
assert len(NA) == 25
for v in list(IT['pickups'].values()) + list(IT['legacy'].values()): assert v in IT['items'], v
for sh in IT['shops'].values():
    for i in sh: assert i in IT['items'], i
# evolution-level rule: an evolved form can't appear below the level it evolves at
MINLV = {}
for s_ in M['species']:
    ev = s_.get('evolve')
    if ev: MINLV[ev['to']] = max(MINLV.get(ev['to'], 1), ev['level'])
for _ in range(5):
    for s_ in M['species']:
        ev = s_.get('evolve')
        if ev and s_['id'] in MINLV: MINLV[ev['to']] = max(MINLV[ev['to']], MINLV[s_['id']])
for r in M['routes'].values():
    for tb in [r['day'], r['night']] + [ns['table'] for ns in r.get('nightSeason', []) + r.get('daySeason', [])]:
        for i, _ in tb: assert MINLV.get(i, 1) <= r['levels'][1], (r['name'], 'species', i, 'evolves at', MINLV.get(i), 'above route max', r['levels'][1])
for tid, t in TR.items():
    if t.get('underLevelOk'): continue
    for sid, lv in t['team']: assert lv >= MINLV.get(sid, 1), ('trainer', tid, 'species', sid, 'Lv', lv, 'below evolution level', MINLV.get(sid))
print('ok', len(M['species']), 'species', len(out), 'bytes')

for v in IT['hiddenPickups'].values(): assert v in IT['items'], v
HOOKS = {'heal_berry', 'cure_berry', 'regen', 'type_boost', 'choice', 'survive'}
for k, it in IT['items'].items():
    if it['effect']['kind'] == 'hold': assert it['effect']['hold']['hook'] in HOOKS, k; assert it['use'] == 'field', k
for k, _ in IT.get('wildHeld', []): assert IT['items'][k]['effect']['kind'] == 'hold', k
for old, new in IT['legacyPickups'].items(): assert new in IT['pickups'] or new in IT['hiddenPickups'], new
SP_IDS = {s['id'] for s in M['species']} if isinstance(M['species'], list) else {int(k) for k in M['species']}
for tid, t in TR.items():
    for k in ('class', 'name', 'area', 'x', 'y', 'dir', 'sight', 'sprite', 'pay', 'team', 'before', 'lose', 'after'): assert k in t, (tid, k)
    assert t['dir'] in ('up', 'down', 'left', 'right'), tid
    assert 1 <= len(t['team']) <= 6, tid
    for sid, lv in t['team']: assert sid in SP_IDS and 1 <= lv <= 100, (tid, sid, lv)
# alternate lines (altLines in monsters.js): [{when, lines, set}]; `when` keys must match COND in monsters.js
_L = lambda v: v if isinstance(v, list) else [v]
_I = lambda lo, hi: lambda v: all(isinstance(x, int) and not isinstance(x, bool) and lo <= x <= hi for x in _L(v))
NB = lambda: len({t['badge'] for t in TR.values() if t.get('badge')})  # badges the trainers award; needing more can never hold (an upper limit above it always does, which is harmless)
COND = {'months': _I(1, 12), 'hours': lambda v: _I(0, 23)(v) and len(_L(v)) <= 2, 'dow': _I(0, 6), 'badges': lambda v: _I(0, NB())(v), 'badgesMax': _I(0, 8), 'allBadges': lambda v: isinstance(v, bool), 'seen': _I(0, 9999),
        'date': lambda v: all(isinstance(d, str) and re.fullmatch(r'(1[0-2]|0?[1-9])-(3[01]|[12][0-9]|0?[1-9])', d) for d in _L(v)),
        'weather': lambda v: all(w in (None, 'rain', 'sand', 'sun', 'snow') for w in _L(v)), 'night': lambda v: isinstance(v, bool), 'rematch': lambda v: isinstance(v, bool),
        'has': lambda v: v in {t['badge'] for t in TR.values() if t.get('badge')}, 'flag': lambda v: isinstance(v, str) and v, 'flagNot': lambda v: isinstance(v, str) and v,
        'quest': lambda v: v in QS, 'questNot': lambda v: v in QS, 'chance': lambda v: isinstance(v, (int, float)) and 0 < v <= 1}
def check_alts(where, alts, extra=()):
    assert isinstance(alts, list), (where, 'alts must be a list of {when, lines, set}')
    for a in alts:
        assert isinstance(a, dict) and set(a) <= {'when', 'lines', 'set'}, (where, 'alt keys are when, lines, set', a)
        assert isinstance(a.get('lines'), list) and a['lines'] and all(isinstance(l, str) and l.strip() for l in a['lines']), (where, 'alt lines must be a non-empty list of non-empty strings', a)
        w = a.get('when') or {}; assert isinstance(w, dict), (where, 'when must be an object', a)
        for k, v in w.items(): assert k in COND and (k != 'rematch' or 'rematch' in extra) and COND[k](v), (where, 'bad when key or value', k, v)
        assert 'set' not in a or (isinstance(a['set'], str) and a['set']), (where, 'set must be a flag key', a)
for tid, t in TR.items():
    for k in ('before', 'lose', 'after'):
        if k + 'Alt' in t: check_alts((tid, k + 'Alt'), t[k + 'Alt'], ('rematch',))
SPIDS = {sp['id'] for sp in M['species']}
WITNESS_FLAGS = {'launch_seen'}  # flags the game counts that a witness quest may wait on (launch_seen: launches watched, set in game.js)
WITNESS = {'flag': lambda v: v in WITNESS_FLAGS,
           'seen': lambda v: isinstance(v, int) and not isinstance(v, bool) and 1 <= v <= len(SPIDS)}
tiles, persons = {}, {}
for qid, q in QS.items():
    assert q['type'] in ('show', 'give', 'deliver', 'witness'), qid
    for k in ('title', 'npc', 'ask', 'remind', 'thanks', 'after', 'reward'): assert k in q, (qid, k)
    if q['type'] == 'show': assert q['species'] in SPIDS, qid
    if q['type'] == 'give': assert q['item'] in IT['items'], qid
    if q['type'] == 'deliver': assert 'to' in q and 'deliverLines' in q, qid
    if 'parcel' in q: assert q['type'] == 'deliver' and isinstance(q['parcel'], str) and re.fullmatch(r"[A-Z][A-Z' ]{2,15}", q['parcel']), (qid, 'parcel: what the deliver quest hands over, in caps, 3-16 characters')
    if q['type'] == 'witness':  # done once `when` holds: something the game counts
        w = q.get('when'); assert isinstance(w, dict) and w and all(k in WITNESS and WITNESS[k](v) for k, v in w.items()), (qid, 'witness `when` takes flag (one of WITNESS_FLAGS) and/or seen (an Index count)', w)
        assert isinstance(q.get('goal'), str) and re.fullmatch(r'[ -~]{3,30}', q['goal']), (qid, 'witness needs a `goal` for the quest log, up to 30 characters')
    else: assert 'when' not in q and 'goal' not in q, (qid, 'when and goal are for witness quests')
    if 'needs' in q:  # opens once that quest is done (a delivery: delivered)
        assert q['needs'] in QS and q['needs'] != qid, (qid, 'needs: an existing quest id', q['needs'])
        seen_ids, n = {qid}, q['needs']
        while n: assert n not in seen_ids, (qid, 'needs goes round in a circle'); seen_ids.add(n); n = QS[n].get('needs')
    for who in (q['npc'], q.get('to')):
        if not who: continue
        for k in ('area', 'x', 'y', 'sprite', 'name'): assert k in who, (qid, 'quest person needs', k)
        assert who.get('dir', 'down') in ('up', 'down', 'left', 'right') and who.get('resident', False) in (True, False), (qid, who['name'])
        assert len(who['name']) <= 14, (qid, who['name'], 'quest log fits names up to 14 characters')
        if 'person' in who:  # one person across roles (and their spots in QUEST_ALSO, monsters.js); a shared name alone is two people
            assert isinstance(who['person'], str) and re.fullmatch(r'[a-z]+', who['person']) and persons.setdefault(who['person'], who['name']) == who['name'], (qid, who['name'], 'person: a lowercase id, the same name on every role')
        t = (who['area'], who['x'], who['y']); assert t not in tiles, (qid, 'stands on the same tile as', tiles.get(t)); tiles[t] = qid
    assert len(q['title']) <= 28, (qid, 'quest log fits titles up to 28 characters')
    if 'item' in q['reward']: assert q['reward']['item'] in IT['items'], qid
    for k in ('ask', 'remind', 'thanks', 'after'):
        if k + 'Alt' in q: check_alts((qid, k + 'Alt'), q[k + 'Alt'])
    if 'toAfterAlt' in q: assert 'to' in q, (qid, 'toAfterAlt is for deliver quests'); check_alts((qid, 'toAfterAlt'), q['toAfterAlt'])  # recipient, after delivery
print('quests ok:', len(QS))
print('trainers ok:', len(TR))
