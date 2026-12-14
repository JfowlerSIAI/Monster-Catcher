"""v0.43 move pool expansion #2: moves for the new battle mechanics (status conditions, multi-hit, protect,
screens, mist, hazards, hazard removal, stat reset, forced switch, trapping/binding, two-turn, recharge, weather).
Access is deliberately LIMITED (Rob: not every monster can do everything; which lines get what is a surprise, dev-only).
Each move goes to at most N evolution lines (deterministic md5 pick among type-fitting lines) plus any FORCED lines
(roadmap/niche plans). Final-stage-first: every stage of a chosen line gets it (level-up for forced/signature lines,
Skill Seed otherwise). Idempotent. Run from source/: python3 -I tools/roster/movepool2.py .
"""
import json, sys, hashlib, os, collections
root = sys.argv[1] if len(sys.argv) > 1 else '.'
VER = '0.43'
M = lambda n, t, c, p, a, pp, e, d: dict(name=n, type=t, category=c, power=p, accuracy=a, pp=pp, effect=e, desc=d, added_in=VER)
NEW = {
 # status conditions
 'hot_breath':  (M('HOT BREATH', 'Fire', 'special', 60, 100, 20, {'kind': 'burn', 'chance': 30}, 'A blast of scorching air. 30% chance to burn.'), 4, []),
 'sear_mark':   (M('SEAR MARK', 'Fire', 'status', 0, 85, 15, {'kind': 'burn', 'chance': 100}, 'Marks the foe with heat. Burns it.'), 3, []),
 'numb_spark':  (M('NUMB SPARK', 'Electric', 'special', 65, 100, 15, {'kind': 'paralyze', 'chance': 30}, 'A numbing jolt. 30% chance to paralyze.'), 4, []),
 'jolt_wave':   (M('JOLT WAVE', 'Electric', 'status', 0, 90, 20, {'kind': 'paralyze', 'chance': 100}, 'A weak current that paralyzes the foe.'), 3, []),
 'stun_pollen': (M('STUN POLLEN', 'Grass', 'status', 0, 75, 30, {'kind': 'paralyze', 'chance': 100}, 'Tingling pollen that paralyzes the foe.'), 4, []),
 'spore_drift': (M('SPORE DRIFT', 'Grass', 'status', 0, 75, 15, {'kind': 'sleep', 'chance': 100}, 'Drowsy spores that put the foe to sleep.'), 3, []),
 'hush_song':   (M('HUSH SONG', 'Fairy', 'status', 0, 60, 15, {'kind': 'sleep', 'chance': 100}, 'A soft lullaby that puts the foe to sleep.'), 3, []),
 'muddle_eye':  (M('MUDDLE EYE', 'Psychic', 'status', 0, 100, 10, {'kind': 'confuse', 'chance': 100}, 'A swirling stare that confuses the foe.'), 3, []),
 'dizzy_pulse': (M('DIZZY PULSE', 'Psychic', 'special', 65, 100, 20, {'kind': 'confuse', 'chance': 20}, 'A warping wave. 20% chance to confuse.'), 4, []),
 # multi-hit
 'pelt_barrage':(M('PELT BARRAGE', 'Normal', 'physical', 20, 100, 20, {'kind': 'multi'}, 'A flurry of blows that hits 2-5 times.'), 4, []),
 'needle_rain': (M('NEEDLE RAIN', 'Bug', 'physical', 25, 95, 20, {'kind': 'multi'}, 'Sharp needles that hit 2-5 times.'), 4, []),
 'double_step': (M('DOUBLE STEP', 'Fighting', 'physical', 35, 100, 20, {'kind': 'multi', 'hits': 2}, 'Two quick kicks. Always hits twice.'), 3, []),
 'shard_spiral':(M('SHARD SPIRAL', 'Rock', 'physical', 25, 90, 15, {'kind': 'multi'}, 'Spinning rock shards that hit 2-5 times.'), 3, []),
 'flake_shower':(M('FLAKE SHOWER', 'Ice', 'physical', 25, 100, 20, {'kind': 'multi'}, 'Hard ice flakes that hit 2-5 times.'), 2, []),
 'peck_burst':  (M('PECK BURST', 'Flying', 'physical', 20, 100, 20, {'kind': 'multi'}, 'Rapid pecks that hit 2-5 times.'), 4, []),
 # protect, screens, mist, stat reset
 'ward_off':    (M('WARD OFF', 'Normal', 'status', 0, 100, 10, {'kind': 'protect'}, 'Blocks every move this turn. Repeats may fail.'), 8, []),
 'guard_wall':  (M('GUARD WALL', 'Psychic', 'status', 0, 100, 20, {'kind': 'screen', 'screen': 'phys'}, 'Halves physical damage to your side for 5 turns.'), 3, []),
 'mirror_wall': (M('MIRROR WALL', 'Psychic', 'status', 0, 100, 20, {'kind': 'screen', 'screen': 'spec'}, 'Halves special damage to your side for 5 turns.'), 3, []),
 'mist_veil':   (M('MIST VEIL', 'Water', 'status', 0, 100, 20, {'kind': 'mist'}, 'Foes can\'t lower your side\'s stats for 5 turns.'), 2, ['dewmite']),
 'clear_slate': (M('CLEAR SLATE', 'Water', 'status', 0, 100, 20, {'kind': 'haze'}, 'Wipes away every stat change on both sides.'), 1, ['dewmite']),
 # hazards + removal
 'tack_strip':  (M('TACK STRIP', 'Ground', 'status', 0, 100, 20, {'kind': 'hazard', 'hazard': 'spikes'}, 'Scatters spikes. Grounded foes are hurt on entry.'), 2, []),
 'shard_field': (M('SHARD FIELD', 'Rock', 'status', 0, 100, 20, {'kind': 'hazard', 'hazard': 'rocks'}, 'Floats sharp rocks that hurt foes on entry.'), 1, ['coquill']),
 'toxic_barbs': (M('TOXIC BARBS', 'Poison', 'status', 0, 100, 20, {'kind': 'hazard', 'hazard': 'toxic'}, 'Scatters barbs that poison grounded foes on entry.'), 1, ['thornet']),
 'snare_web':   (M('SNARE WEB', 'Bug', 'status', 0, 100, 20, {'kind': 'hazard', 'hazard': 'web'}, 'A sticky web that slows grounded foes on entry.'), 1, []),
 'clear_wind':  (M('CLEAR WIND', 'Flying', 'status', 0, 100, 15, {'kind': 'defog'}, 'Blows away all hazards and foe walls. Foe EVA -1.'), 1, ['fluffinch']),
 'spin_out':    (M('SPIN OUT', 'Normal', 'physical', 50, 100, 40, {'kind': 'spin'}, 'A fast spin that clears hazards and binds on your side.'), 3, []),
 # forced switch, trapping, binding
 'blow_away':   (M('BLOW AWAY', 'Flying', 'status', 0, 100, 20, {'kind': 'phaze'}, 'Blasts the foe out. Moves last.'), 2, []),
 'bellow':      (M('BELLOW', 'Normal', 'status', 0, 100, 20, {'kind': 'phaze'}, 'A huge roar that drives the foe out. Moves last.'), 3, []),
 'pin_down':    (M('PIN DOWN', 'Dark', 'status', 0, 100, 5, {'kind': 'trap'}, 'A menacing glare. The foe can\'t switch or run.'), 2, []),
 'wrap_up':     (M('WRAP UP', 'Normal', 'physical', 20, 90, 20, {'kind': 'bind'}, 'Binds the foe for 4-5 turns, 1/8 HP each turn.'), 3, []),
 'whirl_trap':  (M('WHIRL TRAP', 'Water', 'special', 35, 85, 15, {'kind': 'bind'}, 'A whirlpool that binds the foe for 4-5 turns.'), 3, []),
 'ember_cage':  (M('EMBER CAGE', 'Fire', 'special', 35, 85, 15, {'kind': 'bind'}, 'A ring of fire that binds the foe for 4-5 turns.'), 2, []),
 # two-turn, recharge
 'sun_lance':   (M('SUN LANCE', 'Grass', 'special', 120, 100, 10, {'kind': 'charge', 'sun': True}, 'Gathers light, then fires. No charge in harsh sun.'), 3, []),
 'resolve_blow':(M('RESOLVE BLOW', 'Fighting', 'physical', 130, 90, 10, {'kind': 'charge'}, 'Steadies itself for a turn, then strikes.'), 2, []),
 'deep_dig':    (M('DEEP DIG', 'Ground', 'physical', 110, 95, 10, {'kind': 'charge'}, 'Tunnels down a turn, then erupts under the foe.'), 3, []),
 'kiln_blast':  (M('KILN BLAST', 'Fire', 'special', 150, 90, 5, {'kind': 'recharge'}, 'An enormous blast. The user must rest next turn.'), 2, []),
 'overdrive':   (M('OVERDRIVE', 'Normal', 'special', 150, 90, 5, {'kind': 'recharge'}, 'An all-out beam. The user must rest next turn.'), 3, []),
 # weather
 'call_rain':   (M('CALL RAIN', 'Water', 'status', 0, 100, 5, {'kind': 'weather', 'weather': 'rain'}, 'Summons rain for 5 turns.'), 4, []),
 'call_sun':    (M('CALL SUN', 'Fire', 'status', 0, 100, 5, {'kind': 'weather', 'weather': 'sun'}, 'Summons harsh sunlight for 5 turns.'), 2, []),
 'call_sand':   (M('CALL SAND', 'Rock', 'status', 0, 100, 10, {'kind': 'weather', 'weather': 'sand'}, 'Whips up a sandstorm for 5 turns.'), 2, []),
 'call_snow':   (M('CALL SNOW', 'Ice', 'status', 0, 100, 10, {'kind': 'weather', 'weather': 'snow'}, 'Brings a snowstorm for 5 turns.'), 1, []),
}
mp = os.path.join(root, 'data/moves.json'); mm = os.path.join(root, 'data/monsters.json')
MJ = json.load(open(mp)); MV = MJ['moves']
for k, (m, _, _) in NEW.items():
    if k not in MV: MV[k] = m
D = json.load(open(mm)); SP = D['species']
lines = collections.OrderedDict()
for s in SP: lines.setdefault(s['line'], []).append(s)
if any(VER in s.get('learnAdded', {}).values() for s in SP):
    print('already applied'); sys.exit(0)
h = lambda *a: int(hashlib.md5('|'.join(map(str, a)).encode()).hexdigest(), 16)
def lean(L):
    b = max(L, key=lambda s: s['stage'])['base']
    return 'physical' if b['atk'] > b['spa'] + 5 else 'special' if b['spa'] > b['atk'] + 5 else 'both'
def fits(L, k):
    mv = MV[k]; T = set(t for s in L for t in s['types'])
    if mv['category'] == 'status' or mv['effect']['kind'] in ('bind', 'spin'): ok = mv['type'] in T or (mv['type'] == 'Normal' and all('Normal' in s['moveTheme']['can'] for s in L))
    else: ok = mv['type'] in T and lean(L) in ('both', mv['category'])
    return ok and all(mv['type'] in set(s['moveTheme']['can']) | set(s['types']) for s in L)
use = collections.Counter(); got = collections.Counter()
for k, (m, n, forced) in NEW.items():
    pool = sorted([l for l, L in lines.items() if fits(L, k) and l not in forced], key=lambda l: (got[l], h(l, k)))
    themed = lambda l: all(m['type'] in set(x['moveTheme']['can']) | set(x['types']) for x in lines[l])
    pick = [l for l in forced if l in lines and themed(l)] + pool[:n]
    assert all(l in pick for l in forced), (k, forced)
    for l in pick:
        got[l] += 1; sig = l in forced
        for s in lines[l]:
            if k in {x for _, x in s['moves']} | set(s['tutor']) | set(s['seed']): continue
            if sig or h(l, k, 'lv') % 3 == 0:
                lv = max(10, min(60, (24 if m['category'] == 'status' else m['power'] // 2 + 10) + h(l, k) % 6))
                s['moves'].append([lv, k]); s['moves'].sort(key=lambda x: x[0])
            else: s['seed'].append(k)
            s.setdefault('learnAdded', {})[k] = VER; use[k] += 1
json.dump(MJ, open(mp, 'w'), indent=1, ensure_ascii=False)
json.dump(D, open(mm, 'w'), indent=1, ensure_ascii=False)
print('moves', len(MV), 'entries', sum(use.values()), 'lines touched', len(got), 'unused', [k for k in NEW if not use[k]])
