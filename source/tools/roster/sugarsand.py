# v0.59: SUGARSAND town data. Spec: design/specs/areas/11-sugarsand.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
IT = json.load(open(P('items.json'))); QS = json.load(open(P('quests.json'))); ST = json.load(open(P('story.json')))
if 'sugarsand_market' in IT['shops']: print('already added'); sys.exit()
MV = json.load(open(P('moves.json')))['moves']
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '11-sugarsand.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0]); I = IT['items']
I['quartz_pod'] = {'name': 'GEM POD', 'price': 300, 'use': 'battle', 'effect': {'kind': 'catch', 'mult': 1, 'cond': {'types': ['Rock', 'Steel', 'Ice']}, 'bonus': 3, 'col': ['#f8f4ff', '#8ab0d0']},
    'desc': 'A pod cut from white quartz. Works 3x better on Rock, Steel and Ice.'}
I['frost_shell'] = {'name': 'FROST SHELL', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Ice', 'mult': 1.2}}, 'desc': 'Held: Ice moves deal 20% more damage.'}
for k, price in S['shop']['items'].items():
    if k.startswith('skill_') and k not in I:
        m = k[6:]; I[k] = {'name': 'SKILL SEED', 'price': price, 'use': 'field', 'effect': {'kind': 'teach', 'move': m}, 'desc': f"Teaches {MV[m]['name']} ({MV[m]['type']}) to a compatible monster. Used up after one use."}
CORE = ['seed_pod', 'herb_salve', 'herb_tonic', 'spark_bloom', 'cleanse_leaf']
IT['shops']['sugarsand_market'] = CORE + S['shop']['extra']
IT['shops']['sugarsand_market_seeds'] = S['shop']['seeds']
IT['shops']['sugarsand_treats'] = S['cafe']['stock']
IT['pickups']['sugarsand:2,5'] = S['pickups'][0]
IT['hiddenPickups']['sugarsand:31,19'] = S['hidden'][0]
Q = QS['quests']
N = lambda area, x, y, spr, name, d='down': {'area': area, 'x': x, 'y': y, 'sprite': spr, 'name': name, 'dir': d}
def quest(k, title, npc, extra, ask, remind, thanks, after):
    typ, _, _, target, reward, _ = S['quests'][k]
    assert k not in Q
    Q[k] = dict({'type': typ, 'title': title, 'npc': npc, 'ask': ask, 'remind': remind, 'thanks': thanks, 'after': after, 'reward': reward}, **extra)
quest('show_coqualith', 'A real castle', N('sugarsand', 11, 22, 'elder', 'Shelby'), {'species': S['quests']['show_coqualith'][3]},
    ['I judge the sandcastle contest.', 'Ten years of towers. I want a real castle.', 'Show me a COQUALITH?'], ['No COQUALITH yet? I will wait. The tide will not.'],
    ['Walls! Turrets! It even blinks.', 'First prize goes to you.'], ['Nothing else will ever win.'])
quest('cone_sugarsand', 'Cold delivery', N('sugarsand', 23, 14, 'grower', 'Pops'), {'to': N('prairieton', 21, 7, 'keeper2', 'Priya'),
    'deliverLines': ['Ice cream? Packed in frost?', 'Still solid. The whole lab thanks you.']},
    ['A regular of mine studies at PRAIRIETON.', 'Take this ice cream to PRIYA by the lab? It is packed in frost.'],
    ['PRIYA is by the lab in PRAIRIETON.'], ['Not one drip? You are hired.'], ['She has already ordered more.'])
quest('seed_glitter', 'Sunset show', N('sugarsand', 13, 19, 'girl', 'Bix'), {'item': 'skill_glitter_shot'},
    ['My beach show is at sunset and it needs sparkle.', 'Bring me a GLITTER SHOT SKILL SEED?'], ['A GLITTER SHOT SKILL SEED. DUNE MARKET has them.'],
    ['Oh, it shines!', 'Front row is yours. Take this too.'], ['Same time tomorrow. Bring shades.'])
b = S['beats']['b_sugar']
ST['beats']['b_sugar'] = {'area': b['area'], 'x': 15, 'y': 25, 'sprite': 'sailor', 'name': b['person'], 'dir': 'down', 'need': b['need'],
    'lines': ['The tide here missed a turn. Twice.', 'A scientist paid for her ice cream with a sample of sea water.', 'She said the sea was "catching its breath."', 'Here. I have no use for this.'],
    'battle': None, 'after': ['Still listening to that tide.'], 'hide': False, 'give': {'item': 'grand_remedy', 'n': 1}}
for f, d in (('items.json', IT), ('quests.json', QS), ('story.json', ST)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('sugarsand data added')
