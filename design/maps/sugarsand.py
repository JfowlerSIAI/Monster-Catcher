# SUGARSAND (white-quartz beach town), 34x26. Cottages and shops behind the dunes, one street to the east road,
# sea oats on the dunes, a boardwalk along the shore, a pier. , sea oats, B boards, ~ green water, I sandcastle.
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.add('I')
W, H = 34, 26
m = Map(W, H, '.'); g = m.g; rnd = random.Random(1111)
def rect(x0, y0, x1, y1, c, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only: g[y][x] = c
for x in range(W):
    for y in range(2 + (rnd.random() < .35)): g[y][x] = 'T'
for y in range(H):
    for x in range(1 + (rnd.random() < .4)): g[y][x] = 'T'
    if y < 19:
        for x in range(1 + (rnd.random() < .5)): g[y][W - 1 - x] = 'T'
# main street to the east road, and lanes past the doors
rect(3, 14, 33, 15, ':')
rect(3, 8, 31, 8, ':')
for x in (7, 15, 22, 29): rect(x, 8, x, 13, ':')
rect(2, 9, 2, 13, '*', '.'); rect(9, 9, 13, 9, '*', '.')
# dunes: irregular patches of sea oats between the street and the boardwalk, gaps to walk through
for cx, cy, rx, ry in ((6, 17, 4, 1.4), (13, 16.6, 2, 1), (22, 17.2, 4, 1.3), (29, 16.6, 2.5, 1.2), (31, 12, 1.5, 2)):
    for y in range(H):
        for x in range(W):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-.3, .3) and g[y][x] == '.': g[y][x] = ','
# boardwalk along the shore (wanders a little), walkways down to it
def shore(x): return 19 if x < 9 or x > 26 else 20 if x < 14 or x > 22 else 19
for x in range(2, 32):
    g[shore(x)][x] = 'B'
    if x and shore(x) != shore(x - 1): g[shore(x - 1)][x] = 'B'
for x in (10, 18, 25): rect(x, 16, x + 1, shore(x) - 1, ':')
# the sea
for x in range(W):
    top = 23 + (1 if 3 < x % 11 < 8 else 0) - (1 if x in (1, 2, 30, 31, 32, 33) else 0)
    rect(x, top, x, H - 1, '~')
rect(16, shore(16), 17, 25, 'B'); rect(15, 25, 18, 25, 'B')   # pier
g[22][8] = 'I'; g[22][9] = 'I'                                # the kid's castle
BUILD = [  # art, x, y, w, h
    ('cotPink', 3, 3, 5, 5), ('cotBlue', 9, 3, 5, 5), ('healHall', 17, 3, 5, 5), ('stall', 24, 2, 5, 6),
    ('cotMint', 9, 10 - 0, 5, 4), ('cotLemon', 17, 9, 5, 5), ('stallPink', 24, 9, 5, 6)]
BUILD[4] = ('cotMint', 9, 9, 5, 5)
rows = m.rows()
if __name__ == '__main__':
    blocks = {(x, y) for _, bx, by, w, h in BUILD for x in range(bx, bx + w) for y in range(by, by + h)}
    m.check([(33, 14), (16, 25), (3, 8)], blocks)
    for a, x, y, w, h in BUILD:
        dx, dy = x + w // 2, y + h
        print(a, 'front', (dx, dy), g[dy][dx])
    for r in rows: print("    '" + r + "',")
