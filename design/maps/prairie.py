# COWPEN PRAIRIE (Route 9), 40x56. See design/specs/ROUTE-DESIGN.md.
# Land use: a working cattle range. The drive road ran straight north, but the herd now stands penned across it,
# so you go round: west over ground the burn crew just burned, or east past the wet meadow and crane pond.
# Both rejoin at the cracker homestead; the old pine stands on a mound north of the last pasture fence.
# a saw palmetto, T oak hammock, H cattle, F fence, L ledge, j reeds, ~ water. Fences straight, nature ragged.
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('aHj')
W, H = 40, 56
m = Map(W, H, 'a'); g = m.g
def span(y0, rows, c='.'):
    for i, (a, b) in enumerate(rows):
        for x in range(a, b + 1): g[y0 + i][x] = c
def put(x, y, w, h, c): m.f(x, y, w, h, c)
# south drive (rows 42-55): the road in from Bigwater
span(42, [(5,35),(4,36),(5,36),(9,31),(12,28),(13,23),(14,20),(15,18),(15,18),(15,18),(14,19),(15,19),(15,18),(15,18)])
# west branch: burned ground (rows 18-42)
span(18, [(6,13),(4,13),(3,12),(3,11),(2,11),(2,12),(3,12),(3,11),(2,11),(2,11),(3,12),(4,12),(3,11),(3,10),(2,10),(3,6),(3,6),(3,8),(2,10),(2,11),(3,11),(4,12),(4,11),(5,12),(5,11)])
# east branch: wet meadow (rows 18-42)
span(18, [(27,33),(26,35),(27,36),(28,37),(28,37),(29,38),(28,37),(27,36),(27,37),(28,37),(29,37),(28,36),(27,35),(27,36),(28,36),(33,35),(33,35),(30,36),(29,37),(28,37),(28,36),(29,35),(28,36),(27,35),(28,34)])
# homestead yard (rows 13-24)
span(13, [(14,30),(11,31),(10,32),(9,32),(10,31),(8,31),(9,32),(11,31),(12,29),(14,27),(15,26)])
# north: last pasture and the pine mound (rows 0-9), gate through the fence at rows 10-12
span(0, [(14,15),(14,15),(12,19),(11,26),(9,29),(8,30),(9,31),(8,30),(10,28),(11,24)])
span(10, [(13,16),(13,16),(13,16)])
put(14, 0, 2, 4, ':')
# the pen in the middle: straight fences, the herd standing on the road
put(14, 26, 12, 15, '.')
put(13, 25, 14, 1, 'F'); put(13, 41, 14, 1, 'F'); put(13, 26, 1, 15, 'F'); put(26, 26, 1, 15, 'F')
rnd = random.Random(9)
for y in range(26, 41):
    for x in range(14, 26):
        g[y][x] = 'H' if rnd.random() < (.75 if x in (15,16,17,18) else .34) else ('*' if rnd.random() < .05 else '.')
for x in range(14, 20): g[40][x] = 'H'
for y in range(42, 56):   # the drive road
    for x in (16, 17):
        if g[y][x] == '.': g[y][x] = ':'
# pasture fences with gates (man-made, straight)
put(2, 10, 11, 1, 'F'); put(17, 10, 16, 1, 'F')
# a cross fence shuts the straight way out: the road doglegs east, round the old pine
# the old drive road: in from Bigwater, straight into the pen, out past the homestead and north
for x, y0, y1 in ((14,8,15),(15,8,17),(16,16,24),(17,16,24),(14,15,15),(14,0,4),(15,0,4)):
    for y in range(y0, y1 + 1):
        if g[y][x] in '.a': g[y][x] = ':'
# one-way ledges: the quick way back south
for x in range(7, 11): g[31][x] = 'L'
for x in range(7, 11): g[37][x] = 'L'
g[31][11] = 'a'; g[31][12] = 'a'; g[37][11] = 'a'; g[37][12] = 'a'
# crane pond: ragged, reeds round the edge
POND = [(31,32),(30,33),(29,33),(28,32),(28,32),(29,32),(30,32),(31,31)]
for i, (a, b) in enumerate(POND):
    y = 28 + i
    for x in range(a, b + 1): g[y][x] = '~'
for x, y in [(30,28),(33,29),(28,31),(33,30),(29,33),(32,34),(30,35),(29,29)]:
    if g[y][x] in '.~': g[y][x] = 'j'
for x in range(16, 26): g[9][x] = ':' if x < 26 and g[9][x] in '.a:' else g[9][x]
for x in (24, 25):
    for y in range(4, 10): g[y][x] = ':'
for x in range(14, 26): g[3][x] = ':'
for x in range(W):
    if x <= 22 and g[7][x] in '.,:': g[7][x] = 'F'
# tall grass: every way north wades through it
def grass(x0, y0, x1, y1, keep=.0):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == '.' and rnd.random() >= keep: g[y][x] = ','
            if g[y][x] == ':' and y in (50, 51): g[y][x] = ','
grass(12, 50, 21, 51)                     # drive road, grown over
grass(2, 38, 12, 40, .1); grass(2, 32, 9, 36, .15); grass(2, 22, 11, 27, .25)     # burn: black stubble
grass(28, 37, 37, 40, .15); grass(33, 33, 35, 34); grass(27, 22, 38, 26, .2)      # meadow
grass(9, 5, 17, 7, .15); grass(22, 4, 29, 6, .45); grass(19, 8, 24, 8, .3); grass(13, 8, 18, 8); grass(10, 17, 13, 20, .4)
# oak hammocks breaking up the palmetto (ragged clumps, never lines)
for cx, cy, r in [(2,3,4),(36,5,4),(5,15,4),(37,15,4),(21,32,0),(1,50,5),(8,54,4),(29,53,5),(37,47,3),(25,47,2),(34,1,3),(20,0,2),(39,30,2),(0,28,2)]:
    for y in range(max(0, cy - r), min(H, cy + r + 1)):
        for x in range(max(0, cx - r), min(W, cx + r + 1)):
            if g[y][x] == 'a' and (x - cx) ** 2 + (y - cy) ** 2 <= r * r + rnd.randint(-2, 1): g[y][x] = 'T'
# clumps inside the open ground so nothing reads as a box
for x, y in [(6,20),(7,20),(12,19),(9,24),(10,24),(4,27),(8,23),(5,39),(6,39),(10,41),(35,21),(30,24),(31,24),(35,27),(34,38),(31,40),(32,40),
             (10,15),(31,16),(12,43),(13,43),(30,43),(31,43),(22,44),(24,6),(25,6),(27,5),(11,7),(23,8),(8,43),(34,43),(19,15),(18,20),(29,19)]:
    if g[y][x] in '.,': g[y][x] = 'a'
g[13][17] = '.'
HOUSE = dict(x=21, y=13, w=5, h=5, door=(23, 17))
PINE = dict(x=19, y=3, w=2, h=3, door=(19, 5))
TRAINERS = {'buck': (14, 48, 'right', 4), 'wiley': (2, 34, 'right', 4), 'loretta': (36, 33, 'left', 3), 'sky': (12, 11, 'right', 4)}
SIGNS = [(19, 53), (13, 2), (19, 42), (12, 42)]
NPCS = [(27, 16), (13, 23)]
ITEMS = {'herb_elixir': (34, 29), 'muck_pod': (3, 25), 'spark_bloom': (22, 37), 'skill_tangle_root': (30, 14)}
HIDDEN = {'static_coil': (21, 3)}
ENTRY, EXIT = [(16, 55), (17, 55)], [(14, 0), (15, 0)]
for v in TRAINERS.values(): g[v[1]][v[0]] = '.'
for x, y in SIGNS + NPCS: g[y][x] = '.'
for x, y in ITEMS.values(): g[y][x] = '.'
# spark bloom sits inside the pen, seen from the west, reached by a gap in the fence
for x in (11, 12, 13): g[37][x] = '.'
g[36][11] = '.'; g[36][12] = '.'
for x in range(14, 23): g[37][x] = '.'
g[36][14] = 'H'; g[38][14] = 'H'
for x, y in [(28,29),(27,30),(28,30),(27,31)]: g[y][x] = 'j'
rows = m.rows()
D = dict(up=(0,-1), down=(0,1), left=(-1,0), right=(1,0))
BLOCKS = set(SIGNS) | set(NPCS) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
for b in (HOUSE, PINE):
    BLOCKS |= {(i, j) for i in range(b['x'], b['x'] + b['w']) for j in range(b['y'], b['y'] + b['h'])}
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if rows[c[1]][c[0]] in SOLID or rows[c[1]][c[0]] == 'L' or c in BLOCKS: break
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
