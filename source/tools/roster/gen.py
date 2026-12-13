#!/usr/bin/env python3
"""v0.28 roster generator: adds the new Sabalia species, moves and abilities to data/*.json. Idempotent (skips existing)."""
import sys, json, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from newmoves import M as NEWMOVES
from plans import P
import spec1, spec2, spec3, spec4, spec5
SRC = sys.argv[1]
J = lambda f: json.load(open(os.path.join(SRC, 'data', f)))
MON, MVF, ABF = J('monsters.json'), J('moves.json'), J('abilities.json')
MV, AB = MVF['moves'], ABF['abilities']
for k, (nm, ty, cat, pw, acc, pp, ef, ds) in NEWMOVES.items():
    if k not in MV: MV[k] = {'name': nm, 'type': ty, 'category': cat, 'power': pw, 'accuracy': acc, 'pp': pp, 'effect': ef, 'desc': ds}
def addab(k, name, hook, params, desc):
    if k not in AB: AB[k] = {'name': name, 'desc': desc, 'hook': hook, 'params': params or {}}
GEN = [  # generic fillers for the new types
 ('steel_core', 'STEEL CORE', 'type_boost', {'type': 'Steel', 'mult': 1.2}, 'Powers up Steel moves.'),
 ('iron_rally', 'IRON RALLY', 'low_hp_boost', {'type': 'Steel', 'mult': 1.5}, 'Powers up Steel moves when HP is low.'),
 ('plated', 'PLATED', 'damage_taken_mult', {'mult': 0.8, 'category': 'special'}, 'Metal plating softens special hits.'),
 ('brawler', 'BRAWLER', 'type_boost', {'type': 'Fighting', 'mult': 1.2}, 'Powers up Fighting moves.'),
 ('fight_rally', 'FIGHT RALLY', 'low_hp_boost', {'type': 'Fighting', 'mult': 1.5}, 'Powers up Fighting moves when HP is low.'),
 ('haunting', 'HAUNTING', 'type_boost', {'type': 'Ghost', 'mult': 1.2}, 'Powers up Ghost moves.'),
 ('grave_rally', 'GRAVE RALLY', 'low_hp_boost', {'type': 'Ghost', 'mult': 1.5}, 'Powers up Ghost moves when HP is low.'),
 ('cursed_touch', 'CURSED TOUCH', 'contact_lower', {'stat': 'atk', 'chance': 30}, 'A cold touch may lower the ATTACK of foes that make contact.'),
 ('dragon_heart', 'DRAGON HEART', 'type_boost', {'type': 'Dragon', 'mult': 1.2}, 'Powers up Dragon moves.'),
 ('wyrm_rally', 'WYRM RALLY', 'low_hp_boost', {'type': 'Dragon', 'mult': 1.5}, 'Powers up Dragon moves when HP is low.'),
 ('frost_edge', 'FROST EDGE', 'type_boost', {'type': 'Ice', 'mult': 1.2}, 'Powers up Ice moves.'),
 ('frost_rally', 'FROST RALLY', 'low_hp_boost', {'type': 'Ice', 'mult': 1.5}, 'Powers up Ice moves when HP is low.'),
 ('kindling', 'KINDLING', 'type_boost', {'type': 'Fire', 'mult': 1.2}, 'Powers up Fire moves.'),
 ('night_edge', 'NIGHT EDGE', 'type_boost', {'type': 'Dark', 'mult': 1.2}, 'Powers up Dark moves.'),
 ('dusk_rally', 'DUSK RALLY', 'low_hp_boost', {'type': 'Dark', 'mult': 1.5}, 'Powers up Dark moves when HP is low.'),
 ('volt_rally', 'VOLT RALLY', 'low_hp_boost', {'type': 'Electric', 'mult': 1.5}, 'Powers up Electric moves when HP is low.'),
 ('static_cling', 'STATIC CLING', 'contact_lower', {'stat': 'spe', 'chance': 30}, 'Static may lower the SPEED of foes that make contact.'),
 ('gale_rally', 'GALE RALLY', 'low_hp_boost', {'type': 'Flying', 'mult': 1.5}, 'Powers up Flying moves when HP is low.'),
 ('venom_rally', 'VENOM RALLY', 'low_hp_boost', {'type': 'Poison', 'mult': 1.5}, 'Powers up Poison moves when HP is low.'),
 ('mind_rally', 'MIND RALLY', 'low_hp_boost', {'type': 'Psychic', 'mult': 1.5}, 'Powers up Psychic moves when HP is low.'),
 ('pixie_rally', 'PIXIE RALLY', 'low_hp_boost', {'type': 'Fairy', 'mult': 1.5}, 'Powers up Fairy moves when HP is low.'),
 ('dirt_rally', 'DIRT RALLY', 'low_hp_boost', {'type': 'Ground', 'mult': 1.5}, 'Powers up Ground moves when HP is low.'),
 ('last_stand', 'LAST STAND', 'low_hp_boost', {'type': 'Normal', 'mult': 1.5}, 'Powers up Normal moves when HP is low.'),
 ('tough_hide', 'TOUGH HIDE', 'damage_taken_mult', {'mult': 0.8}, 'A tough hide softens physical hits.'),
 ('steady_mind', 'STEADY MIND', 'stat_mult', {'stat': 'spd', 'mult': 1.2}, 'Calm and steady: SP. DEF x1.2 in battle.'),
 ('grit', 'GRIT', 'guts', {'stat': 'atk', 'mult': 1.5}, 'Fights harder when hurt: ATTACK x1.5 while it has a status problem.'),
 ('calm_waters', 'CALM WATERS', 'regen', {'fraction': 0.0625}, 'Rests in the water: restores a little HP each turn.'),
 ('adrenaline', 'ADRENALINE', 'pinch_stat', {'stat': 'spe', 'mult': 1.5}, 'A rush when cornered: SPEED x1.5 at low HP.'),
 ('brace', 'BRACE', 'hit_raise', {'stat': 'def', 'category': 'physical'}, 'Braces after a blow: DEFENSE rises when hit by a physical move.'),
 ('first_strike', 'FIRST STRIKE', 'full_hp_boost', {'mult': 1.3}, 'Opens hard: 1.3x damage against foes at full HP.'),
 ('photosynth', 'PHOTOSYNTH', 'regen', {'fraction': 0.0625}, 'Soaks up light: restores a little HP each turn.'),
]
GEN = [g for g in GEN if g[0] != 'bulky']
for g in GEN: addab(*g)
TYPEFILL = {
 'Normal': ['last_stand', 'tough_hide', 'scavenger', 'adrenaline', 'quick_feet', 'brace', 'unshaken'],
 'Fire': ['kindling', 'ember_rally', 'magma_core', 'sun_lover'],
 'Water': ['tide_rally', 'dew_drink', 'water_veil', 'calm_waters'],
 'Grass': ['green_rally', 'photosynth', 'deep_roots', 'waxy_leaves'],
 'Electric': ['live_wire', 'volt_rally', 'charge_sink', 'static_cling', 'bright_mind'],
 'Ice': ['frost_edge', 'frost_rally', 'frost_proof', 'thick_blubber'],
 'Fighting': ['brawler', 'fight_rally', 'grit', 'unshaken', 'keen_eye'],
 'Poison': ['venom_sac', 'venom_rally', 'barbed', 'poison_proof', 'prey_sense'],
 'Ground': ['burrower', 'dirt_rally', 'sand_binder', 'stone_body'],
 'Flying': ['breezy', 'gale_rally', 'swoop', 'first_strike', 'keen_eye'],
 'Psychic': ['echo_sense', 'mind_rally', 'bright_mind', 'steady_mind'],
 'Bug': ['hive_rally', 'prey_sense', 'adrenaline', 'pincer'],
 'Rock': ['rock_rally', 'stone_body', 'bedrock', 'hard_shell', 'brace'],
 'Ghost': ['haunting', 'grave_rally', 'cursed_touch', 'first_strike'],
 'Dragon': ['dragon_heart', 'wyrm_rally', 'hard_shell', 'feeding_frenzy'],
 'Dark': ['night_edge', 'dusk_rally', 'first_strike', 'prey_sense', 'keen_eye'],
 'Steel': ['steel_core', 'iron_rally', 'plated', 'stone_body', 'hard_shell'],
 'Fairy': ['fairy_glow', 'pixie_rally', 'steady_mind', 'gentle_giant'],
}
ROLEFILL = {'PS': ['quick_feet', 'keen_eye', 'feeding_frenzy', 'pincer'], 'FR': ['quick_feet', 'keen_eye', 'first_strike', 'adrenaline'], 'SS': ['bright_mind', 'first_strike', 'adrenaline'],
 'PW': ['stone_body', 'bedrock', 'tough_hide', 'brace', 'unshaken'], 'SW': ['steady_mind', 'waxy_leaves', 'bedrock'], 'PT': ['pincer', 'grit', 'tough_hide', 'scavenger'],
 'ST': ['bright_mind', 'steady_mind', 'bedrock'], 'MX': ['keen_eye', 'quick_feet', 'unshaken'], 'BW': ['bedrock', 'tough_hide', 'steady_mind', 'unshaken'], 'SP': ['gentle_giant', 'steady_mind', 'unshaken']}
PROF = {'PS': (.9, 1.3, .8, .6, .8, 1.4), 'SS': (.9, .6, .8, 1.35, .9, 1.3), 'PW': (1.1, .9, 1.5, .6, 1.0, .6), 'SW': (1.1, .6, .9, .95, 1.5, .6),
 'PT': (1.2, 1.35, 1.1, .6, .9, .7), 'ST': (1.1, .6, 1.0, 1.35, 1.1, .7), 'MX': (1.0, 1.1, .9, 1.1, .9, 1.0), 'FR': (.8, 1.15, .7, 1.05, .7, 1.5),
 'BW': (1.4, .8, 1.15, .7, 1.1, .5), 'SP': (1.2, .8, 1.0, .9, 1.1, .9)}
STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe']
import hashlib
def stats(bst, prof, key=''):
    w = [x * (1 + (int(hashlib.md5((key + st).encode()).hexdigest(), 16) % 31 - 15) / 100) for x, st in zip(PROF[prof], STATS)]; s = sum(w); v = [max(20, round(bst * x / s)) for x in w]
    v[STATS.index(max(zip(w, STATS))[1])] += bst - sum(v)
    return dict(zip(STATS, v))
use = collections.Counter(a for s in MON['species'] for a in s['abilities'])
def pick(cands, have, n):
    out = []
    for _ in range(n):
        c = [a for a in dict.fromkeys(cands) if a not in have and a not in out and a in AB]
        if not c: break
        a = min(c, key=lambda a: (use[a], cands.index(a))); out.append(a); use[a] += 1
    return out
SKILL = {it['effect']['move'] for k, it in J('items.json')['items'].items() if k.startswith('skill_') and it['effect'].get('kind') == 'teach'}
def rows(s): return s.strip('\n').split('\n')
existing = {s['name'] for s in MON['species']}
nid = max(s['id'] for s in MON['species']) + 1
added = []
for L in spec1.R + spec2.R + spec3.R + spec4.R + spec5.R:
    if L['names'][0] in existing: continue
    n = len(L['names']); ids = list(range(nid, nid + n)); nid += n
    if L['sig'][0] not in AB: addab(L['sig'][0], L['sig'][1], L['sig'][2], L['sig'][3], L['sig'][4])
    # learnset levels
    mv = L['moves']; E = L['evo'][-1] if L['evo'] else 30
    maxL = min(52, max(38, E + 14)); k = len(mv)
    lv = [1, 1] + [round(3 + (i - 2) / max(1, k - 3) * (maxL - 3)) for i in range(2, k)]
    base_moves = [[a, b] for a, b in zip(lv, mv)]
    for m in mv + L['final']: assert m in MV, (L['key'], m)
    # ability pools
    pools = []
    t0 = L['types'][0]; pool = [L['sig'][0]]
    cand = sum([TYPEFILL[t] for t in t0], []) + ROLEFILL[L['prof']]
    pool += pick(cand, pool, (3 if n > 1 else 5))
    pools.append(list(pool))
    for st in range(1, n):
        tt = L['types'][st]; cand = sum([TYPEFILL[t] for t in tt], []) + ROLEFILL[L['prof']] + sum([TYPEFILL[t] for t in t0], [])
        pool = pool + pick(cand, pool, 4 if st == n - 1 else 2); pools.append(list(pool))
    can = set()
    for st in range(n):
        tys = L['types'][st]
        ms = base_moves + ([[L['evo'][st - 1], m] for m in L['final']] if st == n - 1 and n > 1 else ([[maxL, m] for m in L['final']] if n == 1 else []))
        ms = sorted(ms, key=lambda x: x[0])
        can |= {MV[m]['type'] for _, m in ms}
    allmv = set(mv + L['final'])
    seed = list(L['seed']) + [m for m in sorted(SKILL) if MV[m]['type'] in can and m not in allmv][:2]
    for st in range(n):
        tys = L['types'][st]; bst = L['bst'][st]; final = st == n - 1
        ms = base_moves + ([[L['evo'][st - 1], m] for m in L['final']] if final and n > 1 else ([[maxL, m] for m in L['final']] if n == 1 else []))
        ms = sorted(ms, key=lambda x: x[0])
        b = stats(bst, L['prof'], L['key'])
        top = sorted(STATS, key=lambda s: -b[s])
        evy = {top[0]: 1} if (st == 0 and n > 1) else ({top[0]: 2} if not (final and n == 3) else {top[0]: 2, top[1]: 1})
        if n == 1: evy = {top[0]: 2}
        cr = L['catch'] or (190 if st == 0 and n > 1 and bst < 262 else 150 if st == 0 and n > 1 else 90 if not final else 45 if n > 1 else (90 if bst < 450 else 45))
        xp = round(bst / (4.6 if st == 0 and n > 1 else 3.3 if not final else 2.6 if n > 1 else 2.9))
        if L['plan3']: plan = L['plan3'][st]
        else: plan = L['plan'] + ('_L' if (final or st > 0) else '_s') if n > 1 else L['plan'] + '_L'
        half = rows(P[plan])
        if n == 3 and final: half = [r.replace('A', 'B') if y % 4 == 1 and y > 4 else r for y, r in enumerate(half)]
        A, a, B = L['col']
        sp = {'id': ids[st], 'name': L['names'][st], 'line': L['key'], 'stage': st, 'types': tys, 'base': b, 'catchRate': cr, 'xp': xp}
        if not final: sp['evolve'] = {'to': ids[st + 1], 'level': L['evo'][st]}
        sp.update({'home': L['home'] + ' - not yet wild', 'moves': ms, 'desc': L['desc'][st], 'mirror': True,
                   'palette': {'k': '#24282e', 'A': A, 'a': a, 'B': B, 'w': '#ffffff'}, 'sprite': half, 'abilities': pools[st], 'evYield': evy,
                   'tutor': list(L['tutor']), 'seed': seed, 'niche': L['niche'], 'moveTheme': {'can': sorted(can), 'why': L['why']},
                   'eggGroups': L['eggs'], 'female': L['fem']})
        if L['night']: sp['night'] = True
        MON['species'].append(sp); added.append(sp)
json.dump(MON, open(os.path.join(SRC, 'data', 'monsters.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(MVF, open(os.path.join(SRC, 'data', 'moves.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(ABF, open(os.path.join(SRC, 'data', 'abilities.json'), 'w'), indent=1, ensure_ascii=False)
print('added', len(added), 'species; total', len(MON['species']), 'moves', len(MV), 'abilities', len(AB))
