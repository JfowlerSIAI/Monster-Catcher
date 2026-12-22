# LONGLEAF TRAIL (Route 14), 64x36, walked east to west. See design/specs/ROUTE-DESIGN.md.
# Land use: a longleaf forest that a turpentine crew burns every spring, a blackwater river cutting through it, and a
# pitcher-plant bog past the river. Causes: a creek leaves one old bridge; a firebreak thicket leaves one cut; the river
# leaves a trestle (north) and a rock hop (south); the bog's deep channel leaves one boardwalk.
# N longleaf pine, T bog tree, u pitcher plants, ~ black water, B planks, ; shoal sand, R limestone, , wiregrass, L ledge
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('aNu')
W, H = 64, 36
m = Map(W, H, '.'); g = m.g
rnd = random.Random(1414)
def wig(y, a=1.0, f=.35, p=0): return int(round(a * math.sin(y * f + p) + .5 * a * math.sin(y * f * 2.3 + p * 2)))
def blob(cx, cy, rx, ry, c, only='.,:', rag=.25):
    for y in range(max(0, int(cy - ry) - 1), min(H, int(cy + ry) + 2)):
        for x in range(max(0, int(cx - rx) - 1), min(W, int(cx + rx) + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-rag, rag) and g[y][x] in only: g[y][x] = c
def rect(x0, y0, x1, y1, c, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only: g[y][x] = c
def mass(x): return 'N' if x >= 39 else 'T'
# ragged forest edge
for y in range(H):
    for x in range(W):
        if x < 2 + wig(y, 1, .5, 1) or x > W - 3 - wig(y, 1, .4, 2) or y < 2 + wig(x, 1, .4) or y > H - 3 - wig(x, 1, .3, 3): g[y][x] = mass(x)
# black river, then the bat creek
RIV = {}
for y in range(H):
    c = 34.2 + wig(y, 1.3, .24, 1); l, r = int(c - 2.2) + (rnd.random() < .15), int(c + 2.2) - (rnd.random() < .15)
    RIV[y] = (l, r)
    rect(l, y, r, y, '~')
CRK = {}
for y in range(H):
    c = 54 + wig(y, 1.1, .3, 4); CRK[y] = (c, c + 1); rect(c, y, c + 1, y, '~')
# creek bridge (the bat bridge), rows 19-20
for y in (19, 20):
    for x in range(min(CRK[19][0], CRK[20][0]), max(CRK[19][1], CRK[20][1]) + 1): g[y][x] = 'B'
BRC = (min(CRK[19][0], CRK[20][0]), max(CRK[19][1], CRK[20][1]))
for y in (18, 21): rect(BRC[0], y, BRC[1], y, '~')
for y in (19, 20): rect(BRC[0] - 4, y, BRC[0] - 1, y, '.'); rect(BRC[1] + 1, y, BRC[1] + 3, y, '.')
# the choke west of the bridge: thicket above and below
for y in (17, 18, 21, 22):
    for x in range(BRC[0] - 3, BRC[0]):
        if g[y][x] != '~': g[y][x] = 'N'
# firebreak thicket x45-48: one cut at rows 6-7
for y in range(H):
    for x in range(45 + wig(y, 1, .5), 48 + wig(y, 1, .45, 2)):
        if y not in (6, 7) and g[y][x] == '.': g[y][x] = 'N'
rect(43, 6, 50, 7, '.')
# trestle (north) rows 9-10, rock hop (south) rows 27-28
def span(y0, c):
    l = min(RIV[y0][0], RIV[y0 + 1][0]); r = max(RIV[y0][1], RIV[y0 + 1][1])
    rect(l, y0, r, y0 + 1, c)
    for y in (y0 - 1, y0 + 2): rect(l, y, r, y, '~')
    for y in (y0, y0 + 1): rect(l - 2, y, l - 1, y, '.'); rect(r + 1, y, r + 2, y, '.')
    return l, r
TR_ = span(9, 'B'); HOP = span(27, ';')
for x, y in [(HOP[0] + 1, 27), (HOP[0] + 3, 28)]: g[y][x] = 'R'
# shoal island below the trestle: the prize you see from the bridge
ISL = (RIV[13][0] + 2, 13); rect(ISL[0] - 1, 12, ISL[0] + 1, 13, ';')
for x in range(RIV[13][0], ISL[0] - 1): g[13][x] = ';'          # a sand spit from the west bank, reached the long way
# limestone bluff on the west bank, north; the trail climbs it at x30-31
for y in range(0, 8):
    for x in range(26, RIV[y][0]):
        if g[y][x] in '.T': g[y][x] = 'R' if (x * 2 + y) % 5 else 'T'
rect(30, 0, 31, 8, ':')
# bluff also closes the middle of the west bank a little, so both crossings funnel into the bog
for x, y, rx, ry in [(27, 17, 2.5, 3.5), (28, 22, 2, 2)]: blob(x, y, rx, ry, 'T')
# bog: a deep channel x13-17, one boardwalk at rows 14-15
for y in range(H):
    c = 15 + wig(y, 1.2, .33, 2)
    for x in range(c - 2, c + 2):
        if g[y][x] in '.T': g[y][x] = '~'
BL = min(15 + wig(14, 1.2, .33, 2), 15 + wig(15, 1.2, .33, 2)) - 2; BR_ = max(15 + wig(14, 1.2, .33, 2), 15 + wig(15, 1.2, .33, 2)) + 1
for y in (14, 15): rect(BL, y, BR_, y, 'B'); rect(BL - 2, y, BL - 1, y, '.'); rect(BR_ + 1, y, BR_ + 2, y, '.')
for y in (13, 16): rect(BL, y, BR_, y, '~')
for y in (12, 13, 16, 17): rect(BL - 2, y, BL - 1, y, 'u', '.T')
# pools and boardwalk loops
for x, y, rx, ry in [(8, 9, 2.5, 2), (7, 27, 3, 2.5), (21, 9, 2, 2.5), (22, 24, 2.5, 2), (20, 31, 2.5, 1.5), (6, 16, 1.5, 1.5)]: blob(x, y, rx, ry, '~', '.')
# pine thickets that make lanes in the burned flats
for x, y, rx, ry in [(41, 4, 2, 2), (42, 13, 2.5, 2), (39, 19, 1.5, 3), (43, 23, 2.5, 2), (40, 30, 2, 2), (44, 33, 3, 1.5),
                     (51, 4, 2.5, 1.5), (52, 14, 2, 1.5), (50, 24, 2.5, 3), (52, 31, 2, 2), (59, 7, 3, 2.5), (60, 27, 3, 3), (58, 32, 3, 2), (57, 22, 1.2, 1.2)]:
    blob(x, y, rx, ry, 'N')
# bog thickets and pitcher plants
for x, y, rx, ry in [(5, 4, 3, 2), (13, 4, 1.5, 2), (19, 17, 1.8, 2), (7, 33, 3, 1.5), (24, 33, 3, 2), (25, 12, 1.5, 2), (3, 12, 2, 2.5), (10, 20, 1.5, 1), (24, 4, 2, 1.5)]:
    blob(x, y, rx, ry, 'T', '.')
for x, y, rx, ry in [(10, 17, 1.5, 1.5), (19, 27, 1.5, 1.5), (5, 23, 1.5, 1), (24, 16, 1, 1.5), (11, 6, 1.2, 1), (21, 19, 1.5, 1)]:
    blob(x, y, rx, ry, 'u', '.')
# one-way ledges: shortcuts that only help walking back south/east
for x0, x1, y in [(48, 51, 12), (40, 43, 26), (18, 23, 29)]:
    for x in range(x0, x1 + 1):
        if g[y][x] in '.,': g[y][x] = 'L'
# broken canopy: small openings of bare ground inside the pine mass (still fenced in, so scenery only)
# wiregrass
def grass(x0, y0, x1, y1, keep=0):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == '.' and rnd.random() >= keep: g[y][x] = ','
grass(49, 6, 52, 11); grass(48, 14, 53, 18, .25)          # flats east of the firebreak: the bridge to the cut
grass(38, 6, 44, 8); grass(39, 15, 44, 21, .25); grass(38, 28, 44, 32, .3)
grass(57, 9, 61, 12, .3); grass(57, 24, 61, 26, .2)
grass(17, 13, 20, 16); grass(10, 13, 11, 16); grass(3, 18, 11, 25, .3); grass(18, 2, 25, 8, .35); grass(17, 20, 27, 28, .4)
# entries
EY, XY, NX = 14, 20, 30
for x in range(W - 1, 55, -1):
    for y in (EY, EY + 1):
        if x >= 58: g[y][x] = ':'
for x in range(0, 6):
    for y in (XY, XY + 1): g[y][x] = ':'
def walk(pts):   # boardwalk over the bog
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        x, y = x0, y0
        while True:
            if g[y][x] in '.,:u': g[y][x] = 'B'
            if (x, y) == (x1, y1): break
            if x != x1: x += 1 if x1 > x else -1
            else: y += 1 if y1 > y else -1
def trail(pts):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        x, y = x0, y0
        while (x, y) != (x1, y1):
            if g[y][x] == '.': g[y][x] = ':'
            if y != y1 and (x == x1 or rnd.random() < .5): y += 1 if y1 > y else -1
            elif x != x1: x += 1 if x1 > x else -1
trail([(58, 15), (58, 19), (BRC[1] + 1, 19)])
trail([(BRC[0] - 1, 19), (50, 17), (52, 12), (50, 8), (43, 6)])
trail([(43, 7), (TR_[1] + 1, 9)])
trail([(43, 8), (39, 14), (42, 18), (38, 24), (HOP[1] + 1, 27)])
trail([(TR_[0] - 1, 9), (25, 12), (20, 14), (BR_ + 1, 14)])
trail([(HOP[0] - 1, 27), (26, 24), (23, 18), (BR_ + 1, 15)])
trail([(BL - 1, 15), (9, 17), (5, 20)])
for pts in ([(BL - 1, 15), (9, 15), (9, 19), (6, 20)], [(BR_ + 1, 14), (20, 14), (23, 11), (23, 7)], [(BR_ + 1, 15), (20, 17), (21, 22), (23, 25)]): walk(pts)
TRAINERS = {'willa': (BRC[0] - 2, 18, 'down', 3), 'jeb': (46, 5, 'down', 3), 'tuck': (HOP[0] - 2, 26, 'down', 3),
            'dov': (TR_[0] - 1, 8, 'down', 3), 'opaline': (BL - 1, 13, 'down', 3)}
SIGNS = {'east': (60, 13), 'west': (4, 19), 'river': (28, 25), 'bog': (BR_ + 3, 13), 'north': (29, 6)}
NPCS = {'crew': (42, 11), 'kid': (9, 14)}
ITEMS = {'herb_elixir': (60, 25), 'scholar_pod': ISL, 'full_bloom': (8, 7), 'skill_dune_stomp': (39, 28)}
HIDDEN = {'fern_sprig': (59, 10), 'panacea_moss': (23, 3)}
ENTRY, EXIT, NORTH = [(63, EY), (63, EY + 1)], [(0, XY), (0, XY + 1)], [(NX, 0), (NX + 1, 0)]
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
for k, v in TRAINERS.items():
    x, y, d, n = v; g[y][x] = '.'
    for i in range(1, n):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if g[c[1]][c[0]] in SOLID or g[c[1]][c[0]] == 'L': g[c[1]][c[0]] = '.'
for x, y in list(SIGNS.values()) + list(NPCS.values()) + list(ITEMS.values()) + list(HIDDEN.values()):
    if g[y][x] in SOLID or g[y][x] == 'L': g[y][x] = ';' if (x, y) == ISL else '.'
BLOCKS = set(SIGNS.values()) | set(NPCS.values()) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
# walkable ground nobody can reach becomes forest
_r = m.reach(ENTRY[0], BLOCKS)
for y in range(H):
    for x in range(W):
        if g[y][x] in '.,;:' and (x, y) not in _r and (x, y) not in BLOCKS: g[y][x] = mass(x)
rows = m.rows()
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if rows[c[1]][c[0]] in SOLID or rows[c[1]][c[0]] == 'L' or c in BLOCKS: break
        s.add(c)
    return s
if __name__ == '__main__':
    for i, r in enumerate(rows): print('%2d %s' % (i, r))
    m.check(ENTRY + EXIT + NORTH, BLOCKS)
    r = m.reach(ENTRY[0], BLOCKS)
    print('soft-lock', len([c for c in r if EXIT[0] not in m.reach(c, BLOCKS)]))
    grs = {(x, y) for y in range(H) for x in range(W) if rows[y][x] == ','}
    anys = set().union(*[sight(k) for k in TRAINERS])
    for name, a, b in (('west', ENTRY, EXIT), ('east', EXIT, ENTRY), ('north', ENTRY, NORTH)):
        print(name, 'avoid grass', bool(m.reach(a[0], BLOCKS | grs) & set(b)), 'avoid trainers', bool(m.reach(a[0], BLOCKS | anys) & set(b)),
              'forced', [k for k in TRAINERS if not (m.reach(a[0], BLOCKS | sight(k)) & set(b))])
    for k in TRAINERS: print(k, TRAINERS[k], sorted(sight(k)))
    for k, v in ITEMS.items(): print(k, v, any((v[0]+a, v[1]+c) in r for a, c in D.values()))
    for k, p in list(SIGNS.items()) + list(NPCS.items()): print('face', k, p, any((p[0]+a, p[1]+c) in r for a, c in D.values()))
    for p in HIDDEN.values(): print('hidden', p, p in r)
