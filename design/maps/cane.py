# CANEFIELD ROAD (Route 3), 56x34. No bypass: three walled zones walked as a serpentine, then the harvested field.
# E entry rows 15-16 -> zone 1 north (ledge wall, canal, cane) -> top bridge -> zone 2 south (loop, cane, choke)
# -> bottom bridge -> zone 3 north (cane, canal, choke) -> top gap -> field -> W exit rows 17-18 (Bigwater).
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map
W, H = 56, 34
m = Map(W, H); f = m.f; p = m.p
f(2, 2, W - 4, H - 4, '.')
# dividers
f(41, 2, 2, 30, '~'); f(41, 3, 2, 2, 'B')
f(27, 2, 2, 30, '~'); f(27, 28, 2, 2, 'B')
f(13, 2, 2, 30, 'T'); f(13, 3, 2, 2, ':')
# zone 1 (x43-53)
f(43, 5, 5, 1, 'T'); f(43, 6, 11, 4, ','); f(46, 6, 1, 2, 'T'); f(50, 8, 1, 2, 'T')
f(43, 10, 9, 2, '~'); f(44, 10, 2, 2, 'B'); f(49, 10, 2, 2, 'B'); f(52, 10, 2, 2, ',')
f(43, 13, 11, 1, 'T'); f(44, 13, 6, 1, 'L'); f(52, 13, 2, 1, ',')
f(46, 15, 10, 2, ':')
f(43, 17, 11, 2, 'T'); f(51, 17, 2, 2, '.')
f(43, 20, 11, 12, ','); f(46, 22, 8, 1, 'T'); f(43, 26, 7, 1, 'T'); f(48, 29, 6, 1, 'T'); f(43, 29, 3, 3, '.')
# zone 2 (x29-40)
f(32, 7, 6, 5, ','); f(33, 8, 4, 3, 'T'); f(29, 9, 1, 3, 'T'); f(30, 12, 2, 1, 'T'); f(38, 12, 3, 1, 'T')
f(29, 2, 6, 2, ','); f(29, 14, 12, 4, ','); f(34, 14, 1, 2, 'T'); f(31, 16, 1, 2, 'T'); f(37, 16, 1, 2, 'T')
f(31, 20, 8, 1, 'T')
f(29, 23, 2, 1, 'T'); f(36, 23, 5, 1, 'T')
f(29, 25, 8, 3, ','); f(37, 27, 4, 1, 'T'); f(37, 28, 1, 2, 'T')
# zone 3 (x15-26)
f(15, 27, 9, 1, 'T')
f(15, 21, 12, 5, ','); f(19, 23, 4, 1, 'T')
f(15, 16, 12, 2, '~'); f(16, 16, 2, 2, 'B'); f(23, 16, 2, 2, 'B')
f(19, 13, 4, 2, ','); f(20, 18, 1, 2, 'T')
f(15, 10, 2, 1, 'T'); f(22, 10, 5, 1, 'T')
f(18, 5, 6, 4, ','); f(20, 6, 2, 2, 'T'); f(24, 2, 3, 2, ',')
# zone 4: harvested field, pump house, ditch
f(2, 2, 11, 30, ';'); f(2, 2, 11, 1, 'T')
f(3, 12, 8, 2, '~'); f(6, 12, 2, 2, 'B')
f(8, 22, 1, 6, 'F'); f(2, 22, 4, 1, 'F'); f(2, 24, 6, 6, '.')
p([(10, 5), (11, 24), (3, 19), (9, 29), (10, 15)], 'R')
f(0, 17, 7, 2, ':'); f(6, 15, 2, 4, ':')
# denser cane: more hedge lines and stands, each with two ways round or a dead-end pocket
f(29, 5, 8, 1, 'T'); f(33, 2, 1, 2, 'T'); f(37, 6, 1, 5, 'T'); f(31, 7, 1, 5, 'T'); f(38, 9, 3, 2, ',')
f(34, 18, 1, 2, 'T'); f(33, 21, 2, 2, ','); f(37, 21, 4, 2, ','); f(33, 24, 1, 4, 'T'); f(29, 29, 6, 3, ','); f(31, 30, 4, 1, 'T')
f(15, 8, 8, 1, 'T'); f(19, 2, 1, 3, 'T'); f(24, 5, 1, 4, 'T'); f(15, 5, 3, 3, ','); f(22, 12, 1, 4, 'T'); f(15, 12, 4, 1, 'T')
f(23, 12, 4, 3, ','); f(18, 18, 9, 2, ','); f(17, 29, 7, 3, ','); f(19, 30, 7, 1, 'T')
f(30, 11, 1, 1, 'T')
rows = m.rows()
PUMP = dict(x=3, y=5, w=5, h=5, door=(5, 9))
# trainers (x, y, facing, sight); SIGNS / NPCs block their tile
TRAINERS = {'ozzie': (45, 2, 'down', 4), 'birdie': (31, 23, 'right', 4), 'clyde': (17, 10, 'right', 4), 'posy': (50, 24, 'left', 4)}
SIGNS = [(49, 14), (10, 9), (10, 19)]
NPCS = [(45, 14), (39, 6)]
ITEMS = {'herb_tonic': (30, 10), 'sprout_pod': (44, 30), 'skill_headlong': (39, 29), 'herb_elixir': (3, 28)}
ENTRY, EXIT = [(55, 15), (55, 16)], [(0, 17), (0, 18)]
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
if __name__ == '__main__':
    blocks = {(i, j) for i in range(PUMP['x'], PUMP['x'] + 5) for j in range(PUMP['y'], PUMP['y'] + 5) if (i, j) != PUMP['door']}
    blocks |= {(t[0], t[1]) for t in TRAINERS.values()} | set(SIGNS) | set(NPCS) | {ITEMS[k] for k in ITEMS if k != 'herb_elixir'}
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    m.check(ENTRY + EXIT, blocks)
    grass = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    sight = set()
    for x, y, d, n in TRAINERS.values():
        for k in range(1, n + 1):
            c = (x + D[d][0] * k, y + D[d][1] * k)
            if rows[c[1]][c[0]] in 'T~FRLS' or c in blocks: break
            sight.add(c)
    for name, cut in (('grass', grass), ('trainer sight', sight)):
        for a, b in ((ENTRY, EXIT), (EXIT, ENTRY)):
            print('can avoid', name, ':', bool(m.reach(a[0], blocks | cut) & set(b)))
