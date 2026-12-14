"""v0.41 move pool expansion #1 (Haiku moveset review, Rob 12-14).
Adds 35 generic moves to data/moves.json and spreads them over learnsets:
- level-up: up to 2 new same-type (STAB) moves per species, category matched to its stat lean
- seed (Skill Seed teach list): up to 6 new moves whose type is in the species' moveTheme.can or types
  (status moves - heal/setup/debuff - only for species of that type, so access stays limited)
Idempotent: skips moves/entries that already exist. Run from source/: python3 -I tools/roster/movepool1.py .
"""
import json, sys, hashlib, os
root = sys.argv[1] if len(sys.argv) > 1 else '.'
VER = '0.41'
def P(e, **k): return dict(e, **k)
NEW = {
 'mend':         ('MEND','Normal','status',0,100,10,{'kind':'heal','fraction':0.5},'Rests a moment to restore half its max HP.'),
 'stoke':        ('STOKE','Fire','status',0,100,15,{'kind':'raise_self','stat':'spa','stages':2},'Builds inner heat. Sharply raises SPA.'),
 'searing_arc':  ('SEARING ARC','Fire','special',85,90,10,None,'A sweeping arc of flame. Can miss.'),
 'cinder_ram':   ('CINDER RAM','Fire','physical',80,100,15,{'kind':'recoil','fraction':0.25},'A burning charge. The user takes some recoil.'),
 'forge_hammer': ('FORGE HAMMER','Fire','physical',95,90,10,{'kind':'lower_self','stat':'spe','stages':1,'chance':100},'A white-hot blow. Lowers the user\'s SPE.'),
 'mist_coat':    ('MIST COAT','Water','status',0,100,15,{'kind':'raise_self','stat':'spd','stages':2},'Wraps itself in mist. Sharply raises SPD.'),
 'tide_flow':    ('TIDE FLOW','Water','special',80,100,15,None,'A steady, reliable rush of water.'),
 'steam_vent':   ('STEAM VENT','Water','special',70,100,15,{'kind':'lower_foe','stat':'acc','stages':1,'chance':30},'A hot jet of steam. May lower the foe\'s accuracy.'),
 'tide_turn':    ('TIDE TURN','Water','physical',60,100,20,{'kind':'pivot'},'Crashes into the foe, then switches out.'),
 'root_clasp':   ('ROOT CLASP','Grass','physical',70,95,15,{'kind':'drain','fraction':0.5},'Roots grip the foe and drink half the damage.'),
 'sap_churn':    ('SAP CHURN','Grass','special',80,90,10,{'kind':'drain','fraction':0.5},'A churning sap blast. Heals half the damage.'),
 'slow_spores':  ('SLOW SPORES','Grass','status',0,90,15,{'kind':'lower_foe','stat':'spe','stages':2,'chance':100},'Heavy spores. Sharply lowers the foe\'s SPE.'),
 'volt_ram':     ('VOLT RAM','Electric','physical',90,100,15,{'kind':'recoil','fraction':0.33},'A charged tackle. The user takes recoil.'),
 'wire_spool':   ('WIRE SPOOL','Electric','special',75,100,15,{'kind':'lower_foe','stat':'spe','stages':1,'chance':30},'A coiling current. May lower the foe\'s SPE.'),
 'shock_net':    ('SHOCK NET','Electric','status',0,90,15,{'kind':'lower_foe','stat':'spe','stages':2,'chance':100},'A crackling net. Sharply lowers the foe\'s SPE.'),
 'ice_toll':     ('ICE TOLL','Ice','special',75,95,10,{'kind':'frostbite','chance':20},'A ringing cold wave. May cause frostbite.'),
 'deep_chill':   ('DEEP CHILL','Ice','status',0,85,10,{'kind':'frostbite','chance':100},'A numbing cold. Gives the foe frostbite.'),
 'frost_anchor': ('FROST ANCHOR','Ice','physical',65,95,15,{'kind':'lower_foe','stat':'spe','stages':1,'chance':100},'An icy strike that pins the foe. Lowers its SPE.'),
 'sand_cloak':   ('SAND CLOAK','Ground','status',0,100,15,{'kind':'raise_self','stat':'eva','stages':1},'Kicks up a sand veil. Raises evasion.'),
 'shale_chip':   ('SHALE CHIP','Rock','physical',50,100,20,{'kind':'lower_foe','stat':'def','stages':1,'chance':30},'A flaking shard. May lower the foe\'s DEF.'),
 'grit_blast':   ('GRIT BLAST','Rock','special',60,100,20,{'kind':'lower_foe','stat':'acc','stages':1,'chance':30},'Hurls stinging grit. May lower accuracy.'),
 'hard_edge':    ('HARD EDGE','Steel','physical',75,100,15,{'kind':'high_crit'},'A honed metal slash. High critical-hit ratio.'),
 'filing_spray': ('FILING SPRAY','Steel','special',65,100,15,{'kind':'lower_foe','stat':'spd','stages':1,'chance':20},'A spray of metal filings. May lower SPD.'),
 'gear_grind':   ('GEAR GRIND','Steel','physical',75,95,15,{'kind':'lower_foe','stat':'spe','stages':1,'chance':20},'Grinding plates. May lower the foe\'s SPE.'),
 'break_guard':  ('BREAK GUARD','Fighting','physical',75,100,15,{'kind':'lower_foe','stat':'def','stages':1,'chance':30},'Smashes through a guard. May lower DEF.'),
 'shove_off':    ('SHOVE OFF','Fighting','physical',65,100,20,{'kind':'pivot'},'Shoves the foe away, then switches out.'),
 'slip_away':    ('SLIP AWAY','Dark','physical',60,100,20,{'kind':'pivot'},'A cheap shot, then it slips out of battle.'),
 'grave_toll':   ('GRAVE TOLL','Ghost','special',70,100,15,{'kind':'lower_foe','stat':'spa','stages':1,'chance':30},'An eerie knell. May lower the foe\'s SPA.'),
 'scale_breaker':('SCALE BREAKER','Dragon','physical',100,85,10,{'kind':'recoil','fraction':0.33},'A reckless scaled charge. Heavy recoil.'),
 'moon_glint':   ('MOON GLINT','Fairy','special',50,100,20,{'kind':'raise_self','stat':'spd','stages':1,'chance':100},'A cool glint of light. Raises the user\'s SPD.'),
 'glitter_shot': ('GLITTER SHOT','Fairy','special',65,100,15,{'kind':'lower_foe','stat':'acc','stages':1,'chance':30},'Dazzling glitter. May lower the foe\'s accuracy.'),
 'mind_blade':   ('MIND BLADE','Psychic','physical',75,100,15,{'kind':'high_crit'},'A blade of focused will. High critical-hit ratio.'),
 'husk_burst':   ('HUSK BURST','Bug','physical',90,90,10,{'kind':'recoil','fraction':0.33},'A shell-cracking charge. The user takes recoil.'),
 'snipe_cut':    ('SNIPE CUT','Bug','physical',65,100,15,{'kind':'high_crit'},'A precise cross-cut. High critical-hit ratio.'),
 'fly_by':       ('FLY BY','Flying','physical',60,100,20,{'kind':'pivot'},'Swoops past the foe, then switches out.'),
}
mp = os.path.join(root, 'data/moves.json'); mm = os.path.join(root, 'data/monsters.json')
MJ = json.load(open(mp)); MV = MJ['moves']
for k, (n, t, c, p, a, pp, e, d) in NEW.items():
    if k not in MV: MV[k] = {'name': n, 'type': t, 'category': c, 'power': p, 'accuracy': a, 'pp': pp, 'effect': e, 'desc': d, 'added_in': VER}
D = json.load(open(mm)); SP = D['species']
def h(*a): return int(hashlib.md5('|'.join(map(str, a)).encode()).hexdigest(), 16)
def lean(s): b = s['base']; return 'physical' if b['atk'] > b['spa'] + 5 else 'special' if b['spa'] > b['atk'] + 5 else 'both'
def fits(s, k):
    c = MV[k]['category']; l = lean(s)
    return c == 'status' or l == 'both' or c == l
def lvl_for(s, k):
    m = MV[k]; base = 18 if m['category'] == 'status' else int(m['power'] * 0.5)
    return max(8, min(64, base + h(s['line'], k) % 7))
stats = {'lvl': 0, 'seed': 0}
for s in SP:
    if any(v == VER for v in s.get('learnAdded', {}).values()): continue
    have = {x for _, x in s['moves']} | set(s['tutor']) | set(s['seed'])
    ok = set(s['moveTheme']['can']) | set(s['types'])
    cand = sorted([k for k in NEW if k not in have and MV[k]['type'] in ok and fits(s, k) and (MV[k]['category'] != 'status' or MV[k]['type'] in s['types'])], key=lambda k: h(s['line'], k))
    stab = [k for k in cand if MV[k]['type'] in s['types']][:2]
    for k in stab:
        s['moves'].append([lvl_for(s, k), k]); stats['lvl'] += 1
    s['moves'].sort(key=lambda x: x[0])
    rest = [k for k in cand if k not in stab][:6]
    for k in rest:
        s['seed'].append(k); stats['seed'] += 1
    s.setdefault('learnAdded', {})
    for k in stab + rest: s['learnAdded'][k] = VER
json.dump(MJ, open(mp, 'w'), indent=1, ensure_ascii=False)
json.dump(D, open(mm, 'w'), indent=1, ensure_ascii=False)
print('moves', len(MV), stats)
