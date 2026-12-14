# v0.41 (Rob 12-14): "Some monsters have abilities that boost fire type moves, but no fire type moves to use."
# Every type-boosting ability (type_boost / low_hp_boost) must have a damaging move of that type in the species'
# level-up learnset (build_data.py now enforces it). Fixes: evolved forms keep a heritage move from the earlier stage
# that brought the ability; where the line's moveTheme rules a type out, the ability is swapped line-wide.
# Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = os.path.join(ROOT, 'data/monsters.json'); D = json.load(open(P)); S = {s['name']: s for s in D['species']}
def swap(names, old, new):
    for n in names:
        a = S[n]['abilities']
        if old in a: a[a.index(old)] = new
def add(n, lv, mv, typ=None, why=None):
    s = S[n]
    if not any(m == mv for _, m in s['moves']): s['moves'] = sorted(s['moves'] + [[lv, mv]], key=lambda e: e[0])
    th = s.get('moveTheme')
    if th and typ and typ not in th['can']: th['can'] = sorted(th['can'] + [typ])
    if th and why and why not in th['why']: th['why'] += ' ' + why
# swaps (type ruled out for the line, or a single's own odd pick)
swap(['LAMPKRILL', 'GLOWMOTE', 'COMBGLIM'], 'live_wire', 'lost_light')      # glow is chemical: no Electric moves (moveTheme)
swap(['SAILSTING'], 'breezy', 'calm_waters')                                  # drifts on the current; no Flying moves
# heritage / thematic moves
add('CORALITH', 35, 'girder_swing', 'Steel', 'It keeps the hoard of coins and scrap it grew as a Hoardclaw, swung like a club (Steel).')
add('COMBGLIM', 16, 'echo_pulse', 'Psychic', 'The shared swarm mind it had as a Glowmote stays with it (Psychic).')
add('ZESTRAL', 1, 'twinkle', 'Fairy', 'A citrus sprite: grove magic (Fairy).')
add('ZESTRAL', 37, 'lumen_burst')
add('JUICEJAW', 18, 'seed_pelt', 'Grass', 'It spits hard citrus pips (Grass).')
add('STRIKEPINE', 34, 'scorch', 'Fire', 'Its resin still smoulders from the strike, as it did as a Candlepine (Fire).')
add('FROSTCASK', 36, 'rock_slam')                                             # Rock already in its theme (Bandroll heritage)
add('PORCHGLOW', 25, 'drone_hum', 'Bug', 'It still hums with the wingbeat it had as a Glimmoth (Bug).')
add('SALVOGHAST', 34, 'flurry', 'Fighting', 'It still fights hand to hand like the Garrisoul it was (Fighting).')
json.dump(D, open(P, 'w'), indent=1, ensure_ascii=False)
print('abilfix ok')
