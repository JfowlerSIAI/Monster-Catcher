# v0.46 (Rob 12-14 "Build it"): STARLIGHT CITY data. Gym 4 (badge slot 4) = SABLE, stage illusionist, Normal/Dark,
# TRICKSTER strategy (dev only, see design/gym-strategies.md). Far-away lines only: Maskit/Ringbandit (Route 16),
# Gossipet/Mimicaw (Route 15), Shadekit/Gladeprowl (Everglades nights), Keyfawn/Keystag (Route 17), Corsawing (Route 17).
# New move BLIND SPOT (Dark status, -1 accuracy), held items VELVET RIBBON (Normal) + NIGHT GLASS (Dark),
# SPOTLIGHT POD (Dark/Ghost x3), new Skill Seeds, five city shops, gym trainers, three quests, pickups.
# Idempotent: skips when 'blind_spot' already exists.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
MVD = json.load(open(P('moves.json'))); MV = MVD['moves']
if 'blind_spot' in MV: print('already added'); sys.exit()
D = json.load(open(P('monsters.json'))); S = {s['id']: s for s in D['species']}
IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); QS = json.load(open(P('quests.json')))
VER = '0.46'
MV['blind_spot'] = {'name': 'BLIND SPOT', 'type': 'Dark', 'category': 'status', 'power': 0, 'accuracy': 100, 'pp': 20,
    'effect': {'kind': 'lower_foe', 'stat': 'acc', 'stages': 1, 'chance': 100}, 'added_in': VER,
    'desc': "Slips into the foe's blind spot. Lowers the foe's accuracy."}
# learnsets: Dark lines of the gym learn it by level; every other Dark species can take it from a Skill Seed
LV = {134: 10, 135: 10, 120: 19, 121: 19, 142: 18}
for sid, lv in LV.items():
    s = S[sid]; s['moves'] = sorted(s['moves'] + [[lv, 'blind_spot']], key=lambda e: e[0]); s.setdefault('learnAdded', {})['blind_spot'] = VER
for s in D['species']:
    if 'Dark' in s['types'] and s['id'] not in LV and 'blind_spot' not in s['seed'] and 'blind_spot' not in s['tutor']:
        s['seed'].append('blind_spot'); s.setdefault('learnAdded', {})['blind_spot'] = VER
I = IT['items']
I['spotlight_pod'] = {'name': 'SPOTLIGHT POD', 'price': 300, 'use': 'battle',
    'effect': {'kind': 'catch', 'mult': 1, 'cond': {'types': ['Dark', 'Ghost']}, 'bonus': 3, 'col': ['#2a2238', '#f0c040']},
    'desc': 'A Starlight City pod with a tiny stage light inside. Works 3x better on Dark and Ghost monsters.'}
I['velvet_ribbon'] = {'name': 'VELVET RIBBON', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Normal', 'mult': 1.2}},
    'desc': 'Held: Normal moves deal 20% more damage.'}
I['night_glass'] = {'name': 'NIGHT GLASS', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Dark', 'mult': 1.2}},
    'desc': 'Held: Dark moves deal 20% more damage.'}
SEEDS = {'blind_spot': 900, 'slip_away': 1200, 'ward_off': 800, 'glitter_shot': 1200, 'overdrive': 2000, 'pelt_barrage': 800,
         'bellow': 1000, 'fly_by': 1200, 'shove_off': 1200, 'moon_glint': 1000, 'dizzy_pulse': 1200}
for m, pr in SEEDS.items():
    I['skill_' + m] = {'name': 'SKILL SEED', 'price': pr, 'use': 'field', 'effect': {'kind': 'teach', 'move': m},
        'desc': f"Teaches {MV[m]['name']} ({MV[m]['type']}) to a compatible monster. Used up after one use."}
CORE = ['seed_pod', 'herb_salve', 'herb_tonic', 'spark_bloom', 'cleanse_leaf']
SH = IT['shops']
SH['starlight_market'] = CORE + ['spotlight_pod', 'herb_elixir', 'panacea_moss', 'clear_berry']
SH['starlight_market_seeds'] = ['skill_blind_spot', 'skill_slip_away', 'skill_chomp']
SH['starlight_dept'] = CORE + ['spotlight_pod', 'herb_elixir', 'full_bloom', 'grand_remedy', 'panacea_moss', 'burn_balm', 'unknot_root', 'rouse_mint', 'ember_charm', 'last_leaf']
SH['starlight_dept_seeds'] = ['skill_ward_off', 'skill_pelt_barrage', 'skill_harden', 'skill_headlong', 'skill_overdrive', 'skill_bellow']
SH['starlight_cafe'] = ['mend_berry', 'clear_berry', 'orange_peel', 'herb_salve', 'herb_tonic']
SH['starlight_gifts'] = ['velvet_ribbon', 'night_glass', 'fern_sprig', 'tide_pearl', 'hive_wax', 'down_plume', 'salt_stone', 'static_coil']
SH['starlight_seeds'] = ['skill_glitter_shot', 'skill_moon_glint', 'skill_dizzy_pulse', 'skill_fly_by', 'skill_shove_off', 'skill_slip_away', 'skill_dive_peck', 'skill_tangle_root', 'skill_spray_burst', 'skill_rock_slam']
IT['pickups']['starlight:5,35'] = 'herb_elixir'
IT['pickups']['starlight:44,2'] = 'skill_bellow'
IT['hiddenPickups']['starlight:22,9'] = 'spark_bloom'
# ---- gym 4 ----
T = TR['trainers']
for k in ('sable', 'marlo', 'cass', 'remy'): assert k not in T, k
SETS = {
    '134': ['blind_spot', 'night_nip', 'slip_away', 'sly_jab', 'ambush', 'pilfer'],
    '135': ['blind_spot', 'night_nip', 'slip_away', 'sly_jab', 'ambush', 'jeer'],
    '124': ['gust', 'echo_pulse', 'mind_ping', 'wing_cut', 'gale_burst', 'mend'],
    '125': ['gust', 'echo_pulse', 'mind_ping', 'wing_cut', 'gale_burst', 'hand_off'],
    '120': ['blind_spot', 'night_nip', 'slip_away', 'quick_hop', 'ambush', 'chomp'],
    '121': ['shade_veil', 'blind_spot', 'night_nip', 'slip_away', 'ambush', 'quick_hop'],
    '136': ['glitter_shot', 'twinkle', 'sprite_jab', 'soft_song', 'quick_hop', 'mend'],
    '137': ['glitter_shot', 'wonder_beam', 'sprite_jab', 'soft_song', 'quick_hop', 'nectar_sip'],
    '142': ['blind_spot', 'night_nip', 'scoop_dive', 'slip_away', 'fly_by', 'ambush'],
}
STRAT = {'name': 'trickster', 'debuff': {'acc': -1}, 'setup': {'eva': 1}}
DOC = ('TRICKSTER: opens with accuracy drops (BLIND SPOT) and evasion (SHADE VEIL), fishes for crits (NIGHT NIP, '
       'MIND PING, SCOOP DIVE) and pivots out (SLIP AWAY, FLY BY) to break momentum. Ace holds NIGHT GLASS; from 3 badges the team holds MEND BERRY.')
T['sable'] = {'class': 'LEADER', 'name': 'Sable', 'area': 'gym4', 'x': 5, 'y': 2, 'dir': 'down', 'sight': 0, 'sprite': 'keeper', 'pay': 60,
    'leader': True, 'badge': 'encore', 'gift': 'skill_blind_spot', 'team': [[136, 13], [124, 13], [134, 14]],
    'before': ['Welcome to the STARLIGHT STAGE. I am SABLE.', 'Watch closely. Now you see my team...', '...and now you don\'t. Shall we begin the show?'],
    'lose': ['Bravo! You saw through every trick.', 'Take a bow, and the ENCORE BADGE.'],
    'after': ['That SKILL SEED teaches BLIND SPOT. Make them swing at nothing.', 'Come back with more badges and I\'ll have new tricks.', 'The roads north and south of the city are still closed.'],
    'gym': True, 'pool': [136, 124, 134],
    'poolTiers': {'0': [136, 124, 134], '1': [136, 124, 120, 134], '2': [137, 125, 120, 135], '3': [137, 125, 142, 121, 135], '5': [125, 137, 142, 121, 125, 135]},
    'strategy': STRAT, 'sets': SETS, 'aceItem': 'night_glass', 'teamItem': [3, 'mend_berry'], '_doc_strategy': DOC, 'underLevelOk': True}
def gt(k, cls, name, x, y, d, spr, pool, tiers, team, before, lose, after):
    T[k] = {'class': cls, 'name': name, 'area': 'gym4', 'x': x, 'y': y, 'dir': d, 'sight': 0, 'sprite': spr, 'pay': 30, 'gym': True,
        'pool': pool, 'poolTiers': tiers, 'strategy': STRAT, 'sets': SETS, 'team': team, 'before': before, 'lose': lose, 'after': after, 'underLevelOk': True}
gt('marlo', 'STAGEHAND', 'Marlo', 10, 4, 'left', 'boy', [134, 120], {'0': [134, 120], '2': [135, 120], '3': [135, 121]}, [[134, 10], [120, 11]],
   ['Lights down! Nobody gets backstage without a fight.'], ['Okay, okay, the curtain\'s yours.'], ['SABLE\'s team makes you miss.', 'Hit hard while you still can.'])
gt('cass', 'ASSISTANT', 'Cass', 1, 6, 'right', 'girl', [124, 136], {'0': [124, 136], '2': [125, 137], '4': [125, 137, 142]}, [[124, 10], [136, 11]],
   ['Pick a card, any card! ...Wrong card. Battle!'], ['You found the trick!'], ['Their tricks only work if you stay in.', 'Switching out wipes the slate clean.'])
gt('remy', 'CARD SHARP', 'Remy', 10, 8, 'left', 'sailor', [142, 134], {'0': [134, 136], '3': [142, 135], '4': [142, 135, 121]}, [[134, 10], [136, 11]],
   ['The house always wins. Let\'s see your hand.'], ['A full house... of losses.'], ['Watch for lucky hits. SABLE\'s team aims for the weak spots.'])
# ---- quests ----
Q = QS['quests']
for k in ('ticket_cape', 'costume_spirit', 'show_seancat_stage'): assert k not in Q, k
Q['ticket_cape'] = {'type': 'deliver', 'title': 'The lost ticket', 'npc': {'area': 'starlight', 'x': 4, 'y': 10, 'sprite': 'ranger', 'name': 'Ines', 'dir': 'down'},
    'to': {'area': 'cape', 'x': 26, 'y': 13, 'sprite': 'boy', 'name': 'Toby', 'dir': 'left'},
    'ask': ['Ugh. A fan dropped a front-row ticket at the STAGE door tonight.', 'Name on it says TOBY, CAPE HALCYON. Could you take it back to him?'],
    'remind': ['TOBY is in CAPE HALCYON, near the LAUNCH RANGE gate. The show won\'t wait!'],
    'deliverLines': ['My ticket! I turned my whole house upside down looking for it!', 'You came all the way from STARLIGHT? Here, please take this.'],
    'thanks': ['TOBY got his ticket? Front row, too. You made his night.'], 'after': ['The STAGE is packed every night. SABLE never repeats a trick.'],
    'reward': {'money': 1200, 'item': 'spotlight_pod', 'n': 3}}
Q['costume_spirit'] = {'type': 'deliver', 'title': 'Costume run', 'npc': {'area': 'starlight', 'x': 36, 'y': 29, 'sprite': 'keeper', 'name': 'Odette', 'dir': 'down'},
    'to': {'area': 'spirit', 'x': 18, 'y': 5, 'sprite': 'elder', 'name': 'Madame Vey', 'dir': 'down'},
    'ask': ['I sew costumes for the STAGE. This cloak is for MADAME VEY at SPIRIT CAMP.', 'She wears it for readings. Could you take it to her? North of CAPE HALCYON, on the river road.'],
    'remind': ['MADAME VEY lives at SPIRIT CAMP, between the little houses. Mind the cloak!'],
    'deliverLines': ['My cloak! The stars on the hem are sewn just right...', 'The spirits will approve. Take this, with my thanks.'],
    'thanks': ['MADAME VEY loved it? She sent a note saying the cloak "feels haunted." Perfect!'], 'after': ['Next I\'m making SABLE a cape that changes color.'],
    'reward': {'money': 1500, 'item': 'night_glass', 'n': 1}}
Q['show_seancat_stage'] = {'type': 'show', 'species': 160, 'title': 'Star of the show', 'npc': {'area': 'starlight', 'x': 28, 'y': 29, 'sprite': 'elder', 'name': 'Director Hale', 'dir': 'down'},
    'ask': ['I\'m casting a ghost story for the STAGE. I need a monster with real presence.', 'They say SPIRIT CAMP has cats that stare at things no one else can see. Show me a SEANCAT!'],
    'remind': ['Still looking for my star. A SEANCAT, from SPIRIT CAMP. They do grow up from SEANKIT, you know.'],
    'thanks': ['Look at that stare! Chills! You\'re both hired... well, it is.', 'Here, a little something from the props room.'],
    'after': ['Opening night is sold out. Your SEANCAT would have been a star.'], 'reward': {'item': 'velvet_ribbon', 'n': 1}}
for f, d in (('moves.json', MVD), ('monsters.json', D), ('items.json', IT), ('trainers.json', TR), ('quests.json', QS)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('starlight data added')
