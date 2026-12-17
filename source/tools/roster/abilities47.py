# v0.47 ability rework (Rob 12-14 "Go for it"; plan doc https://claude.ai/artifact/EnxSE8Ys9WPXwVx2ib67Sa).
# Adds the 41-ability play-shaping catalog (LOG FLOAT renamed AMBUSHER, same id), then rebuilds every line's pool:
# Rob 12-14 (after review): existing flat damage boosts STAY in the pools. Each line instead gains 1-2 catalog
# abilities (one that fits its types, one that fits its stat role), inserted right after the base-stage pool in
# every stage so evolutions still keep and add abilities. Pools cap at 10. Nothing is removed, so saves are untouched.
# Rob also asked for weather regen: RAIN DISH + SOLAR MEND / DUST BATH / FROST MEND.
# Also adds RESHUFFLE SEED ($1000) + KEYSTONE ($3000), sold only at the Luma Dept. Store (and Neon Bay, later).
# Idempotent: skips when 'rainmaker' exists. Dev-only output: never list per-species pools to Rob.
import json, sys, os, hashlib
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
ABD = json.load(open(P('abilities.json'))); A = ABD['abilities']
if 'rainmaker' in A: print('already added'); sys.exit()
D = json.load(open(P('monsters.json'))); SP = D['species']; S = {s['id']: s for s in SP}
MV = json.load(open(P('moves.json')))['moves']; IT = json.load(open(P('items.json')))
VER = '0.47'
NEW = {
 'rainmaker': ('RAINMAKER', 'Starts rain for 5 turns when it comes in.', 'entry_weather', {'weather': 'rain'}),
 'suncaller': ('SUNCALLER', 'Starts harsh sun for 5 turns when it comes in.', 'entry_weather', {'weather': 'sun'}),
 'dust_devil': ('DUST DEVIL', 'Starts a sandstorm for 5 turns when it comes in.', 'entry_weather', {'weather': 'sand'}),
 'cold_front': ('COLD FRONT', 'Starts a snowstorm for 5 turns when it comes in.', 'entry_weather', {'weather': 'snow'}),
 'warden': ('WARDEN', 'Puts up a GUARD WALL for 3 turns the first time it comes in.', 'entry_screen', {'screen': 'phys', 'turns': 3}),
 'scattershot': ('SCATTERSHOT', "When hit by a contact move, scatters SPIKES on the attacker's side.", 'contact_spikes', {}),
 'scout': ('SCOUT', "When it comes in, shows the foe's strongest move and held item.", 'entry_scout', {}),
 'hit_and_run': ('HIT AND RUN', 'After it lands a contact move, it may swap out.', 'contact_pivot', {}),
 'rearguard': ('REARGUARD', 'If it faints, the next teammate in is shielded from hazards.', 'faint_guard', {}),
 'momentum': ('MOMENTUM', 'Its SPEED rises at the end of every turn.', 'speed_boost', {}),
 'quick_trick': ('QUICK TRICK', 'Its status moves strike first.', 'status_priority', {}),
 'opening_move': ('OPENING MOVE', 'Its first move after coming in strikes first.', 'first_priority', {}),
 'slow_burn': ('SLOW BURN', 'Sluggish for its first 3 turns in battle, then hits harder and moves faster.', 'slow_start', {}),
 'last_word': ('LAST WORD', 'When knocked out, the attacker loses 1/4 of its max HP.', 'faint_strike', {}),
 'contrary': ('CONTRARY', 'Its stat rises become drops, and drops become rises.', 'contrary', {}),
 'amplify': ('AMPLIFY', 'Every stat change on it is doubled.', 'amplify', {}),
 'spite': ('SPITE', 'When a foe lowers its stats, its ATTACK sharply rises.', 'drop_spite', {}),
 'blind_eye': ('BLIND EYE', "Ignores the foe's stat changes when attacking or being hit.", 'unaware', {}),
 'mirror_hide': ('MIRROR HIDE', 'Bounces stat-lowering status moves back at the user.', 'bounce_drops', {}),
 'copy_stance': ('COPY STANCE', "Copies the foe's stat rises as they happen.", 'copy_rises', {}),
 'static_skin': ('STATIC SKIN', 'Contact moves may paralyze the attacker.', 'contact_status', {'status': 'par', 'chance': 30}),
 'ember_skin': ('EMBER SKIN', 'Contact moves may burn the attacker.', 'contact_status', {'status': 'brn', 'chance': 30}),
 'drowsy_spores': ('DROWSY SPORES', 'Contact moves may put the attacker to sleep.', 'contact_status', {'status': 'slp', 'chance': 30}),
 'mirror_curse': ('MIRROR CURSE', 'When it gets a status problem, the foe gets the same one.', 'status_mirror', {}),
 'shed': ('SHED', 'Each turn it may shake off its status problem.', 'status_cure', {'chance': 33}),
 'toxic_feast': ('TOXIC FEAST', 'Poison heals it instead of hurting it.', 'poison_heal', {}),
 'calm_focus': ('CALM FOCUS', "Can't flinch or be confused.", 'no_confuse', {}),
 'full_volley': ('FULL VOLLEY', 'Multi-hit moves always hit the most times.', 'max_hits', {}),
 'lucky_star': ('LUCKY STAR', 'Added effects of its moves happen twice as often.', 'double_effect', {}),
 'wild_swing': ('WILD SWING', 'Physical moves hit much harder but miss more.', 'hustle', {'mult': 1.5}),
 'pressure': ('PRESSURE', 'Moves used against it cost 2 PP.', 'pressure', {}),
 'steady_hands': ('STEADY HANDS', "Its accuracy can't be lowered, and its big moves need no rest.", 'steady', {}),
 'decoy': ('DECOY', 'The first hit it takes each battle does no damage.', 'decoy', {}),
 'full_guard': ('FULL GUARD', 'Takes half damage while at full HP.', 'full_guard', {}),
 'levitate': ('LEVITATE', 'Floats: Ground moves and ground hazards miss it.', 'levitate', {}),
 'sure_footing': ('SURE FOOTING', 'No damage from hazards, sandstorms or snowstorms.', 'sure_footing', {}),
 'shadow_trap': ('SHADOW TRAP', "Foes that aren't Ghost type can't switch out or run.", 'shadow_trap', {}),
 'swift_current': ('SWIFT CURRENT', 'Its SPEED doubles in rain.', 'weather_speed', {'weather': 'rain'}),
 'sun_dash': ('SUN DASH', 'Its SPEED doubles in harsh sun.', 'weather_speed', {'weather': 'sun'}),
 'rain_dish': ('RAIN DISH', 'Slowly restores HP in rain.', 'weather_heal', {'weather': 'rain'}),
 'solar_mend': ('SOLAR MEND', 'Slowly restores HP in harsh sun.', 'weather_heal', {'weather': 'sun'}),
 'dust_bath': ('DUST BATH', 'Slowly restores HP in a sandstorm.', 'weather_heal', {'weather': 'sand'}),
 'frost_mend': ('FROST MEND', 'Slowly restores HP in a snowstorm.', 'weather_heal', {'weather': 'snow'}),
}
for k, (n, d, h, q) in NEW.items():
    assert k not in A, k
    A[k] = {'name': n, 'desc': d, 'hook': h, 'params': q, 'added_in': VER}
A['log_float'].update(name='AMBUSHER', desc='Hits a foe at full HP much harder.')  # keeps id (saves)
AMB = 'log_float'
# ---------------- pool rebuild ----------------
lines = {}
for s in SP: lines.setdefault(s['line'], []).append(s)
for L in lines.values(): L.sort(key=lambda s: s['stage'])
uses = {}
for nm, L in lines.items():
    for a in L[-1]['abilities']: uses.setdefault(a, set()).add(nm)
hook = lambda a: A[a]['hook']
generic = lambda a: len(uses.get(a, ())) >= 2
DMG = {'low_hp_boost', 'type_boost', 'full_hp_boost', 'night_boost', 'day_boost', 'nve_boost', 'stab_boost', 'status_hit_boost', 'hustle'}
def is_dmg(a):
    h, q = hook(a), A[a]['params']
    return h in DMG or (h in ('stat_mult', 'pinch_stat', 'guts') and q.get('stat') in ('atk', 'spa'))
md5 = lambda *x: hashlib.md5('|'.join(map(str, x)).encode()).hexdigest()
TYPE_C = {
 'Water': ['rainmaker', 'swift_current', 'rain_dish'], 'Fire': ['suncaller', 'ember_skin', 'sun_dash', 'solar_mend'],
 'Grass': ['suncaller', 'sun_dash', 'drowsy_spores', 'rain_dish', 'solar_mend', 'shed'], 'Ground': ['dust_devil', 'sure_footing', 'scattershot', 'dust_bath'],
 'Rock': ['dust_devil', 'sure_footing', 'warden', 'scattershot', 'dust_bath'], 'Ice': ['cold_front', 'sure_footing', 'frost_mend'],
 'Electric': ['static_skin', 'momentum', 'quick_trick'], 'Bug': ['scattershot', 'full_volley', 'drowsy_spores', 'shed'],
 'Poison': ['toxic_feast', 'mirror_curse', 'scattershot'], 'Flying': ['momentum', 'hit_and_run', 'scout'],
 'Psychic': ['calm_focus', 'quick_trick', 'mirror_hide', 'copy_stance', 'scout'], 'Ghost': ['shadow_trap', 'last_word', 'levitate', 'decoy'],
 'Dark': ['spite', 'quick_trick', 'hit_and_run', 'pressure'], 'Fairy': ['lucky_star', 'mirror_hide', 'copy_stance', 'warden'],
 'Steel': ['steady_hands', 'full_guard', 'warden', 'sure_footing'], 'Fighting': ['wild_swing', 'calm_focus', 'spite', 'opening_move'],
 'Dragon': ['pressure', 'slow_burn', 'amplify', 'wild_swing'], 'Normal': ['opening_move', 'scout', 'blind_eye', 'full_volley', 'slow_burn'],
}
def role_c(L):
    f = L[-1]; b = f['base']; mv = [MV[m] for _, m in f['moves']]; out = []
    eff = lambda k: [x for x in mv if (x.get('effect') or {}).get('kind') == k]
    if b['spe'] >= 90 and b['spe'] >= max(b['def'], b['spd']): out += ['momentum', 'opening_move', 'hit_and_run']
    if b['atk'] >= b['spa'] + 15: out += ['full_volley' if eff('multi') else 'wild_swing', 'opening_move']
    if b['spa'] >= b['atk'] + 15: out += ['lucky_star', 'quick_trick']
    if b['def'] + b['spd'] + b['hp'] >= 270 or min(b['def'], b['spd']) >= 85: out += ['full_guard', 'decoy', 'blind_eye', 'last_word', 'rearguard', 'pressure']
    if sum(b.values()) >= 440 and b['spe'] <= 60: out += ['slow_burn']
    if any(x['category'] == 'status' and (x.get('effect') or {}).get('kind') == 'raise_self' for x in mv): out += ['amplify', 'copy_stance']
    if eff('lower_self'): out += ['contrary']
    if any((x.get('effect') or {}).get('kind') in ('burn', 'paralyze', 'confuse', 'flinch', 'lower_foe') and (x.get('effect') or {}).get('chance') for x in mv if x['category'] != 'status'): out += ['lucky_star']
    return out
def bad_fit(a, f):
    t = f['types']
    if a == 'levitate' and 'Flying' in t: return True
    if a in ('shadow_trap',) and not ({'Ghost', 'Dark'} & set(t)): return True
    if a == 'full_volley' and not any((MV[m].get('effect') or {}).get('kind') == 'multi' for _, m in f['moves']): return True
    return False
USE = {}; added = 0
pick = lambda L, cands, taken: min((c for c in cands if c not in L[-1]['abilities'] and c not in taken and not bad_fit(c, L[-1])), key=lambda c: (USE.get(c, 0), md5(L[0]['line'], c)), default=None)
for nm in sorted(lines):
    L = lines[nm]; f = L[-1]; room = 10 - len(f['abilities'])
    tc = [x for t in f['types'] for x in TYPE_C.get(t, [])]; rc = role_c(L); new = []
    for cands in (tc, rc):
        if len(new) >= min(2, room): break
        c = pick(L, cands, new) or pick(L, tc + rc, new)
        if c: new.append(c)
    if not new: continue
    k = len(L[0]['abilities'])
    for s in L: s['abilities'] = s['abilities'][:k] + new + s['abilities'][k:]
    for c in new: USE[c] = USE.get(c, 0) + len(L)
    added += len(new)
report = {'lines': len(lines), 'removed': 0}
def dmg_species(): return [s for s in SP if any(is_dmg(a) for a in s['abilities'])]
IT['items']['reshuffle_seed'] = {'name': 'RESHUFFLE SEED', 'price': 1000, 'use': 'field', 'effect': {'kind': 'abil_reroll'},
    'desc': 'Swaps one of a monster\'s abilities for a random one it doesn\'t have yet, from its own species. Used up.'}
IT['items']['keystone'] = {'name': 'KEYSTONE', 'price': 3000, 'use': 'field', 'effect': {'kind': 'abil_pick'},
    'desc': 'Swaps one of a monster\'s abilities for one you choose from its own species. Used up.'}
IT['shops']['starlight_dept'] += ['reshuffle_seed', 'keystone']
json.dump(ABD, open(P('abilities.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(D, open(P('monsters.json'), 'w'), indent=1, ensure_ascii=False)
json.dump(IT, open(P('items.json'), 'w'), indent=1, ensure_ascii=False)
ds = dmg_species()
from collections import Counter
c = Counter(a for s in SP for a in s['abilities'] if a in NEW or a == AMB)
print('lines', report['lines'], 'abilities added', added, '| species with a damage boost', len(ds), '/', len(SP))
print('catalog use (species):', dict(c.most_common()))
print('unused catalog:', [k for k in NEW if k not in c])
