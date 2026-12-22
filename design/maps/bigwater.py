# BIGWATER (lake town behind a dike), 44x38. See design/specs/areas/03-bigwater.md and ROUTE-DESIGN.md.
# Lake fills the west third (natural, ragged shore); the dike is man-made, so it runs in straight reaches with
# a few angled joints. D dike slope (solid), c sugar cane (solid), ':' crest walk and streets, B pier.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('Dcj')
W, H = 44, 38
m = Map(W, H, '.'); f = m.f; p = m.p; rnd = random.Random(7)
def dike(y): return 12 if y < 12 else 11 if y < 25 else 12   # west face column
# lake, with a wandering shore: reeds and riprap, never a ruler line
for y in range(H):
    edge = dike(y) - 2 - int(round(1.3 + 1.1 * math.sin(y / 2.3) + .8 * math.sin(y * 1.7)))
    edge = max(4, min(dike(y) - 1, edge))
    f(0, y, edge, 1, '~')
    for x in range(edge, dike(y)): m.g[y][x] = 'j' if rnd.random() < .72 else 'R'
# the dike: slope, crest walk, slope. Joints overlap so the crest stays one path.
for y in range(H):
    x = dike(y); nxt = [dike(j) for j in (y - 1, y, y + 1) if 0 <= j < H]
    for c in range(min(nxt), max(nxt) + 4): 
        if c in range(x, x + 4): m.g[y][c] = 'D'
    m.g[y][x + 1] = ':'; m.g[y][x + 2] = ':'
    for n in nxt:
        if n != x:
            for c in range(min(x, n) + 1, max(x, n) + 3): m.g[y][c] = ':'
for y in range(H):   # seal the faces beside each joint
    for x in range(1, 20):
        if m.g[y][x] != ':' and x >= dike(y) and x <= dike(y) + 3: m.g[y][x] = 'D'
CREST = [(x, y) for y in range(H) for x in range(dike(y) - 1, dike(y) + 5) if m.g[y][x] == ':']
for x, y in CREST: m.g[y][x] = ';'
f(13, 0, 2, 2, 'T'); f(14, 36, 2, 2, 'T')          # hedge the ends of the crest
# gauge station bulge on the north reach
f(15, 3, 3, 6, '.'); f(18, 3, 1, 6, 'D'); f(15, 3, 3, 1, 'D'); f(15, 9, 3, 1, 'D')
# stairs: gaps in the town-side face
for y in (8, 17, 27): 
    x = dike(y) + 3
    while m.g[y][x] == 'D': m.g[y][x] = ';'; x += 1
# pier: through the lake-side face at row 17, out over the water, with a T-shaped end
for x in range(8, dike(17) + 1): m.g[17][x] = ';'
for x in range(2, 11): m.g[17][x] = 'B'
f(2, 15, 2, 6, 'B')
# a fishing landing through the lake face in the south (hidden pocket)
for x in range(9, 15): m.g[33][x] = ';'
f(9, 32, 3, 1, ';'); f(9, 34, 4, 1, ';')
# streets
f(22, 0, 2, 34, ':'); f(20, 32, 4, 2, ':'); f(20, 34, 2, 4, ':')                    # Main St, jogging to the south road
for y in (8, 20, 30): f(24, y, 20, 2, ':')                                           # the three east roads
f(dike(8) + 3, 8, 22 - dike(8) - 3, 1, ':'); f(dike(17) + 3, 17, 22 - dike(17) - 3, 1, ':'); f(dike(27) + 3, 27, 22 - dike(27) - 3, 1, ':')
def tree(cells):
    for x, y in cells:
        if m.g[y][x] == '.': m.g[y][x] = 'T'
# borders: clumped woods, ragged on the inside
for y in range(H):
    for x in range(15, W):
        d = min(y, H - 1 - y, W - 1 - x)
        if d < 2 or (d == 2 and math.sin(x * .9 + y * 1.3) > .35): tree([(x, y)])
# sugar cane blocks east of town (planted, so straight rows) with a haul lane between
for x, y, w, h in ((33, 11, 8, 8), (33, 23, 8, 6), (25, 33, 16, 3), (32, 3, 9, 4)):
    f(x, y, w, h, 'c')
f(36, 11, 2, 8, ';'); f(36, 19, 2, 1, ';'); f(33, 25, 8, 1, ';'); f(32, 23, 1, 7, ';'); f(32, 33, 2, 3, ';')
f(31, 3, 1, 4, 'F'); f(32, 7, 9, 1, 'F'); f(36, 7, 2, 1, '.')
# buildings stand on these (walls)
BUILD = [('gauge', 15, 4, 3, 3), ('gymBarn', 16, 11, 5, 5), ('healHall', 25, 13, 5, 5), ('stall', 25, 23, 5, 6),
         ('houseRed', 25, 2, 5, 5), ('houseGreen', 15, 21, 5, 5), ('houseRed', 15, 29, 5, 5)]
for art, x, y, w, h in BUILD:
    f(x, y, w, h, '.')
paths = [((18, 16), (18, 17)), ((27, 18), (27, 19)), ((27, 29), (27, 29)), ((27, 7), (27, 7)), ((17, 26), (21, 26)), ((17, 34), (19, 34)), ((16, 7), (16, 8))]
for (x0, y0), (x1, y1) in paths:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): m.g[y][x] = ':'
for x, y in [(25,10),(30,10),(31,16),(20,24),(31,26),(41,17),(20,6),(17,23),(40,27),(24,3),(30,3),(19,19)]:
    if m.g[y][x] == '.': m.g[y][x] = 'Y'
for x, y in [(26,19),(29,19),(24,29),(30,29),(20,16),(21,16),(19,7),(20,28),(31,18),(31,22),(40,10),(34,29),(24,11),(21,10),(25,11),(41,33),(21,29)]:
    if m.g[y][x] == '.': m.g[y][x] = '*'
tree([(30,2),(30,3),(20,2),(21,2),(21,3),(30,12),(31,12),(31,13),(20,36),(19,35),(40,22),(41,22),(20,19),(20,20)])
def building_tiles(): return {(x + i, y + j) for _, x, y, w, h in BUILD for i in range(w) for j in range(h)}
rows = m.rows()
EXITS = [(43, 8), (43, 20), (43, 30), (22, 0), (20, 37)]
if __name__ == '__main__':
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    m.check(EXITS, building_tiles())
