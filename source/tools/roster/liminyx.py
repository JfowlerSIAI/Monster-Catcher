# v0.45 (Rob 12-14): Seankit line becomes 3-stage. Seankit 159 > Seancat 160 (Lv 18) > LIMINYX 183 (Lv 34).
# Liminyx identity: a cat on the boundary between the living world and the spirit world, never fully in either.
# Role (dev only, never list to Rob): safe pivot. Kit: VEIL ENTRY (sig, always rolled), PHASE STEP, SAFE PASSAGE,
# move CROSSING OVER (Ghost special 80, vanish 1 turn, strike, swap out). Idempotent (skips when 183 exists).
import json, sys, os, copy
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
D = json.load(open(P('monsters.json'))); S = {s['id']: s for s in D['species']}
if 183 in S: print('already added'); sys.exit()
MV = json.load(open(P('moves.json'))); AB = json.load(open(P('abilities.json')))
MV['moves']['crossing_over'] = {'name': 'CROSSING OVER', 'type': 'Ghost', 'category': 'special', 'power': 80, 'accuracy': 100, 'pp': 10,
    'effect': {'kind': 'charge', 'vanish': True, 'pivot': True},
    'desc': 'The user slips out of reach for a turn, strikes from beyond, then swaps out with a teammate.'}
A = AB['abilities']
A['veil_entry'] = {'name': 'VEIL ENTRY', 'desc': 'Takes half damage from the first hit after it comes in.', 'hook': 'veil_entry', 'params': {}}
A['phase_step'] = {'name': 'PHASE STEP', 'desc': 'Can always switch out or run, even when trapped or bound.', 'hook': 'free_switch', 'params': {}}
A['safe_passage'] = {'name': 'SAFE PASSAGE', 'desc': 'When it switches out, the incoming teammate is cured of status, or heals 1/8 HP.', 'hook': 'pass_mend', 'params': {'fraction': 0.125}}
json.dump(MV, open(P('moves.json'), 'w'), indent=1, ensure_ascii=False); json.dump(AB, open(P('abilities.json'), 'w'), indent=1, ensure_ascii=False)
bst = lambda s: sum(s['base'].values())
kit, cat = S[159], S[160]
kit['evolve'] = {'to': 160, 'level': 18, 'orig': 27}
base4 = kit['abilities'][:4]
lim = copy.deepcopy(cat)
# Seancat: middle stage (shape kept, scaled down), evolves at 34
f = 395 / bst(cat); cat['base'] = {k: max(5, round(v * f)) for k, v in cat['base'].items()}
cat.update(stage=1, catchRate=90, xp=142, evolve={'to': 183, 'level': 34}, evYield={'spa': 2},
    abilities=base4 + ['haunting', 'veil_entry'],
    look='lithe young spirit cat, clearly the grown-up form of a kitten with a third-eye gem: the violet third-eye gem now larger on its brow, twin tails each tipped with a small candle flame, its paws and tail tips fading into pale wisps, faint glowing sigil markings on its flanks, sitting very still',
    desc='The familiar of the camp\'s oldest medium. Its paws fade into mist, and during a seance its tail-flames flicker.')
lim.update(id=183, name='LIMINYX', line='seankit', stage=2, catchRate=45, xp=210, evYield={'spa': 2, 'spe': 1},
    base={'hp': 80, 'atk': 55, 'def': 75, 'spa': 115, 'spd': 90, 'spe': 100},
    abilities=base4 + ['haunting', 'veil_entry', 'phase_step', 'safe_passage'], sig=['veil_entry'],
    home='Spirit Camp (rest stop between Routes 12 and 13) (evolve; not in the wild yet)',
    desc='It walks the line between this world and the next. Half of it is always somewhere else.',
    look='long-bodied, elegant spirit cat caught mid-stride as if walking out of a portal; front half solid with sleek dark violet fur, back half dissolving into swirling mist and tiny stars (solid pale lavender and white shapes), a crystal-ball orb in its forehead with a swirl inside, one solid tail and one ghostly star-speckled tail, narrow glowing eyes')
# code sprite = Seancat's (placeholder until the AI front lands); AI art colours #3a2a6a #7a5ac0 #d8c8f8 #f0d070
lim.pop('evolve', None); lim.pop('regroup', None)
lim['moves'] = sorted([e for e in cat['moves']] + [[1, 'crossing_over'], [34, 'crossing_over']], key=lambda e: e[0])
lim['moves'] = [e for i, e in enumerate(lim['moves']) if not (e == [1, 'crossing_over'])]
lim['niche'] = 'Safe pivot: soaks the first hit, cannot be trapped, vanishes then hits and swaps (CROSSING OVER), heals or cures the incoming teammate.'
D['species'].append(lim)
json.dump(D, open(P('monsters.json'), 'w'), indent=1, ensure_ascii=False)
print('liminyx added; Seancat BST', bst(cat), 'Liminyx BST', bst(lim))
