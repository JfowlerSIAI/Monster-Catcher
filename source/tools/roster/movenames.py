# v0.35 (Rob 12-14): moves are generic and reused; names/descs fit any user of the type. Ids unchanged.
import json, sys, os, re
ROOT = sys.argv[1]
R = {
 'marsh_lunge': ('SURGE LUNGE', 'Lunges in on a rush of water before the foe can react. Strikes first.'),
 'lie_low': ('LIE LOW', 'Goes perfectly still and waits for an opening. Sharply raises ATK.'),
 'aeon_jaws': ('AEON JAWS', 'Ancient jaws close with crushing force. Lowers its own SPEED.'),
 'death_roll': ('SAVAGE TWIST', 'Clamps on and wrenches hard. Hard to aim; may make the foe flinch.'),
 'reentry': ('FLAME CRASH', 'Crashes in wreathed in flame. The user takes heavy recoil.'),
 'flipper_beat': ('SURGE SLAM', 'A heavy, water-laden blow. Lowers your own SPEED.'),
 'pulp_crunch': ('GRIND BITE', 'Grinds down hard with tough jaws. Lowers your own DEF.'),
 'scoop_dive': ('STOOP DIVE', 'Plunges from on high at a weak spot. High critical-hit ratio.'),
 'long_sting': ('LONG STING', 'A stinging strike from out of reach. 30% chance to poison.'),
 'coil_crush': ('TOXIC SQUEEZE', 'Seizes the foe in a toxic grip. Lowers its SPEED.'),
 'rivet_jab': ('IRON JAB', 'A fast, metal-plated jab that always strikes first.'),
 'scrap_fling': ('PLATE SHARDS', 'Sheds jagged metal flakes at the foe. May lower its DEFENSE.'),
 'girder_swing': ('IRON SWING', 'Swings a heavy, metal-plated limb. Hard to aim.'),
 'anvil_drop': ('IRONFALL', 'Drops its full metal-plated weight on the foe. Lowers its own SPEED.'),
 'rail_shot': ('MAGNET SHOT', 'Fires a magnetized metal shard. High critical-hit rate.'),
 'brine_soak': ('COOL SOAK', 'Soaks in cool water to mend. Restores half its max HP.'),
 'echo_pulse': ('ECHO PULSE', 'A disorienting pulse of mental echoes. 20% chance to lower accuracy.'),
 'sand_dash': ('SAND DASH', 'Kicks up sand and darts in low. Always strikes first.'),
 'burrow_strike': ('BURROW STRIKE', 'Bursts up out of the ground. 20% chance to lower DEF.'),
 'mud_fling': ('MUD FLING', 'Flings wet mud at the foe. May lower its accuracy.'),
 'static_snap': ('STATIC SNAP', 'A sharp snap of built-up static. Lands critical hits more often.'),
 'spray_burst': ('SPRAY BURST', 'A blast of stinging spray. May lower the foe\'s S. DEF.'),
 'dune_stomp': ('SAND STOMP', 'A sudden stomp that throws up sand. 30% chance to make the foe flinch if you move first.'),
}
p = os.path.join(ROOT, 'data/moves.json'); d = json.load(open(p))
old = {}
for k, (n, ds) in R.items():
    m = d['moves'][k]; old[k] = (m['name'], m['desc']); m['name'] = n; m['desc'] = ds
names = [m['name'] for m in d['moves'].values()]; assert len(names) == len(set(names)), 'dup name'
json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False)
# skill seed descs that quote a move name
p = os.path.join(ROOT, 'data/items.json'); it = json.load(open(p)); n = 0
for v in it['items'].values():
    if isinstance(v, dict) and isinstance(v.get('effect'), dict) and v['effect'].get('move') in R:
        v['desc'] = re.sub(r'Teaches [A-Z.\' -]+ \(', 'Teaches %s (' % R[v['effect']['move']][0], v['desc']); n += 1
json.dump(it, open(p, 'w'), indent=1, ensure_ascii=False)
# keep generator scripts in step so a re-run doesn't revert
for f in ('tools/roster/newmoves.py', 'tools/roster/gator.py'):
    f = os.path.join(ROOT, f); s = open(f).read()
    for k, (on, od) in old.items():
        s = s.replace(repr(od), repr(R[k][1])).replace(json.dumps(od), json.dumps(R[k][1]))
        s = s.replace("'%s'" % on, "'%s'" % R[k][0]) if on != R[k][0] else s
    open(f, 'w').write(s)
print('renamed', len(R), 'seed descs', n)
