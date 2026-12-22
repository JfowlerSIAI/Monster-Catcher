# SANDPINE SCRUB (Route 10), 40x56. See design/specs/ROUTE-DESIGN.md.
# Land use: a protected forest on old beach dunes, watched from a fire tower. The dunes run north-south, so the
# way north means working across them: up one trough, through a gap, down the next. A blown-out drift buries the
# old firebreak road, and wind-thrown pines close the middle trough. Nature ragged; only the road is straight.
# q sand pine, a scrub bush, n ant-lion pit, R pit-rim rock, < > one-way side ledges, , wiregrass.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('aqnjHU')
W, H = 40, 56
m = Map(W, H, 'q'); g = m.g
rnd = random.Random(105)
for y in range(H):
    for x in range(W):
        if rnd.random() < .34: g[y][x] = 'a'
def wander(y0, y1, lo, hi):
    out, v = {}, 0
    for y in range(y0, y1 + 1):
        v = max(lo, min(hi, v + rnd.choice((-1, 0, 0, 1)))); out[y] = v
    return out
def trough(a, b, y0, y1, sand='.'):   # open ground between two ridges, both edges ragged
    l, r = wander(y0, y1, -1, 1), wander(y0, y1, -1, 1)
    for y in range(y0, y1 + 1):
        for x in range(a + l[y], b + r[y] + 1): g[y][x] = sand
def blob(cx, cy, rx, ry, c, only=None, rag=.25):
    for y in range(max(0, int(cy - ry) - 1), min(H, int(cy + ry) + 2)):
        for x in range(max(0, int(cx - rx) - 1), min(W, int(cx + rx) + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-rag, rag) and (only is None or g[y][x] in only): g[y][x] = c
# four troughs, west to east
trough(3, 8, 22, 47)     # A
trough(13, 19, 17, 43)   # B (the tower trough)
trough(24, 29, 9, 45)    # C
trough(33, 37, 12, 36)   # D, side pocket
# south: the road in from Starlight, buried by a drift, so you bear west
trough(5, 14, 48, 52)
for y in range(52, 56): g[y][10] = g[y][11] = '.'
# north: oak hammock and the first little spring
blob(24, 7, 9, 4, '.', rag=.2)
for y in range(0, 6):
    g[y][24] = g[y][25] = '.'
for x, y, r in [(16, 3, 3.5), (33, 3, 3.5), (15, 9, 2.5), (33, 10, 2.5), (20, 2, 2.5), (29, 2, 2)]:
    blob(x, y, r, r * .8, 'T', only='qa')
for y, a, b in ((6, 18, 19), (7, 17, 21), (8, 16, 20), (9, 18, 21), (10, 19, 19)):
    for x in range(a, b + 1): g[y][x] = '~'
# gaps through the dunes (ragged, two tiles)
for x in range(8, 15): g[25][x] = g[26][x] = '.'          # A -> B, high up
g[24][10] = g[24][11] = '.'; g[27][12] = '.'
for x in range(18, 26): g[39][x] = g[40][x] = '.'          # B -> C, low down
g[41][21] = g[41][22] = '.'; g[38][20] = '.'
# wind-thrown pines close the top of trough B; a pocket behind them
blob(16.5, 20, 4, 1.3, 'a', only='.', rag=.1)
# side pocket D: in from the north end of C
for x in range(28, 36): g[13][x] = g[14][x] = '.'
# one-way ledges: westward hops are the quick way home
def ledge(y, x0, x1, t='<'):
    xs = [x for x in range(x0, x1 + 1)]
    mid = xs[len(xs) // 2]
    for x in xs:
        g[y][x] = t if x == mid else ('.' if g[y][x] not in '.,' else g[y][x])
def side_ledge(y, x, t='<'):   # a one-tile crest with sand either side
    g[y][x] = t
    for d in (-1, 1):
        for k in range(1, 6):
            if g[y][x + d * k] in '.,': break
            g[y][x + d * k] = '.'
    for yy in (y - 1, y + 1):
        if g[yy][x] in '.,': g[yy][x] = 'q'
for y in range(31, 36): side_ledge(y, 11)  # B -> A
for y in range(26, 31): side_ledge(y, 22)  # C -> B
for y in range(29, 34): side_ledge(y, 31)  # D -> C
for x, a, b in ((11, 31, 35), (22, 26, 30), (31, 29, 33)):   # the crest ends in pines
    for y in (a - 1, b + 1): g[y][x] = 'q'
side_ledge(45, 9, '<') if False else None
# spider hollow: a dead-end grass pocket in the southwest
blob(3, 51.5, 2.4, 2.8, ',', only='.qaq')
g[51][5] = g[51][6] = ','
# the drift's neck: everyone coming or going squeezes past here
for x in range(1, 13):
    for y in (45, 46):
        g[y][x] = '.' if 5 <= x <= 7 else ('a' if (x + y) % 3 else 'q')
# fire tower, mid-map, at the east side of trough B
TOWER = dict(x=17, y=28, w=3, h=5, door=(18, 32))
for y in range(28, 34):
    for x in range(14, 17): g[y][x] = '.'
# ant-lion pits: sand funnels with a rock rim
PITS = [(27, 33), (26, 22), (15, 37), (6, 34)]
for cx, cy in PITS:
    for y in range(cy - 1, cy + 2):
        for x in range(cx - 1, cx + 2):
            if (x, y) == (cx, cy) or (x == cx or y == cy): g[y][x] = 'n'
            elif rnd.random() < .7: g[y][x] = 'R'
# scattered clumps so no trough reads as a hallway
for x, y in [(6,29),(7,29),(4,39),(5,39),(7,23),(14,23),(15,23),(19,35),(14,41),(25,38),(26,38),(28,28),(29,28),(24,18),(25,18),(28,42),(24,31),
             (21,8),(29,9),(27,5),(13,29),(3,31),(34,27),(8,50),(13,49)]:
    if g[y][x] in '.,': g[y][x] = 'a'
# wiregrass bands: every way north wades through them
def grass(x0, y0, x1, y1, keep=.08):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == '.' and rnd.random() >= keep: g[y][x] = ','
grass(2, 36, 9, 38, 0); grass(2, 29, 9, 31, .3)      # A
grass(12, 34, 20, 36, 0); grass(12, 22, 20, 24, .3)  # B
grass(23, 34, 30, 36, 0); grass(23, 19, 30, 21, .1); grass(23, 11, 30, 12, .3)  # C
grass(33, 24, 37, 29, .2); grass(26, 5, 32, 8, .4); grass(5, 48, 9, 50, .35)
# the old firebreak road: straight, buried halfway by the drift, seen again in the north
for y in range(50, 56):
    for x in (10, 11):
        if g[y][x] == '.': g[y][x] = ':'
for y in range(0, 9):
    for x in (24, 25):
        if g[y][x] == '.': g[y][x] = ':'
TRAINERS = {'dunn': (8, 46, 'left', 3), 'burt': (14, 30, 'right', 3), 'moss': (21, 38, 'down', 4), 'ivy': (25, 17, 'right', 4)}
SIGNS = [(12, 51), (23, 3), (16, 33), (6, 24)]
NPCS = [(9, 51), (22, 7)]
ITEMS = {'herb_elixir': (16, 18), 'full_bloom': (35, 33), 'skill_burrow_strike': (2, 52)}
HIDDEN = {'last_leaf': (36, 13), 'orbit_pod': (4, 23)}
ENTRY, EXIT = [(10, 55), (11, 55)], [(24, 0), (25, 0)]
g[31][23] = 'a'
for v in TRAINERS.values(): g[v[1]][v[0]] = '.'
for x, y in SIGNS + NPCS: g[y][x] = '.'
for x, y in list(ITEMS.values()) + list(HIDDEN.values()): g[y][x] = '.'
def clumps():
    r2 = random.Random(7)
    keep = BLOCKS_PRE = set(SIGNS) | set(NPCS) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values()) | set(HIDDEN.values()) | {(i, j) for i in range(17, 20) for j in range(28, 33)}
    watched = {(x + a * i, y + b * i) for x, y, d, n in TRAINERS.values() for a, b in [dict(up=(0,-1), down=(0,1), left=(-1,0), right=(1,0))[d]] for i in range(1, n + 1)}
    near = {(x + a, y + b) for x, y in keep for a in (-1, 0, 1) for b in (-1, 0, 1)} | watched
    placed = 0
    for _ in range(2500):
        x, y = r2.randrange(2, W - 2), r2.randrange(10, 46)
        cells = [(x, y), (x + 1, y), (x, y + 1)][:r2.choice((2, 2, 3))]
        if any(g[j][i] not in '.,' or (i, j) in near for i, j in cells): continue
        # only in open ground (all neighbours open), so no lane gets pinched
        if any(g[j + b][i + a] not in '.,' for i, j in cells for a in (-1, 0, 1) for b in (-1, 0, 1)): continue
        c = r2.choice('qqa')
        for i, j in cells: g[j][i] = c
        placed += 1
        if placed >= 22: break
    print('clumps', placed)
clumps()
D = dict(up=(0,-1), down=(0,1), left=(-1,0), right=(1,0))
BLOCKS = set(SIGNS) | set(NPCS) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
BLOCKS |= {(i, j) for i in range(TOWER['x'], TOWER['x'] + TOWER['w']) for j in range(TOWER['y'], TOWER['y'] + TOWER['h'])}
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
    m.check(ENTRY + EXIT, BLOCKS)
    r = m.reach(ENTRY[0], BLOCKS)
    print('soft-lock', len([c for c in r if EXIT[0] not in m.reach(c, BLOCKS)]))
    grs = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    anys = set().union(*[sight(k) for k in TRAINERS])
    for name, a, b in (('north', ENTRY, EXIT), ('south', EXIT, ENTRY)):
        print(name, 'avoid grass', bool(m.reach(a[0], BLOCKS | grs) & set(b)), 'avoid trainers', bool(m.reach(a[0], BLOCKS | anys) & set(b)))
    for k in TRAINERS: print(k, sorted(sight(k)))
    for k, v in ITEMS.items(): print(k, any((v[0]+a, v[1]+c) in r for a, c in D.values()))
    for p in SIGNS + NPCS: print('face', p, any((p[0]+a, p[1]+c) in r for a, c in D.values()))
    for p in HIDDEN.values(): print('hidden', p, p in r)
