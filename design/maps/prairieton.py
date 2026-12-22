# PRAIRIETON (college town at the prairie's edge), 48x40. Campus north, main street, side street, open prairie south.
# The gym is a round barn sunk in a sinkhole (hop in over the rim, walk out by the dirt ramp). d bison, F fence, L ledge.
import sys, os, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.add('d') if hasattr(SOLID, 'add') else SOLID.update('d')
W, H = 48, 40
m = Map(W, H, '.'); g = m.g; rnd = random.Random(808)
def rect(x0, y0, x1, y1, c, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only: g[y][x] = c
# ragged tree border
for x in range(W):
    for y in range(2 + (rnd.random() < .3)): g[y][x] = 'T'
for y in range(H):
    for x in range(2): g[y][x] = 'T'; g[y][W - 1 - x] = 'T'
    if y < 30 and rnd.random() < .35: g[y][W - 3] = 'T'
    if y < 15 and rnd.random() < .35: g[y][2] = 'T'
def blob(cx, cy, rx, ry, c, only='.'):
    for y in range(H):
        for x in range(W):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-.25, .25) and g[y][x] in only: g[y][x] = c
# campus: oak groves, walks, the green
for c in ((5, 13, 2.5, 2), (42, 13, 3, 2.5), (16, 3, 2.5, 1.5), (31, 3, 2.5, 1.5)): blob(*c, 'T')
rect(9, 10, 40, 11, ':')                       # campus walk under library and hall
rect(22, 7, 23, 9, ':')                        # lab steps
rect(19, 14, 29, 15, ':'); rect(19, 11, 20, 15, ':'); rect(28, 11, 29, 15, ':')  # loop around the green
rect(23, 14, 24, 17, ':')                      # bat tower to main street
rect(10, 12, 11, 17, ':'); rect(38, 9, 39, 17, ':')
rect(21, 12, 27, 13, '*', '.'); rect(14, 13, 16, 14, '*', '.'); rect(32, 13, 35, 14, '*', '.')
# main street (west road) and side street
rect(0, 18, 44, 19, ':')
rect(2, 27, 44, 28, ':', '.*')
for x in (14, 29, 44): rect(x, 20, x + 1, 26, ':')
# prairie south
for c in ((19, 33, 5.5, 3), (30, 33, 4.5, 2.5), (43, 32, 3, 3.5), (5, 24, 2.5, 1.5), (25, 36, 6, 1.6), (33, 37, 3, 1.5)): blob(*c, ',')
rect(12, 29, 13, 39, ':'); rect(38, 29, 39, 39, ':')   # south roads: Spring Run, River Road
rect(12, 27, 13, 28, ':')
# sinkhole bowl with the round barn gym (rim: trees east/west, ledge on the north you hop down, ramp out east)
rect(3, 29, 11, 36, '.')
rect(2, 29, 2, 33, 'T'); rect(3, 29, 10, 29, 'L'); rect(11, 29, 11, 33, 'R')
rect(11, 32, 11, 32, '.')                      # ramp out to the Spring Run road
rect(9, 33, 11, 33, '.')
# Great Sink road (west, lower): closed
rect(0, 34, 11, 35, ':')
rect(2, 36, 10, 36, '.')
# south fence line, bison beyond
rect(2, 37, 45, 37, 'F')
for x in range(2, 46):
    g[38][x] = 'd' if rnd.random() < .22 else '.'
    g[39][x] = 'T'
for x in (12, 38): rect(x, 37, x + 1, 39, ':')
rect(2, 38, 11, 39, 'T'); rect(40, 38, 45, 39, 'T')
for y in (18, 19): g[y][0] = g[y][1] = ':'
for y in (34, 35): g[y][0] = g[y][1] = ':'
BUILD = [  # art, x, y, w, h
    ('library', 7, 4, 6, 6), ('labHall', 20, 2, 6, 5), ('lectureHall', 35, 4, 7, 5), ('batTower', 23, 8, 3, 6),
    ('houseRed', 3, 13 + 8, 5, 5), ('healHall', 16, 22, 5, 5), ('stall', 23, 21, 5, 6), ('cafe', 32, 22, 5, 5),
    ('houseGreen', 8, 21, 5, 5), ('houseRed', 38, 22, 5, 5), ('gymSink', 4, 30, 5, 4)]
rows = m.rows()
if __name__ == '__main__':
    blocks = {(x, y) for _, bx, by, w, h in BUILD for x in range(bx, bx + w) for y in range(by, by + h)}
    m.check([(0, 18), (0, 34), (12, 39), (38, 39)], blocks)
    for a, x, y, w, h in BUILD:
        dx, dy = x + w // 2, y + h
        print(a, 'front', (dx, dy), g[dy][dx])
    for r in rows: print(r)
