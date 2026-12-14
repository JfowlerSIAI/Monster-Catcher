# id: (NAME, type, cat, power, acc, pp, effect, desc)
def lf(stat, st=1, ch=100): return {'kind': 'lower_foe', 'stat': stat, 'stages': st, 'chance': ch}
def rs(stat, st=1, ch=None):
    e = {'kind': 'raise_self', 'stat': stat, 'stages': st}
    if ch is not None: e['chance'] = ch
    return e
def ls(stat, st=1): return {'kind': 'lower_self', 'stat': stat, 'stages': st, 'chance': 100}
PRIO = {'kind': 'priority'}; CRIT = {'kind': 'high_crit'}
def fl(ch): return {'kind': 'flinch', 'chance': ch}
def ps(ch): return {'kind': 'poison', 'chance': ch}
def fb(ch): return {'kind': 'frostbite', 'chance': ch}
def dr(f=0.5): return {'kind': 'drain', 'fraction': f}
def rc(f=0.33): return {'kind': 'recoil', 'fraction': f}
M = {
 # Steel
 'rivet_jab': ('IRON JAB', 'Steel', 'physical', 40, 100, 30, PRIO, 'A fast, metal-plated jab that always strikes first.'),
 'scrap_fling': ('PLATE SHARDS', 'Steel', 'physical', 55, 100, 20, lf('def', 1, 30), 'Hurls jagged scrap. May lower the foe\'s DEFENSE.'),
 'girder_swing': ('IRON SWING', 'Steel', 'physical', 90, 90, 10, None, 'Swings a heavy, metal-plated limb. Hard to aim.'),
 'anvil_drop': ('IRONFALL', 'Steel', 'physical', 110, 100, 5, ls('spe'), 'Drops its full metal-plated weight on the foe. Lowers its own SPEED.'),
 'rail_shot': ('MAGNET SHOT', 'Steel', 'special', 80, 100, 15, CRIT, 'Fires a magnetized metal shard. High critical-hit rate.'),
 'plate_brace': ('PLATE BRACE', 'Steel', 'status', 0, 100, 15, rs('def', 2), 'Locks its plates together. Sharply raises DEFENSE.'),
 # Fighting
 'quick_jab': ('QUICK JAB', 'Fighting', 'physical', 40, 100, 30, PRIO, 'A lightning-fast jab that always strikes first.'),
 'grapple': ('GRAPPLE', 'Fighting', 'physical', 65, 100, 15, lf('spe'), 'Wrestles the foe into a hold. Lowers its SPEED.'),
 'flurry': ('FLURRY', 'Fighting', 'physical', 75, 100, 15, fl(20), 'A burst of blows. May make the foe flinch.'),
 'spur_kick': ('SPUR KICK', 'Fighting', 'physical', 70, 100, 15, CRIT, 'A slashing kick aimed at weak points. High critical-hit rate.'),
 'piledriver': ('PILEDRIVER', 'Fighting', 'physical', 110, 100, 5, ls('def'), 'A huge slam that leaves it open. Lowers its own DEFENSE.'),
 'gut_check': ('GUT CHECK', 'Fighting', 'status', 0, 100, 15, rs('atk', 2), 'Steels itself for a brawl. Sharply raises ATTACK.'),
 'counter_throw': ('COUNTER THROW', 'Fighting', 'physical', 60, 100, 15, lf('atk'), 'Turns the foe\'s momentum against it. Lowers its ATTACK.'),
 'spirit_palm': ('SPIRIT PALM', 'Fighting', 'special', 80, 100, 15, lf('def', 1, 20), 'A focused palm strike of pure will. May lower DEFENSE.'),
 # Ghost
 'lurk_strike': ('LURK STRIKE', 'Ghost', 'physical', 40, 100, 30, PRIO, 'Strikes from the shadows before the foe can move.'),
 'shade_claw': ('SHADE CLAW', 'Ghost', 'physical', 70, 100, 15, CRIT, 'A claw of shadow. High critical-hit rate.'),
 'grave_mist': ('GRAVE MIST', 'Ghost', 'special', 60, 100, 20, lf('acc', 1, 30), 'A chill mist from old graves. May lower ACCURACY.'),
 'spirit_sap': ('SPIRIT SAP', 'Ghost', 'special', 60, 100, 15, dr(), 'Drinks the foe\'s life force. Heals half the damage dealt.'),
 'soul_flare': ('SOUL FLARE', 'Ghost', 'special', 95, 90, 10, None, 'A blast of ghostly fire. Hard to aim.'),
 'wail': ('WAIL', 'Ghost', 'status', 0, 90, 20, lf('spe', 2), 'A chilling wail. Sharply lowers the foe\'s SPEED.'),
 'haunt_grip': ('HAUNT GRIP', 'Ghost', 'physical', 85, 95, 10, lf('spe', 1, 30), 'Cold hands seize the foe. May lower its SPEED.'),
 # Dragon
 'scale_rake': ('SCALE RAKE', 'Dragon', 'physical', 60, 100, 20, CRIT, 'Rakes with armored scales. High critical-hit rate.'),
 'primal_bite': ('PRIMAL BITE', 'Dragon', 'physical', 90, 95, 10, fl(20), 'An ancient, crushing bite. May make the foe flinch.'),
 'wyrm_pulse': ('WYRM PULSE', 'Dragon', 'special', 85, 100, 10, lf('spd', 1, 20), 'A wave of draconic power. May lower S. DEF.'),
 'elder_wrath': ('ELDER WRATH', 'Dragon', 'special', 120, 90, 5, ls('spa', 2), 'Unleashes old fury. Sharply lowers its own S. ATK.'),
 # Ice
 'chill_bite': ('CHILL BITE', 'Ice', 'physical', 60, 100, 20, fb(20), 'A freezing bite. May give the foe frostbite.'),
 'frost_lance': ('FROST LANCE', 'Ice', 'special', 90, 95, 10, fb(10), 'A spear of ice. May give the foe frostbite.'),
 'cryo_burst': ('CRYO BURST', 'Ice', 'special', 115, 80, 5, fb(30), 'Vents supercold gas. Hard to aim; may give frostbite.'),
 'ice_pellet': ('ICE PELLET', 'Ice', 'physical', 30, 100, 30, PRIO, 'Flicks a hard pellet of ice first.'),
 # Fire
 'scorch': ('SCORCH', 'Fire', 'special', 65, 100, 15, lf('atk', 1, 20), 'Searing heat. May lower the foe\'s ATTACK.'),
 'flame_lash': ('FLAME LASH', 'Fire', 'physical', 70, 100, 15, CRIT, 'A whip of flame. High critical-hit rate.'),
 'backburn': ('BACKBURN', 'Fire', 'special', 90, 100, 10, ls('spa'), 'A controlled burn that spends its fuel. Lowers its own S. ATK.'),
 'ash_cloud': ('ASH CLOUD', 'Fire', 'status', 0, 90, 20, lf('spe', 2), 'Choking smoke and ash. Sharply lowers the foe\'s SPEED.'),
 'wildfire': ('WILDFIRE', 'Fire', 'special', 110, 85, 5, None, 'A raging blaze. Hard to aim.'),
 'blaze_dash': ('BLAZE DASH', 'Fire', 'physical', 45, 100, 25, PRIO, 'A burning dash that strikes first.'),
 # Dark
 'sly_jab': ('SLY JAB', 'Dark', 'physical', 40, 100, 30, PRIO, 'A sneaky poke before the foe is ready.'),
 'gnash': ('GNASH', 'Dark', 'physical', 90, 95, 10, ls('def'), 'A savage bite that leaves it open. Lowers its own DEFENSE.'),
 'dusk_pulse': ('DUSK PULSE', 'Dark', 'special', 80, 100, 15, lf('spd', 1, 20), 'A wave of gloom. May lower S. DEF.'),
 'jeer': ('JEER', 'Dark', 'status', 0, 100, 20, lf('spa', 2), 'Mocks the foe. Sharply lowers its S. ATK.'),
 'death_roll': ('SAVAGE TWIST', 'Dark', 'physical', 100, 90, 5, fl(30), 'Clamps on and wrenches hard. Hard to aim; may make the foe flinch.'),
 'pilfer': ('PILFER', 'Dark', 'physical', 55, 100, 20, lf('atk', 1, 30), 'Snatches at the foe. May lower its ATTACK.'),
 # Poison
 'sludge_lob': ('SLUDGE LOB', 'Poison', 'special', 85, 95, 10, ps(30), 'Lobs toxic sludge. May badly poison.'),
 'venom_fang': ('VENOM FANG', 'Poison', 'physical', 60, 100, 20, ps(30), 'A venomous bite. May badly poison.'),
 'miasma': ('MIASMA', 'Poison', 'status', 0, 90, 20, lf('spd', 2), 'A sickly fog. Sharply lowers the foe\'s S. DEF.'),
 'coil_crush': ('TOXIC SQUEEZE', 'Poison', 'physical', 90, 90, 10, lf('spe'), 'Squeezes in tight coils. Lowers the foe\'s SPEED.'),
 # Psychic
 'trance': ('TRANCE', 'Psychic', 'status', 0, 100, 15, rs('spa', 2), 'Sinks into a trance. Sharply raises S. ATK.'),
 'astral_ray': ('ASTRAL RAY', 'Psychic', 'special', 110, 85, 5, None, 'A beam from beyond. Hard to aim.'),
 'mind_crush': ('MIND CRUSH', 'Psychic', 'physical', 75, 100, 15, lf('def', 1, 20), 'A blow guided by thought. May lower DEFENSE.'),
 # Fairy
 'sprite_jab': ('SPRITE JAB', 'Fairy', 'physical', 65, 100, 20, lf('atk', 1, 20), 'A sparkling jab. May lower the foe\'s ATTACK.'),
 'wonder_beam': ('WONDER BEAM', 'Fairy', 'special', 80, 100, 15, lf('spa', 1, 20), 'A dazzling beam. May lower S. ATK.'),
 'starlight': ('STARLIGHT', 'Fairy', 'special', 110, 85, 5, None, 'Calls down starlight. Hard to aim.'),
 # Electric / Flying / Water / Bug / Rock / Normal
 'storm_lance': ('STORM LANCE', 'Electric', 'special', 120, 70, 5, None, 'A huge bolt of lightning. Very hard to aim.'),
 'wire_lash': ('WIRE LASH', 'Electric', 'physical', 75, 100, 15, lf('spe', 1, 30), 'A whip of live wire. May lower SPEED.'),
 'jet_stream': ('JET STREAM', 'Flying', 'special', 110, 75, 5, None, 'A screaming high-altitude wind. Very hard to aim.'),
 'air_dart': ('AIR DART', 'Flying', 'physical', 40, 100, 30, PRIO, 'Darts in on the wind before the foe moves.'),
 'jet_squirt': ('JET SQUIRT', 'Water', 'physical', 40, 100, 30, PRIO, 'A quick jet of water that strikes first.'),
 'eddy_turn': ('EDDY TURN', 'Water', 'special', 60, 100, 20, {'kind': 'pivot'}, 'Hits with a swirl of water, then swaps out.'),
 'blood_draw': ('BLOOD DRAW', 'Bug', 'physical', 55, 100, 20, dr(), 'Pierces and drinks. Heals half the damage dealt.'),
 'geode_beam': ('GEODE BEAM', 'Rock', 'special', 80, 100, 15, lf('spd', 1, 20), 'Light split through crystal. May lower S. DEF.'),
 'roll_up': ('ROLL UP', 'Normal', 'physical', 30, 100, 30, rs('def', 1, 100), 'Rolls into a ball and bumps the foe. Raises DEFENSE.'),
 'trample': ('TRAMPLE', 'Normal', 'physical', 85, 100, 15, lf('def', 1, 30), 'Stomps the foe flat. May lower DEFENSE.'),
}
