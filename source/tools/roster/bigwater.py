# v0.51: BIGWATER town data. Spec: design/specs/areas/03-bigwater.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); QS = json.load(open(P('quests.json'))); ST = json.load(open(P('story.json')))
if 'lou' in TR['trainers']: print('already added'); sys.exit()
MV = json.load(open(P('moves.json')))['moves']
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '03-bigwater.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0]); G = S['gym']; T = TR['trainers']; I = IT['items']
# ---- items + shop ----
def pod(k, name, types, col, desc): I[k] = {'name': name, 'price': 300, 'use': 'battle', 'effect': {'kind': 'catch', 'mult': 1, 'cond': {'types': types}, 'bonus': 3, 'col': col}, 'desc': desc}
pod('muck_pod', 'MUCK POD', ['Ground', 'Fire'], ['#4a3420', '#d8702c'], 'A Bigwater pod packed with black field soil. Works 3x better on Ground and Fire monsters.')
for k, name, ty in (('coal_bead', 'COAL BEAD', 'Fire'), ('clay_charm', 'CLAY CHARM', 'Ground')):
    I[k] = {'name': name, 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': ty, 'mult': 1.2}}, 'desc': f'Held: {ty} moves deal 20% more damage.'}
for k, price in S['shop']['items'].items():
    if k.startswith('skill_') and k not in I:
        m = k[6:]; I[k] = {'name': 'SKILL SEED', 'price': price, 'use': 'field', 'effect': {'kind': 'teach', 'move': m}, 'desc': f"Teaches {MV[m]['name']} ({MV[m]['type']}) to a compatible monster. Used up after one use."}
CORE = ['seed_pod', 'herb_salve', 'herb_tonic', 'spark_bloom', 'cleanse_leaf']
IT['shops']['bigwater_market'] = CORE + S['shop']['extra']
IT['shops']['bigwater_market_seeds'] = S['shop']['seeds']
IT['pickups']['bigwater:32,29'] = 'herb_elixir'
IT['pickups']['bigwater:36,18'] = 'skill_spray_burst'
IT['hiddenPickups']['bigwater:9,33'] = 'full_bloom'
# ---- gym 5 ----
common = {'area': 'gym5', 'sight': 0, 'gym': True, 'strategy': G['strategy'], 'sets': G['sets']}
T['lou'] = dict(common, **{'class': 'LEADER', 'name': 'Lou', 'x': 5, 'y': 2, 'dir': 'down', 'sprite': 'picker', 'pay': 60, 'leader': True,
    'badge': G['badge'], 'gift': G['gift'], 'team': [[109, 13], [132, 13], [95, 14]], 'pool': G['poolTiers']['0'], 'poolTiers': G['poolTiers'],
    'aceItem': G['aceItem'], 'teamItem': G['teamItem'], '_doc_strategy': G['plan'],
    'before': ["Ha! A visitor! I'm BIG LOU. Pull up a bucket.", 'A good fight is like a good fish. You let it tire itself out.', 'I have all day. Do you?'],
    'lose': ['Ha ha ha! You landed me!', "Now that's a catch. Take the LUNKER BADGE."],
    'after': ['That SKILL SEED teaches BRINE SOAK. Give it time to sink in.', 'Come back with more badges and I will use heavier line.']})
POS = {'dale': (10, 4), 'minnow': (10, 6), 'skeet': (10, 8)}
TALK = {'dale': (['Boots off the live wells! You are up against the DECKHAND.'], ['Man overboard... me.'], ['BIG LOU likes to poison you and wait.', 'Bring a cure, or a monster that shrugs poison off.']),
        'minnow': (['Fresh bait! Fresh battle! Which one will you take?'], ['Sold out.'], ['Waiting is what they want here.', 'End it fast, before the clock does it for you.']),
        'skeet': (['Shh. I fish at night and nap all day. You woke me.'], ['Back to my nap, then.'], ['They dig in and heal up, over and over.', 'So find their weak side and hit it.'])}
for k, (cls, name, spr, ids, hint) in G['support'].items():
    b, l, a = TALK[k]
    T[k] = dict(common, **{'class': cls, 'name': name, 'x': POS[k][0], 'y': POS[k][1], 'dir': 'left', 'sprite': spr, 'pay': 30,
        'team': [[ids[0], 10], [ids[1], 11]], 'pool': ids, 'before': b, 'lose': l, 'after': a})
# ---- quests ----
Q = QS['quests']
def quest(k, title, npc, extra, ask, remind, thanks, after):
    typ, _, _, target, reward, _ = S['quests'][k]
    assert k not in Q
    Q[k] = dict({'type': typ, 'title': title, 'npc': npc, 'ask': ask, 'remind': remind, 'thanks': thanks, 'after': after, 'reward': reward}, **extra)
N = lambda area, x, y, spr, name, d='down': {'area': area, 'x': x, 'y': y, 'sprite': spr, 'name': name, 'dir': d}
quest('show_riverlash', 'The boxing fish', N('bigwater', 24, 16, 'hiker', 'Boyd'), {'species': 47},
    ['They say a river monster out there can box.', 'I want to see it. Show me a RIVERLASH!'], ['Still no RIVERLASH? Try the rivers.'],
    ['Look at that hook! I would not arm wrestle it.', 'Here, this is for you.'], ['I have been practicing my jab. Just in case.'])
quest('ice_bigwater', 'Fish on ice', N('bigwater', 19, 28, 'girl', 'Etta'), {'to': N('beacon', 7, 21, 'sailor', 'Rook', 'up'),
    'deliverLines': ['A BIGWATER catch, still cold! Etta never forgets.', 'Tell them the salt water misses them.']},
    ['My friend ROOK fishes by the south wall in BEACON INLET.', 'Could you take them this lake catch? It is on ice.'],
    ['ROOK is in BEACON INLET, by the south wall. Before it melts!'], ['ROOK liked it? Good. They owed me a thank you.'], ['Next time I will send two. Do not tell ROOK.'])
quest('seed_chomp_lou', 'Nibbler', N('bigwater', 33, 32, 'boy', 'Junior'), {'item': 'skill_chomp'},
    ['My monster only nibbles. It should BITE!', 'Got a SKILL SEED for CHOMP?'], ['A CHOMP SKILL SEED. The CHOMPing one.'],
    ['CHOMP! Ow! It works! Here, take this.'], ['It chomped my shoe. I am so proud.'])
# ---- story beat ----
ST['beats']['b2_gauge'] = {'area': 'bigwater', 'x': 13, 'y': 6, 'sprite': 'elder', 'name': 'Gauge Keeper Ro', 'dir': 'down', 'need': {'badges': 1, 'beats': ['b1_lab']},
    'lines': ['The lake dropped a foot in one night. It was back by breakfast.', 'DR. AMAYA measured it, laughed, and went north to look at springs.', 'She left these for whoever came looking.'],
    'battle': None, 'after': ['North, she said. Where the springs are.'], 'hide': False, 'give': {'item': 'herb_elixir', 'n': 2}}
ST['beats']['b1_lab']['after'] = ['Her last note on the door says BIGWATER. Something about the lake level.', 'Take the farm road west of town. I will catch up!']
for f, d in (('items.json', IT), ('trainers.json', TR), ('quests.json', QS), ('story.json', ST)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('bigwater data added')
