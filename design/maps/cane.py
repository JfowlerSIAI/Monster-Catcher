# CANEFIELD ROAD (Route 3), 56x34. See design/specs/ROUTE-DESIGN.md.
# A farm road runs straight west beside the fields. A side canal (x31-32) has washed it out: detour north through the
# working cane field to a farm bridge. The next road bridge (x13-14) is raised: detour south over the burned field to
# the pump's sluice gate, then up through the pump yard. E entry rows 15-16, W exit rows 17-18 (Bigwater).
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map
W, H = 56, 34
m = Map(W, H); f = m.f; p = m.p
f(2, 2, W - 4, H - 4, '.')
# side canals, north-south, ruler straight
f(31, 2, 2, 30, '~'); f(31, 4, 2, 2, 'B')              # farm bridge
f(13, 2, 2, 30, '~'); f(13, 27, 2, 2, 'B')             # sluice gate
f(31, 13, 4, 7, '~'); p([(35, 14), (35, 17), (30, 18), (30, 13)], '~'); p([(36, 13), (29, 19), (35, 19)], 'R')  # washout
# ---- section 1: working cane field (x33-53, north of the road) ----
f(33, 8, 21, 2, '~'); f(39, 8, 2, 2, 'B'); f(52, 8, 2, 2, '.')  # field ditch
f(33, 12, 21, 1, 'T'); f(42, 12, 7, 1, 'L'); f(52, 12, 2, 1, '.')  # ditch bank: hop down = way home
f(50, 13, 4, 2, ',')
for x in (37, 43, 49):  f(x, 2, 4 if x != 49 else 3, 2, ',')     # cane blocks north of the ditch
f(34, 6, 19, 2, ','); f(46, 2, 1, 6, 'T'); f(46, 5, 1, 2, '.')   # uncut row with one gap
f(40, 3, 1, 3, 'T')
f(52, 2, 2, 2, ',')
# farm road
f(36, 15, 20, 2, ':'); f(15, 15, 15, 2, ':'); f(2, 15, 11, 2, ':'); f(0, 17, 5, 2, ':'); f(4, 15, 2, 4, ':')
# south-east: snail pond (side pocket off the road)
f(33, 20, 21, 1, 'T'); f(44, 20, 3, 1, '.')
f(38, 24, 9, 4, '~'); f(33, 22, 5, 10, ','); f(47, 22, 7, 7, ','); f(38, 29, 16, 3, ',')
# ---- section 2: burned field (x15-30) ----
f(15, 2, 16, 29, ';'); f(15, 2, 16, 1, 'T')
f(15, 15, 15, 2, ':'); p([(30, 18), (30, 13)], '~'); p([(29, 19)], 'R')
f(15, 9, 16, 1, 'T'); f(23, 9, 3, 1, ';')              # old windbreak
f(16, 4, 6, 3, ','); f(25, 11, 5, 2, ',')              # cane nobody cut
f(15, 21, 16, 3, ','); 
f(17, 27, 3, 2, ','); f(24, 25, 4, 2, ','); f(15, 31, 16, 1, ';')
# ---- section 3: pump yard (x2-12) ----
f(2, 2, 11, 30, '.'); f(2, 2, 11, 1, 'T')
f(2, 5, 4, 2, '~'); f(2, 3, 2, 2, ',')                 # intake pond beside the pump house
f(8, 13, 5, 1, 'F'); f(9, 17, 2, 11, ':'); f(10, 27, 3, 2, ':'); f(9, 15, 2, 4, ':')
f(2, 15, 11, 2, ':');   f(3, 23, 5, 7, ',')
f(0, 17, 6, 2, ':')
f(35, 6, 1, 2, 'T'); p([(35, 13)], 'R'); p([(22, 9)], ';')
rows = m.rows()
PUMP = dict(x=6, y=7, w=5, h=5, door=(8, 11))
TRAINERS = {'ozzie': (35, 2, 'down', 4), 'birdie': (22, 9, 'right', 3), 'clyde': (12, 25, 'down', 3), 'posy': (43, 23, 'left', 5)}
SIGNS = [(38, 14), (11, 11), (27, 14)]
NPCS = [(50, 4), (20, 18)]
ITEMS = {'herb_tonic': (28, 14), 'sprout_pod': (36, 30), 'skill_headlong': (53, 3), 'herb_elixir': (3, 30)}
ENTRY, EXIT = [(55, 15), (55, 16)], [(0, 17), (0, 18)]
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
BLOCKS = {(i, j) for i in range(PUMP['x'], PUMP['x'] + 5) for j in range(PUMP['y'], PUMP['y'] + 5) if (i, j) != PUMP['door']}
BLOCKS |= {(t[0], t[1]) for t in TRAINERS.values()} | set(SIGNS) | set(NPCS) | {v for k, v in ITEMS.items() if k != 'herb_elixir'}
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if rows[c[1]][c[0]] in 'T~FRLS' or c in BLOCKS: break
        s.add(c)
    return s
if __name__ == '__main__':
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    m.check(ENTRY + EXIT, BLOCKS)
    grass = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    print('avoid grass', bool(m.reach(ENTRY[0], BLOCKS | grass) & set(EXIT)), bool(m.reach(EXIT[0], BLOCKS | grass) & set(ENTRY)))
    for k in TRAINERS: print(k, 'mandatory', not (m.reach(ENTRY[0], BLOCKS | sight(k)) & set(EXIT)))
