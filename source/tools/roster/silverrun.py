# v0.54: SILVERRUN town data. Spec: design/specs/areas/06-silverrun.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); QS = json.load(open(P('quests.json'))); ST = json.load(open(P('story.json')))
if 'tully2' in TR['trainers']: print('already added'); sys.exit()
MV = json.load(open(P('moves.json')))['moves']
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '06-silverrun.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0]); I = IT['items']
I['crystal_pod'] = {'name': 'PURE POD', 'price': 300, 'use': 'battle', 'effect': {'kind': 'catch', 'mult': 1, 'cond': {'types': ['Fairy', 'Normal']}, 'bonus': 3, 'col': ['#d8f4f4', '#3aa8b8']},
    'desc': 'A Silverrun pod, clear as the spring. Works 3x better on Fairy and Normal monsters.'}
I['spring_crystal'] = {'name': 'SPRING CRYSTAL', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Fairy', 'mult': 1.2}}, 'desc': 'Held: Fairy moves deal 20% more damage.'}
for k, price in S['shop']['items'].items():
    if k.startswith('skill_') and k not in I:
        m = k[6:]; I[k] = {'name': 'SKILL SEED', 'price': price, 'use': 'field', 'effect': {'kind': 'teach', 'move': m}, 'desc': f"Teaches {MV[m]['name']} ({MV[m]['type']}) to a compatible monster. Used up after one use."}
CORE = ['seed_pod', 'herb_salve', 'herb_tonic', 'spark_bloom', 'cleanse_leaf']
IT['shops']['silverrun_market'] = CORE + S['shop']['extra']
IT['shops']['silverrun_market_seeds'] = S['shop']['seeds']
IT['pickups']['silverrun:12,5'] = S['pickups'][0]
IT['hiddenPickups']['silverrun:30,11'] = S['hidden'][0]
# ---- rival rematch (levels follow badges, like tully1) ----
t1 = TR['trainers']['tully1']
TR['trainers']['tully2'] = dict(t1, team=S['trainers']['tully2'][4], before=['Down by the water. Go!'], lose=['You got better again!'],
    after=['I am off to ask the campus people in PRAIRIETON.'])
# ---- quests ----
Q = QS['quests']
def quest(k, title, npc, extra, ask, remind, thanks, after):
    typ, _, _, target, reward, _ = S['quests'][k]
    assert k not in Q
    Q[k] = dict({'type': typ, 'title': title, 'npc': npc, 'ask': ask, 'remind': remind, 'thanks': thanks, 'after': after, 'reward': reward}, **extra)
N = lambda area, x, y, spr, name, d='down': {'area': area, 'x': x, 'y': y, 'sprite': spr, 'name': name, 'dir': d}
quest('show_springmaid', 'The real thing', N('silverrun', 24, 13, 'girl', 'Coralie', 'left'), {'species': 89},
    ['I swim in the underwater show with a fake tail.', 'Just once, show me a real SPRINGMAID!'], ['No SPRINGMAID yet? They like quiet springs.'],
    ['Look how it moves! I have been doing it wrong.', 'Here. It glints like the spring.'], ['Tonight I practice that twirl.'])
quest('lens_silverrun', 'Boat glass', N('silverrun', 18, 16, 'sailor', 'Captain Ferris'), {'to': N('cape', 21, 16, 'boy', 'Nova'),
    'deliverLines': ['A lens made of boat glass? For me?', 'Tell the captain I can see the whole launch pad!']},
    ['A kid in CAPE HALCYON watches every launch.', 'I ground them a lens from old boat glass. Take it to NOVA?'],
    ['NOVA is at the launch view park in CAPE HALCYON.'], ['Saw the whole pad, did they? Good. Take this.'], ['I have plenty of old glass left.'])
quest('seed_ward', 'Hold your ground', N('silverrun', 18, 9, 'picker', 'Sunny'), {'item': 'skill_ward_off'},
    ['My monster keeps getting pushed around in the spring.', 'Could you bring me a WARD OFF SKILL SEED?'], ['A WARD OFF SKILL SEED. Markets sell them.'],
    ['Now nothing shoves us around!', 'Take these for your trouble.'], ['We held our ground all morning.'])
# ---- story beats ----
def beat(k, x, y, spr, d, lines, after):
    b = S['beats'][k]
    ST['beats'][k] = {'area': b['area'], 'x': x, 'y': y, 'sprite': spr, 'name': b['person'], 'dir': d, 'need': b['need'], 'lines': lines,
        'battle': b['battle'], 'after': after, 'hide': False, 'give': None}
beat('b3_boat', 21, 15, 'sailor', 'down',
    ['Last month the spring just stopped. One hour, glass flat.', 'DR. AMAYA timed it with a kitchen timer and said, "It\'s breathing."', 'I thought she was joking. She was not smiling.'],
    ['One hour. Not one bubble.'])
beat('b4_tully', 23, 17, 'boy', 'left',
    ['Wait up! ...Out of breath. One second.', 'I have something to tell you, but rematch first. By the basin!'],
    ['I wrote down every place she stopped.', 'They are all places where water comes up.', 'I am off to ask the campus people in PRAIRIETON.'])
for f, d in (('items.json', IT), ('trainers.json', TR), ('quests.json', QS), ('story.json', ST)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('silverrun data added')
