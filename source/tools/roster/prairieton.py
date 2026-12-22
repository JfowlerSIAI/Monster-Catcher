# v0.56: PRAIRIETON town + Sinkhole gym data. Spec: design/specs/areas/08-prairieton.md. Idempotent.
import json, sys, os
ROOT = sys.argv[1]; P = lambda f: os.path.join(ROOT, 'data', f)
IT = json.load(open(P('items.json'))); TR = json.load(open(P('trainers.json'))); QS = json.load(open(P('quests.json'))); ST = json.load(open(P('story.json')))
if 'drhale' in TR['trainers']: print('already added'); sys.exit()
MV = json.load(open(P('moves.json')))['moves']
spec = open(os.path.join(ROOT, '..', 'design', 'specs', 'areas', '08-prairieton.md')).read()
S = json.loads(spec.split('```json\n')[1].split('```')[0]); G = S['gym']; T = TR['trainers']; I = IT['items']
# ---- items + shops ----
I['scholar_pod'] = {'name': 'BOOK POD', 'price': 300, 'use': 'battle', 'effect': {'kind': 'catch', 'mult': 1, 'cond': {'types': ['Psychic', 'Fighting']}, 'bonus': 3, 'col': ['#e8d8b0', '#8a3a3a']},
    'desc': 'A campus pod bound like a book. Works 3x better on Psychic and Fighting.'}
I['thinking_cap'] = {'name': 'THINKING CAP', 'price': 5000, 'use': 'field', 'effect': {'kind': 'hold', 'hold': {'hook': 'type_boost', 'type': 'Psychic', 'mult': 1.2}}, 'desc': 'Held: Psychic moves deal 20% more damage.'}
for k, price in S['shop']['items'].items():
    if k.startswith('skill_') and k not in I:
        m = k[6:]; I[k] = {'name': 'SKILL SEED', 'price': price, 'use': 'field', 'effect': {'kind': 'teach', 'move': m}, 'desc': f"Teaches {MV[m]['name']} ({MV[m]['type']}) to a compatible monster. Used up after one use."}
CORE = ['seed_pod', 'herb_salve', 'herb_tonic', 'spark_bloom', 'cleanse_leaf']
IT['shops']['prairieton_market'] = CORE + S['shop']['extra']
IT['shops']['prairieton_market_seeds'] = S['shop']['seeds']
IT['shops']['prairieton_cafe'] = S['cafe']['stock']
IT['pickups']['prairieton:3,30'] = S['pickups'][0]
IT['pickups']['prairieton:44,4'] = S['pickups'][1]
IT['hiddenPickups']['prairieton:2,16'] = S['hidden'][0]
# ---- gym 6 ----
common = {'area': 'gym6', 'sight': 0, 'gym': True, 'strategy': G['strategy'], 'sets': G['sets']}
T['drhale'] = dict(common, **{'class': 'LEADER', 'name': 'Dr. Hale', 'x': 5, 'y': 2, 'dir': 'down', 'sprite': 'hiker', 'pay': 60, 'leader': True,
    'badge': G['badge'], 'gift': G['gift'], 'team': [[56, 13], [22, 13], [71, 14]], 'pool': G['poolTiers']['0'], 'poolTiers': G['poolTiers'],
    'aceItem': G['aceItem'], 'teamItem': G['teamItem'], '_doc_strategy': G['plan'],
    'before': ['Morning! Counted the herd at dawn. All there. Now, you.', 'No, not the Director. Different Hale. Everyone asks.', 'Out here nothing backs down. Ready?'],
    'lose': ['Well, look at that. Flattened.', 'Soil never lies. You earned the SINKHOLE BADGE.'],
    'after': ['That SKILL SEED teaches DEEP DIG. Keep your head down.', 'The floor sinks an inch a year. Come back before it is gone.']})
POS = {'rowdy': (10, 4), 'bramwell': (1, 6), 'adele': (10, 8)}
TALK = {'rowdy': (['Yee-haw! Into the bowl with you!'], ['Bucked off.'], ['We never back out here.', 'So make us pay for it.']),
        'bramwell': (['I have been taking notes on the herd. Now on you!'], ['Noted.'], ['One hit is never enough in this gym.', 'Plan for two.']),
        'adele': (['Careful, that is a live soil sample.'], ['Contaminated.'], ['Their biggest swings leave them', 'open, or hurting. Watch for it.'])}
for k, (cls, name, spr, ids, hint) in G['support'].items():
    b, l, a = TALK[k]
    T[k] = dict(common, **{'class': cls, 'name': name, 'x': POS[k][0], 'y': POS[k][1], 'dir': 'right' if POS[k][0] < 5 else 'left', 'sprite': spr, 'pay': 30,
        'team': [[ids[0], 10], [ids[1], 11]], 'pool': ids, 'before': b, 'lose': l, 'after': a})
# ---- campus trainers (outdoors) ----
CPOS = {'prof_ito': (30, 9, 'down', 3), 'libby': (15, 9, 'down', 3), 'theo': (26, 16, 'left', 3)}
CTALK = {'prof_ito': (['Office hours are over. Pop quiz!'], ['Full marks.'], ['Minds get tired out here.', 'Bugs and ghosts bother them.']),
         'libby': (['Shhh! ...Battle quietly, please.'], ['Overdue fine paid.'], ['Please return your books,', 'or something eats them.']),
         'theo': (['I have not slept since Tuesday. Fight me!'], ['Zzz...'], ['Exam season. Everyone battles', 'just to stay awake.'])}
for k, (cls, name, spr, pay, team, hint) in S['campus'].items():
    x, y, d, sight = CPOS[k]; b, l, a = CTALK[k]; assert k not in T
    T[k] = {'class': cls, 'name': name, 'area': 'prairieton', 'x': x, 'y': y, 'dir': d, 'sight': sight, 'sprite': spr, 'pay': pay, 'team': team, 'before': b, 'lose': l, 'after': a}
# ---- quests ----
Q = QS['quests']
def quest(k, title, npc, extra, ask, remind, thanks, after):
    typ, _, _, target, reward, _ = S['quests'][k]
    assert k not in Q
    Q[k] = dict({'type': typ, 'title': title, 'npc': npc, 'ask': ask, 'remind': remind, 'thanks': thanks, 'after': after, 'reward': reward}, **extra)
N = lambda area, x, y, spr, name, d='down': {'area': area, 'x': x, 'y': y, 'sprite': spr, 'name': name, 'dir': d}
quest('show_foliarch', 'Rare book eater', N('prairieton', 34, 9, 'elder', 'Dean Porter'), {'species': 185},
    ['Someone is eating the rare books. Page by page.', 'The culprit is a FOLIARCH, I am sure. Show me one?'], ['No FOLIARCH yet? Something on the road north of the spring eats pages.'],
    ['So this is what reads them. It looks rather proud.', 'Take this. I have stopped thinking about it.'], ['The books are under glass now.'])
quest('samples_prairieton', 'Lake samples', N('prairieton', 21, 7, 'keeper2', 'Priya'), {'to': dict(N('bigwater', 13, 6, 'elder', 'Gauge Keeper Ro'), beat='b2_gauge'),
    'deliverLines': ['Sample bottles from the campus? About time.', 'The lake is measured. Tell Priya to check the line.']},
    ['We need the lake gauge to check our numbers.', 'Take these sample bottles to GAUGE KEEPER RO at BIGWATER?'],
    ['Ro is at the lake gauge in BIGWATER.'], ['Ro got them? Good. The numbers match, sadly.'], ['I am still reading the chart.'])
quest('seed_dizzy', 'Field study', N('prairieton', 36, 15, 'boy', 'Emil'), {'item': 'skill_dizzy_pulse'},
    ['My thesis is on confusion and I have no data.', 'Bring me a DIZZY PULSE SKILL SEED for a demo?'], ['A DIZZY PULSE SKILL SEED. The CAMPUS STORE sells them.'],
    ['Splendid. I am already confused.', 'Here, grant money.'], ['Chapter one is done. It is about confusion.'])
# ---- story beats ----
def beat(k, x, y, spr, d, lines, after):
    b = S['beats'][k]
    ST['beats'][k] = {'area': b['area'], 'x': x, 'y': y, 'sprite': spr, 'name': b['person'], 'dir': d, 'need': b['need'], 'lines': lines,
        'battle': b['battle'], 'after': after, 'hide': False, 'give': None}
beat('b5_lab', 8, 4, 'keeper', 'down',
    ['I mapped every report. Lake, spring, river: all the same beat.', 'Under the limestone it is one body of water. It has a pulse.', 'Strongest at the GREAT SINK. DR. AMAYA sealed it and went south.'],
    ['One water, one pulse. I cannot stop looking at it.'])
beat('b6_south', 16, 17, 'ranger', 'down',
    ['Six badges. That is what the storm crews ask for.', 'The GOLD COAST bridge is open to you now.', 'And airboats run south of BIGWATER.'],
    ['Bridge open, boats running. South is yours.'])
for f, d in (('items.json', IT), ('trainers.json', TR), ('quests.json', QS), ('story.json', ST)):
    json.dump(d, open(P(f), 'w'), indent=1, ensure_ascii=False)
print('prairieton data added')
