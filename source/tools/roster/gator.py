#!/usr/bin/env python3
"""Gator line identity (Rob 12-14): ambush predator hidden in tea-dark swamp water (Dark), the glades' ancient dragon-king (Dragon).
Stillness-then-strike kit. Idempotent. Usage: python3 -I tools/roster/gator.py <source_dir>"""
import sys, os, json
S = sys.argv[1]; P = lambda f: os.path.join(S, 'data', f)
M = json.load(open(P('monsters.json'))); MV = json.load(open(P('moves.json'))); AB = json.load(open(P('abilities.json')))
MV['moves'].update({
 'marsh_lunge': {'name': 'SURGE LUNGE', 'type': 'Water', 'category': 'physical', 'power': 40, 'accuracy': 100, 'pp': 30,
                 'effect': {'kind': 'priority'}, 'desc': 'Lunges in on a rush of water before the foe can react. Strikes first.'},
 'lie_low': {'name': 'LIE LOW', 'type': 'Dark', 'category': 'status', 'power': 0, 'accuracy': 100, 'pp': 20,
             'effect': {'kind': 'raise_self', 'stat': 'atk', 'stages': 2}, 'desc': 'Goes perfectly still and waits for an opening. Sharply raises ATK.'},
 'aeon_jaws': {'name': 'AEON JAWS', 'type': 'Dragon', 'category': 'physical', 'power': 120, 'accuracy': 90, 'pp': 5,
               'effect': {'kind': 'lower_self', 'stat': 'spe', 'stages': 1, 'chance': 100}, 'desc': 'Ancient jaws close with crushing force. Lowers its own SPEED.'},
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
LOOK = {  # mirrors ai_prompts LOOKX+MOOD (ra05, Rob 12-14)
    97: 'small dragon-gator hatchling lurking low, dark tea-brown scales like swamp water with drifting shadow stripes, glowing marsh-green eyes, a row of sawgrass-blade spines, stubby nub horns, ambush crouch, tiny bared fangs. Small but hostile: crouched, glaring narrowed eyes, tiny bared teeth, NO smile.',
    98: 'young dragon-gator ambush predator: long low body of dark tea-brown scales fading into living shadow along its belly and tail like murky water, bark-ridged back with sawgrass spines, swept-back horns, narrowed glowing green eyes, jaws parted showing fangs. Menacing ambush predator: low predatory stance, narrowed glowing eyes, bared teeth, NO smile, dangerous not cute.',
    99: 'ancient dragon-king of the glades: massive crocodilian dragon with a crown of curved horns, leathery wings folded along its back, a mane of sawgrass blades, dark scales split by glowing green rune-like seams, shadow pouring from its jaws, rearing on powerful legs, rows of fangs; regal and terrifying. Terrifying apex dragon: low predatory stance, narrowed glowing eyes, jaws open showing rows of bared fangs, NO smile, dangerous not cute, much bigger and more draconic than the previous cell.',
}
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
