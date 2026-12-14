#!/usr/bin/env python3
"""Gator line identity (Rob 12-14): ambush predator hidden in tea-dark swamp water (Dark), the glades' ancient dragon-king (Dragon).
Stillness-then-strike kit. Idempotent. Usage: python3 -I tools/roster/gator.py <source_dir>"""
import sys, os, json
S = sys.argv[1]; P = lambda f: os.path.join(S, 'data', f)
M = json.load(open(P('monsters.json'))); MV = json.load(open(P('moves.json'))); AB = json.load(open(P('abilities.json')))
MV['moves'].update({
 'marsh_lunge': {'name': 'MARSH LUNGE', 'type': 'Water', 'category': 'physical', 'power': 40, 'accuracy': 100, 'pp': 30,
                 'effect': {'kind': 'priority'}, 'desc': 'Bursts out of still water before the foe can react. Strikes first.'},
 'lie_low': {'name': 'LIE LOW', 'type': 'Dark', 'category': 'status', 'power': 0, 'accuracy': 100, 'pp': 20,
             'effect': {'kind': 'raise_self', 'stat': 'atk', 'stages': 2}, 'desc': 'Sinks motionless into dark water and coils to strike. Sharply raises ATK.'},
 'aeon_jaws': {'name': 'AEON JAWS', 'type': 'Dragon', 'category': 'physical', 'power': 120, 'accuracy': 90, 'pp': 5,
               'effect': {'kind': 'lower_self', 'stat': 'spe', 'stages': 1, 'chance': 100}, 'desc': 'Jaws older than the swamp close with ancient force. Lowers its own SPEED.'},
})
AB['abilities']['murk_lurk'] = {'name': 'MURK LURK', 'desc': 'Hidden in tea-dark water: hits harder after dark.', 'hook': 'night_boost', 'params': {'mult': 1.2}}
# off-theme flavor text on redesigned Steel lines (abilities keep ids/effects)
AB['abilities']['cryo_shell']['desc'] = 'Frost-crusted steel plates soften special hits.'
AB['abilities']['heavy_bucket']['desc'] = 'Massive scoop claws and jaws: ATTACK x1.2 in battle.'
WHY = ("An ambush predator hidden in tea-dark swamp water: it lies motionless like a log, then bursts out and rolls its prey under "
       "(Water/Dark: priority lunge, lie-low setup, bites and rolls). At its peak it is the glades' ancient dragon-king, older than the swamp "
       "itself (Dragon: primal bites and Aeon Jaws). Physical only: no beams, no elemental breath.")
BASE = [[1, 'bump'], [1, 'chomp'], [3, 'marsh_lunge'], [9, 'night_nip'], [15, 'undertow'], [18, 'lie_low'], [21, 'ambush'], [28, 'scale_rake'],
        [34, 'tide_ram'], [40, 'gnash'], [46, 'primal_bite'], [52, 'death_roll']]
POOL = {97: ['log_float', 'night_edge', 'dusk_rally', 'grit'],
        98: ['log_float', 'night_edge', 'dusk_rally', 'grit', 'keen_eye', 'murk_lurk'],
        99: ['log_float', 'night_edge', 'dusk_rally', 'grit', 'keen_eye', 'murk_lurk', 'dragon_heart', 'wyrm_rally', 'tough_hide', 'feeding_frenzy']}
DESC = {97: "It waits in the shallows with only its marsh-fire eyes above the water. It chirps for its mother, who is never far away.",
        98: "The log that isn't a log. Shadow pools around it in the water, and only its glowing eyes show before it strikes.",
        99: "The ancient dragon-king of the River of Grass, older than the swamp itself. Its sawgrass mane bristles when it bellows."}
LOOK = {97: "small draconic gator hatchling, dark tea-brown and swamp green with shadow stripes, stubby nub horns, a row of sawgrass-blade spines down its back, big glowing marsh-fire green eyes, wary ambush crouch, whole body visible, floating on background",
        98: "young draconic gator that looks like a dark mossy log: bark-textured back, swept-back horns, a frill of sawgrass-blade spines, a pool of violet shadow clinging to its belly and tail, glowing marsh-fire eyes, low lurking pose, whole body visible, floating on background",
        99: "regal ancient dragon-crocodile king: a crown crest of curved horns, a long mane of sawgrass blades, sail-like fins along its spine, dark scales with glowing green seams like old runes, marsh-fire eyes, shadow drifting from its jaws, majestic and menacing"}
for s in M['species']:
    i = s['id']
    if i not in POOL: continue
    s['moves'] = [m[:] for m in BASE] + ([[46, 'aeon_jaws']] if i == 99 else [])
    s['moves'].sort(key=lambda m: m[0])
    s['abilities'] = POOL[i]; s['desc'] = DESC[i]; s['look'] = LOOK[i]
    s['moveTheme']['why'] = WHY
    s['seed'] = ['harden', 'headlong']
for f, d in (('monsters.json', M), ('moves.json', MV), ('abilities.json', AB)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('gator line updated')
