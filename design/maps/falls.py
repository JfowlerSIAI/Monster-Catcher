# FALLING WATERS (dead end off Route 14), 36x30. Spec: design/specs/areas/10-falling-waters.md.
# Land: a creek drops off a limestone bluff into a round sink and vanishes. Rim loop up top, a cliff ring, a stair path
# round the water. Ledges '>' hop down on the west, stone stairs '=' climb on the east. 'w' runs behind the fall.
# x cliff, f falling water, R boulder, B log bridge, ~ water, , tall grass, : dirt trail
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('xfN')
W, H = 36, 30; CX, CY = 17.5, 15.0
m = Map(W, H, '.'); g = m.g
rnd = random.Random(1010)
def wig(v, a=1.0, f=.5, p=0): return int(round(a * math.sin(v * f + p) + .5 * a * math.sin(v * f * 2.3 + p * 2)))
def ell(x, y, rx, ry): # limestone edges wander
    t = math.atan2(y - CY, x - CX); return math.hypot((x - CX) / rx, (y - CY) / ry) * (1 + .06 * math.sin(3 * t + .7) + .04 * math.sin(7 * t + 2))
for y in range(H):
    for x in range(W):
        if x < 2 + wig(y, 1, .6, 1) or x > W - 3 - wig(y, 1, .45, 2) or y < 2 + wig(x, 1, .5) or y > H - 3 - wig(x, 1, .4, 3): g[y][x] = 'T'
        if ell(x, y, 11.6, 10.4) <= 1: g[y][x] = 'x'          # cliff ring
        if ell(x, y, 9.8, 8.8) <= 1: g[y][x] = '.'            # stair path
        if ell(x, y, 6.6, 5.4) <= 1: g[y][x] = '~'            # the sink
def rect(x0, y0, x1, y1, c, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only: g[y][x] = c
# the creek and the fall on the north wall: creek rows 0-3, fall 4x6 from row 4
for y in range(0, 4):
    s = wig(y, .8, 1.3); rect(16 + s, y, 19 + s, y, '~')
rect(16, 4, 19, 10, 'f')
# log bridge over the creek closes the rim loop
rect(14, 2, 22, 3, 'B')
for x in range(14, 23):
    for y in (2, 3):
        if x < 15 or x > 20: g[y][x] = '.'
# behind the fall: a wet shelf, reached only from the east; a dry niche at its far end
rect(14, 7, 15, 10, 'x'); rect(16, 8, 19, 8, 'w'); rect(20, 8, 21, 9, '.'); g[8][15] = '.'
# stairs up on the east side, ledges down on the west
for y in (13, 14):
    for x in range(24, 32):
        if g[y][x] == 'x': g[y][x] = '='
for y in (16, 17):
    xs = [x for x in range(3, 14) if g[y][x] == 'x']
    for x in xs: g[y][x] = '.'
    g[y][xs[-1]] = '>'
# entry
for y in range(26, H): rect(18, y, 19, y, ':')
def blob(cx, cy, rx, ry, c, only='.', rag=.3):
    for y in range(H):
        for x in range(W):
            if g[y][x] in only and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-rag, rag): g[y][x] = c
for p in [(7, 7, 3, 2.5), (29, 7, 2.5, 3), (5, 22, 2.5, 2.5), (30, 22, 3, 2.5), (11, 4, 3, 1.3), (25, 4, 3, 1.3), (4, 13, 1.5, 3), (31, 16, 1.5, 2.5)]: blob(*p, ',')
for p in [(9, 14, 2, 3.5), (12, 20, 2.5, 2), (24, 19, 2.5, 2.5), (24, 10, 2, 2.5), (11, 10, 2, 2)]: blob(*p, ',', '.', .2)
for x, y in [(5, 5), (6, 10), (4, 18), (9, 23), (10, 24), (26, 5), (31, 10), (32, 19), (27, 25), (13, 26), (24, 26), (8, 5), (28, 12)]:
    if g[y][x] in '.,': g[y][x] = 'R'
TRAINERS = {'dell': (27, 22, 'right', 4), 'nadia': (26, 11, 'left', 4)}
SIGNS = {'entry': (20, 27)}
NPCS = {'ranger': (16, 27)}
ITEMS = {'grand_remedy': (4, 9), 'crystal_pod': (13, 21)}
HIDDEN = {'sparring_tape': (15, 8)}
ENTRY = [(18, 29), (19, 29)]
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
for x, y, d, n in TRAINERS.values():
    g[y][x] = '.'
    for i in range(1, n + 1):
        cx, cy = x + D[d][0] * i, y + D[d][1] * i
        if g[cy][cx] in 'R': g[cy][cx] = '.'
for x, y in list(SIGNS.values()) + list(NPCS.values()) + list(ITEMS.values()) + list(HIDDEN.values()):
    if g[y][x] in SOLID or g[y][x] == ',': g[y][x] = '.'
BLOCKS = set(SIGNS.values()) | set(NPCS.values()) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
_r = m.reach(ENTRY[0], BLOCKS)
for y in range(H):
    for x in range(W):
        if g[y][x] in '.,:' and (x, y) not in _r and (x, y) not in BLOCKS: g[y][x] = 'x' if ell(x, y, 11.6, 10.4) <= 1.15 else 'T'
rows = m.rows()
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if rows[c[1]][c[0]] in SOLID or rows[c[1]][c[0]] in 'L<>' or c in BLOCKS: break
        s.add(c)
    return s
if __name__ == '__main__':
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    r = m.reach(ENTRY[0], BLOCKS); P = HIDDEN['sparring_tape']
    print('pocket', P in r, 'softlock', len([c for c in r if ENTRY[0] not in m.reach(c, BLOCKS)]))
    grs = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    anys = set().union(*[sight(k) for k in TRAINERS])
    print('avoid grass', P in m.reach(ENTRY[0], BLOCKS | grs), 'avoid trainers', P in m.reach(ENTRY[0], BLOCKS | anys), 'back', ENTRY[0] in m.reach(P, BLOCKS | anys))
    for k in TRAINERS: print(k, sorted(sight(k)))
    for k, v in list(ITEMS.items()) + list(SIGNS.items()) + list(NPCS.items()): print(k, v, any((v[0]+a, v[1]+c) in r for a, c in D.values()))
