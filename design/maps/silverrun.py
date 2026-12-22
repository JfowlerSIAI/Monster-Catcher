# SILVERRUN (spring town), 36x30. Land use: a town built around a first-magnitude spring that sells the view.
# The basin boils up in the east; its run wanders north beside the road. Oaks shade one street; horse pasture west.
# ~ clear spring water, ; white sand bank, B dock planks, h horse, F paddock fence, T oak/forest.
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('h;H'); SOLID.discard(';'); SOLID.discard('H')
W, H = 36, 30
m = Map(W, H, '.'); g = m.g
rnd = random.Random(106)
def fill(x, y, w, h, c): m.f(x, y, w, h, c)
# ragged forest rim
for x in range(W):
    for d in range(2 + (rnd.random() < .45)): g[d][x] = 'T'
    for d in range(2 + (rnd.random() < .45)): g[H - 1 - d][x] = 'T'
for y in range(H):
    for d in range(2 + (rnd.random() < .4)): g[y][d] = 'T'
    for d in range(2 + (rnd.random() < .4)): g[y][W - 1 - d] = 'T'
def blob(cx, cy, rx, ry, c, rag, only=None):
    for y in range(H):
        for x in range(W):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-rag, rag) and (only is None or g[y][x] in only): g[y][x] = c
# basin: white sand ring, then water
blob(27.5, 11.5, 7.4, 6.8, ';', .14)
blob(27.5, 11.5, 5.6, 5.2, '~', .14)
# the run: wanders north out of the basin's northwest, changing width
RUN = {0: (20, 2), 1: (20, 2), 2: (21, 2), 3: (21, 3), 4: (20, 2), 5: (19, 2), 6: (19, 3), 7: (20, 3), 8: (21, 3), 9: (22, 3), 10: (22, 3)}
for y, (x, w) in RUN.items():
    for i in range(x - 1, x + w + 1):
        if g[y][i] != '~': g[y][i] = ';'
for y, (x, w) in RUN.items():
    for i in range(x, x + w): g[y][i] = '~'
for i in (24, 25): g[9][i] = '~'; g[10][i] = '~'
# roads: in from Route 10 (x16-17), east-west shady street, out to Route 11 (x14-15)
fill(16, 19, 2, H - 19, ':')
fill(4, 18, 28, 2, ':')
fill(14, 0, 2, 19, ':')
# horse paddock, west
fill(3, 4, 9, 7, '.')
for x in range(3, 12): g[4][x] = g[10][x] = 'F'
for y in range(4, 11): g[y][3] = g[y][11] = 'F'
g[10][8] = '.'   # gate
for x, y in [(5, 5), (9, 6), (6, 8), (9, 9), (4, 7)]: g[y][x] = 'h'
for x, y in [(7, 6), (8, 8), (5, 9), (10, 5)]: g[y][x] = ','
# island + the two boardwalks: from the west bank to the island, then down to the south bank
fill(28, 9, 3, 3, '.')
g[9][30] = '*'
g[9][28] = '~'   # ragged island
for x in range(21, 28): g[11][x] = 'B'
# boat berth
for y in range(12, 14): g[y][24] = 'B'
# the street's oaks and flower beds
for x, y in [(12, 16), (13, 16), (12, 17), (13, 17), (19, 16), (20, 16), (19, 17), (20, 17), (7, 16), (8, 16), (7, 17), (8, 17), (14, 21), (14, 22), (19, 25), (20, 25), (19, 26), (20, 26), (30, 25), (31, 25), (30, 26), (31, 26)]: g[y][x] = 'T'
for x, y in [(19, 20), (20, 20), (13, 24), (27, 16), (2, 17), (21, 14), (18, 3), (18, 7)]:
    if g[y][x] == '.': g[y][x] = '*'
fill(3, 12, 6, 1, '*'); 
# south-east meadow behind the houses
for x, y in [(27, 22), (29, 20), (32, 21), (28, 26)]: g[y][x] = '*'
if __name__ == '__main__':
    bld = [(3, 13, 5, 5), (9, 12, 5, 6), (3, 21, 5, 5), (9, 21, 5, 5), (21, 21, 5, 5), (18, 12, 3, 3)]
    for x, y, w, h in bld:
        for j in range(y, y + h):
            for i in range(x, x + w):
                assert g[j][i] not in '~:F', (x, y, i, j, g[j][i]); g[j][i] = 'K'
    m.check([(16, 29), (14, 0), (29, 10), (23, 11), (7, 9), (5, 18), (11, 18), (5, 26), (11, 26), (23, 26), (19, 15)])
    print('\n'.join(m.rows()))
