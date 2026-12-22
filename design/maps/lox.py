# CYPRESS RIVER (Route 4), 52x36. See design/specs/ROUTE-DESIGN.md.
# A cypress swamp river kept as a canoe run. Side creeks join it from the north and from the south, and nobody bridged
# them, so the park boardwalk hops the river instead: three crossings. E entry rows 12-13, W exit rows 20-21 (Bigwater).
# Z cypress standing in water, k cypress knees, ~ dark water, B boardwalk.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('Zk')
W, H = 52, 36
m = Map(W, H, 'Z'); f = m.f; p = m.p
# the river, winding east to west
TOP = [15]*6 + [14]*8 + [15]*7 + [14]*9 + [15]*5 + [14]*7 + [15]*5 + [14]*5
for x in range(W): f(x, TOP[x], 1, 5, '~')
def bank(x, y, w, h, c='.'):  # carve dry ground, never into the river
    for j in range(y, y + h):
        for i in range(x, x + w):
            if m.g[j][i] != '~': m.g[j][i] = c
# ---- section 1: old hammock (north-east) ----
bank(45, 9, 6, 6); bank(51, 12, 1, 2); bank(41, 10, 4, 4, ','); bank(41, 4, 4, 6); bank(35, 3, 8, 3); bank(38, 3, 3, 3, ',')
bank(34, 6, 4, 9); bank(35, 13, 4, 2)
f(39, 7, 2, 8, 'k')
bank(46, 3, 4, 4); bank(45, 4, 1, 1); p([(46, 6), (47, 6), (49, 3)], 'k')          # pocket behind the knees
# ---- section 2: swamp grass (south middle) ----
bank(22, 20, 6, 12, ','); bank(31, 20, 8, 12, ','); bank(28, 28, 3, 4, ',')
bank(35, 20, 4, 3); bank(22, 20, 4, 3)
f(28, 20, 3, 8, 'k')                                                                 # knee stand: go round the bottom
f(33, 23, 3, 2, 'k'); f(31, 27, 4, 1, 'k'); f(24, 25, 4, 1, 'k'); f(22, 29, 3, 1, 'k'); f(36, 29, 3, 1, 'k')
# otter slide (side loop, east): ledges drop onto a sandbar, the long mud track leads back
bank(39, 21, 11, 4); bank(42, 25, 6, 1, 'L'); bank(41, 25, 1, 1, 'k'); bank(48, 25, 2, 6, 'k')
f(40, 26, 8, 5, '~'); f(42, 26, 6, 3, ';'); f(39, 27, 3, 2, ';')
# ---- section 3: canoe landing and upper walk (north middle) ----
bank(21, 8, 8, 7); bank(21, 7, 6, 1, 'L'); bank(27, 7, 2, 1)                          # ledge: the quick way back down
bank(8, 3, 21, 4); bank(16, 3, 3, 4, ','); bank(8, 7, 4, 6); bank(8, 10, 4, 3, ','); bank(8, 13, 4, 2)
bank(15, 9, 4, 4); bank(17, 7, 1, 2); p([(16, 8), (18, 8)], 'k'); p([(15, 9)], 'k')   # hidden knee garden
f(20, 7, 1, 8, 'k')
# ---- section 4: Bigwater side (south-west) ----
bank(8, 20, 9, 4); bank(8, 24, 9, 4); bank(8, 28, 9, 4, ','); bank(2, 27, 6, 5, ','); bank(2, 20, 4, 7); bank(0, 20, 2, 2)
f(6, 20, 2, 7, 'k'); f(12, 24, 2, 4, 'k'); p([(3, 24), (4, 24)], ',')
# side creeks
f(30, 0, 3, 15, '~')
f(18, 19, 3, 17, '~')
# boardwalk: three crossings
for x, a, b in ((36, 14, 19), (23, 14, 19), (9, 14, 19)):
    for i in (x, x + 1):
        for y in range(a, b + 1):
            if m.g[y][i] == '~': m.g[y][i] = 'B'
for x in (9, 23, 36): bank(x, 19, 2, 1)
# knees along the water
for x, y in [(2,13),(3,14),(14,13),(15,14),(26,13),(27,14),(43,13),(44,14),(48,14),(5,19),(13,19),(27,19),(33,19),(44,19),(45,20),
             (17,22),(21,25),(21,30),(17,29),(30,9),(31,12),(19,33)]:
    m.g[y][x] = 'k'
TRAINERS = {'fern': (33, 11, 'right', 4), 'paddy': (29, 27, 'down', 4), 'huck': (13, 2, 'down', 4)}
SIGNS = [(47, 11), (26, 11), (5, 22)]
NPCS = [(22, 9), (25, 9)]
ITEMS = {'kelp_pod': (43, 27), 'herb_tonic': (16, 11), 'mend_berry': (15, 25), 'panacea_moss': (48, 4)}
ENTRY, EXIT = [(51, 12), (51, 13)], [(0, 20), (0, 21)]
p([v[:2] for v in TRAINERS.values()], '.')
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
BLOCKS = {v[:2] for v in TRAINERS.values()} | set(SIGNS) | set(NPCS) | {v for k, v in ITEMS.items() if k != 'panacea_moss'}
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if m.g[c[1]][c[0]] in SOLID or c in BLOCKS: break
        s.add(c)
    return s
# the one visible thread: a mud footpath from boardwalk to boardwalk, lost wherever the grass has grown over it
TRACK = [[(51, 12), (44, 12), (42, 8), (42, 4), (36, 4), (36, 13)],
         [(36, 19), (36, 21), (32, 21), (32, 29), (25, 29), (25, 22), (23, 21), (23, 19)],
         [(23, 13), (23, 11), (27, 11), (27, 5), (10, 5), (10, 13)],
         [(9, 19), (9, 22), (11, 22), (11, 29), (4, 29), (4, 21), (0, 20)]]
track = set()
for line in TRACK:
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        x, y = x0, y0
        while True:
            track.add((x, y))
            if (x, y) == (x1, y1): break
            if x != x1: x += 1 if x1 > x else -1
            else: y += 1 if y1 > y else -1
def walk(): return sum(c not in SOLID and c != 'L' for r in m.g for c in r)
def good():
    r = m.reach(ENTRY[0], BLOCKS)
    if not all(e in r for e in EXIT) or ENTRY[0] not in m.reach(EXIT[0], BLOCKS): return False
    lost = [(x, y) for y in range(H) for x in range(W) if m.g[y][x] not in SOLID and m.g[y][x] != 'L' and (x, y) not in r and (x, y) not in BLOCKS]
    return not lost
# swamp edges: cypress and knees crowd into every bank so nothing is a tidy rectangle
import random
rnd = random.Random(4)
keep = set(track) | set(ENTRY) | set(EXIT)
for c in list(BLOCKS) + list(ITEMS.values()) + [c for k in TRAINERS for c in sight(k)]:
    keep |= {(c[0] + a, c[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1)}
for pass_ in range(3):
    cells = [(x, y) for y in range(2, H - 2) for x in range(2, W - 2) if m.g[y][x] in '.,' and (x, y) not in keep]
    rnd.shuffle(cells)
    for x, y in cells:
        around = [m.g[y+b][x+a] for a, b in ((1,0),(-1,0),(0,1),(0,-1))]
        if 'L' in around or 'B' in around: continue
        solid = sum(c in SOLID for c in around)
        if solid == 0 or rnd.random() > (.5 if solid >= 2 else .28): continue
        old = m.g[y][x]; m.g[y][x] = 'k' if '~' in around or rnd.random() < .25 else 'Z'
        if not good(): m.g[y][x] = old
for x, y in track:
    if m.g[y][x] == '.': m.g[y][x] = ':'
# meander: knees and cypress push into the river from alternate banks (already water, so routes are unchanged)
import math
for x in range(W):
    if m.g[16][x] != '~' or 'B' in (m.g[16][x-1], m.g[16][(x+1) % W]): continue
    a = round(1.4 + 1.4 * math.sin(x / 3.2)); b = 2 - min(a, 2)
    for y in [14 + i for i in range(a)] + [18 - i for i in range(b)]:
        if m.g[y][x] == '~' and not (30 <= x <= 32 or 18 <= x <= 20): m.g[y][x] = 'k' if y in (14 + a - 1, 18 - b + 1) else 'Z'
for x, y in [(40,26),(41,26),(47,26),(48,27),(39,28),(47,28),(40,28),(38,28)]:   # ragged sandbar
    if m.g[y][x] in ';.,': m.g[y][x] = 'k'
# the sandbar must have a walk back into the swamp grass (hopping the mud slide is one-way)
for x in range(34, 40): m.g[27][x] = ',' if x < 39 else ';'
# natural water is never ruler-straight: the side creeks wander and change width. (row, west edge, width)
CREEKS = {
    (30, 3): [(0, 34, 3), (2, 29, 3), (4, 28, 3), (6, 31, 3), (8, 33, 3), (10, 34, 3), (11, 33, 3), (13, 29, 4), (14, 29, 4)],
    (18, 3): [(19, 18, 4), (21, 17, 3), (23, 20, 4), (25, 22, 3), (27, 19, 3), (29, 15, 4), (31, 14, 3), (33, 19, 4), (35, 22, 3)],
}
fixed = set(BLOCKS) | set(ITEMS.values()) | track | set(ENTRY) | set(EXIT) | {c for k in TRAINERS for c in sight(k)}
def crossable():  # the route checks that must survive a new shoreline
    r = m.reach(ENTRY[0], BLOCKS)
    if not good() or any(EXIT[0] not in m.reach(c, BLOCKS) for c in r): return False
    grass = {(x, y) for y in range(H) for x in range(W) if m.g[y][x] == ','}
    return EXIT[0] not in m.reach(ENTRY[0], BLOCKS | grass) and all(EXIT[0] not in m.reach(ENTRY[0], BLOCKS | sight(k)) for k in TRAINERS)
for (old_x, old_w), pts in CREEKS.items():
    wet = set()
    for (y0, a, v), (y1, b, w) in zip(pts, pts[1:]):
        for y in range(y0, y1 + 1):
            t = (y - y0) / (y1 - y0); left = round(a + (b - a) * t)
            wet |= {(x, y) for x in range(left, left + round(v + (w - v) * t))}
    for y in {c[1] for c in wet}:
        for x in range(old_x, old_x + old_w):
            if (x, y) not in wet and m.g[y][x] == '~': m.g[y][x] = 'Z' if (x + 2 * y) % 5 else 'k'
    for x, y in sorted(wet):
        c = m.g[y][x]
        if c in 'BL' or (x, y) in fixed: continue
        m.g[y][x] = '~'
        if c not in SOLID and not crossable(): m.g[y][x] = c
for x, y in [(41,30),(42,30),(45,30),(46,29),(47,29),(47,30),(44,29),(40,29)]:   # ragged pond under the sandbar
    if m.g[y][x] == '~': m.g[y][x] = 'k' if x % 2 else 'Z'
rows = m.rows()
if __name__ == '__main__':
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    m.check(ENTRY + EXIT, BLOCKS)
    stuck = [c for c in m.reach(ENTRY[0], BLOCKS) if EXIT[0] not in m.reach(c, BLOCKS)]
    print('soft-lock tiles', len(stuck))
    grass = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    print('avoid grass', bool(m.reach(ENTRY[0], BLOCKS | grass) & set(EXIT)), bool(m.reach(EXIT[0], BLOCKS | grass) & set(ENTRY)))
    for k in TRAINERS: print(k, 'mandatory', not (m.reach(ENTRY[0], BLOCKS | sight(k)) & set(EXIT)))
    for k, v in ITEMS.items(): print(k, any((v[0]+a, v[1]+b) in m.reach(ENTRY[0], BLOCKS) for a, b in D.values()) or v in m.reach(ENTRY[0], BLOCKS))
