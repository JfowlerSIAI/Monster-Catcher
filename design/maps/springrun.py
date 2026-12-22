# SPRING RUN (Route 11), 44x56. See design/specs/ROUTE-DESIGN.md.
# Land use: a clear spring-fed river that people tube and swim. It snakes north-south and no one can wade it, so the
# way north follows whichever bank is dry: a limestone bluff closes the west bank mid-route (cross east, into the
# fern woods), and a cypress thicket closes the east bank further up (cross back). Tubing docks float you downstream.
# ~ run, B boardwalk, , ferns, T trees, R limestone, ; sand beach, : trail, L one-way ledge.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(__file__)); from lib import Map, SOLID
SOLID.update('a')
W, H = 44, 56
m = Map(W, H, '.'); g = m.g
rnd = random.Random(711)
def lerp(pts, y):
    for (y0, v0), (y1, v1) in zip(pts, pts[1:]):
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0); t = t * t * (3 - 2 * t); return v0 + (v1 - v0) * t
CL = [(0, 30), (6, 29), (14, 20), (22, 27), (30, 18), (38, 17), (44, 26), (50, 25), (55, 27.5)]
def jitter(lo, hi):
    out, v = [], 0
    for _ in range(H):
        v = max(lo, min(hi, v + rnd.choice((-1, 0, 0, 1)))); out.append(v)
    return out
jl, jr = jitter(-1, 1), jitter(-1, 1)
RIV = {}
for y in range(H):
    c = lerp(CL, y); l = int(round(c - 2)) + jl[y]; r = int(round(c + 1.6)) + jr[y]
    if y >= 53: l, r = 26, 29
    RIV[y] = (l, r)
    for x in range(l, r + 1): g[y][x] = '~'
def blob(cx, cy, rx, ry, c, only='.,', rag=.25):
    for y in range(max(0, int(cy - ry) - 1), min(H, int(cy + ry) + 2)):
        for x in range(max(0, int(cx - rx) - 1), min(W, int(cx + rx) + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rnd.uniform(-rag, rag) and g[y][x] in only: g[y][x] = c
# ragged forest border
el, er, et = jitter(1, 4), jitter(1, 4), [rnd.choice((0, 1, 1, 2)) for _ in range(W)]
for y in range(H):
    for x in range(W):
        if g[y][x] == '.' and (x < el[y] or x >= W - er[y] or y < 2 + et[x] or y > H - 3 - et[x]): g[y][x] = 'T'
def rect(x0, y0, x1, y1, c, only=None):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if only is None or g[y][x] in only: g[y][x] = c
# entries: south trail x20-21, north trail x22-23
rect(20, 49, 21, 55, ':'); rect(22, 0, 23, 6, ':', '.T,')
# rows of a ragged wall from one bank edge to the forest
def wall(y0, side, c, thick=(2, 3)):
    t = jitter(0, 1)
    xs = range(0, W)
    for x in xs:
        base = y0 + int(round(1.2 * math.sin(x * .7)))
        for y in range(base, base + thick[0] + t[x]):
            l, r = RIV[y]
            if (side == 'w' and x < l) or (side == 'e' and x > r): g[y][x] = c if (x + y) % 4 else ('T' if c == 'R' else 'a')
wall(32, 'w', 'R')   # the limestone bluff
wall(14, 'e', 'T')   # cypress thicket
wall(47, 'e', 'T', (1, 1))
# footbridges
def bridge(y):
    l, r = min(RIV[y][0], RIV[y + 1][0]), max(RIV[y][1], RIV[y + 1][1])
    for yy in (y, y + 1):
        for x in range(l, r + 1): g[yy][x] = 'B'
        for x in (l - 1, l - 2, r + 1, r + 2):
            if g[yy][x] in 'T,aR~': g[yy][x] = '.'
    for yy in (y - 1, y + 2):   # open water above and below, so the bridge ends are the only way on
        for x in range(l, r + 1): g[yy][x] = '~'
    return l, r
BR = [bridge(41), bridge(18)]
# sand beach (rope swing) on the west bank, north
for y in range(9, 16):
    l = RIV[y][0]
    for x in range(l - 3 - (y in (11, 12, 13)), l):
        if g[y][x] == '.': g[y][x] = ';'
# fern woods, east bank: three thickets with gaps on alternating sides
def band(y, gap, thick=2):
    for x in range(RIV[y][1] + 1, W):
        for k in range(thick):
            yy = y + k + (1 if (x // 3) % 2 else 0)
            if x > RIV[yy][1] and x not in gap: g[yy][x] = 'T' if (x + yy) % 5 else 'a'
band(35, range(38, 41))
band(29, range(RIV[29][1] + 1, RIV[29][1] + 4))
band(23, range(36, 39))
for y in range(17, 41):
    for x in range(RIV[y][1] + 1, W):
        if g[y][x] == '.' and rnd.random() < .82: g[y][x] = ','
# eelgrass coves bitten out of the east bank
for cy in (26, 33):
    r = RIV[cy][1]
    for y, n in ((cy - 1, 2), (cy, 3), (cy + 1, 2)):
        for x in range(r + 1, r + 1 + n): g[y][x] = '~'
# fern bands that every way north wades
def ferns(x0, y0, x1, y1, keep=0):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] == '.' and rnd.random() >= keep: g[y][x] = ','
ferns(3, 45, RIV[45][0] - 1, 47)                        # entrance
ferns(3, 6, 27, 8)                                       # north, below the pages
ferns(34, 43, 41, 46, .2)                                # south-east pocket
ferns(3, 34, 13, 37, .3)                                 # under the bluff
ferns(3, 22, 14, 25, .3)                                 # pocket above it
# thickets that pinch the west bank into lanes
for x, y, rx, ry in [(5, 50, 3, 2.5), (13, 50.5, 2.5, 2), (7, 41, 3, 1.5), (9, 10, 2.5, 2), (16, 4, 3, 1.5), (6, 19, 3, 2.5),
                     (37, 50, 4, 2), (37, 6, 4, 3), (41, 11, 3, 3), (9, 27, 2, 2.5),
                     (7, 3.5, 2.5, 1.5), (12, 4.5, 2, 1.5), (10, 20, 2.5, 1.8), (17, 21, 2, 2.4), (11, 30, 2.5, 1.2), (21, 11.5, 1.2, 1.5),
                     (6, 39, 2.5, 1.5), (16, 49, 2, 2), (9, 35, 2, 1)]:
    blob(x, y, rx, ry, 'T')
for x, y in [(11, 44), (12, 44), (16, 37), (17, 37), (5, 16), (15, 12), (15, 13), (33, 10), (34, 10), (31, 45)]:
    if g[y][x] in '.,': g[y][x] = 'a'
# north section: a thicket between the beach and the north trail leaves one gap
t = jitter(0, 1)
for x in range(2, RIV[16][0]):
    for y in range(16, 17 + t[x]):
        if g[y][x] in '.,;' and not (13 <= x <= 15): g[y][x] = 'T'
# the trail
def trail(pts):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        x, y = x0, y0
        while (x, y) != (x1, y1):
            if g[y][x] == '.': g[y][x] = ':'
            if y != y1 and (x == x1 or rnd.random() < .6): y += 1 if y1 > y else -1
            elif x != x1: x += 1 if x1 > x else -1
trail([(20, 49), (19, 45), (19, 42), (BR[0][0] - 1, 41)])
trail([(BR[0][1] + 1, 41), (36, 41), (39, 37)])
trail([(RIV[18][1] + 1, 18), (33, 19), (36, 21)])
trail([(22, 6), (18, 8), (14, 13), (14, 16), (16, 18), (BR[1][0] - 1, 18)])
# tubing docks: (end tile) floats you to a landing downstream
def dock(y):   # a pier from the west bank into the run
    l = RIV[y][0]
    for x in range(l - 1, l + 2): g[y][x] = 'B'
    for yy in (y - 1, y + 1):
        for x in range(l, l + 3): g[yy][x] = '~'
    return (l + 1, y)
D1, D2 = dock(10), dock(27)
LAND1 = (RIV[25][0] - 2, 25); LAND2 = (RIV[47][0] - 2, 46)
for lx, ly in (LAND1, LAND2):
    for y in (ly - 1, ly):
        for x in (lx - 1, lx, lx + 1):
            if x < RIV[y][0]: g[y][x] = ';'
TRAINERS = {'gail': (BR[0][0] - 1, 40, 'down', 3), 'perry': (BR[1][1] + 1, 17, 'down', 3), 'quinn': (12, 15, 'right', 4), 'ferdie': (39, 26, 'left', 4)}
SIGNS = {'south': (18, 51), 'north': (24, 4), 'dock1': (D1[0] - 4, 9), 'dock2': (D2[0] - 4, 28), 'swing': (RIV[14][0] - 3, 13)}
NPCS = {'swimmer': (RIV[12][0] - 3, 11), 'kid': (18, 5)}
SWING = (RIV[9][0] - 2, 7)
ITEMS = {'mend_berry': (37, 44), 'herb_elixir': (4, 23), 'crystal_pod': (40, 20), 'skill_moon_glint': (4, 36)}
HIDDEN = {'tide_pearl': (3, 12)}
ENTRY, EXIT = [(20, 55), (21, 55)], [(22, 0), (23, 0)]
for k, v in TRAINERS.items():
    x, y, d, n = v; g[y][x] = '.'
    dx, dy = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))[d]
    for i in range(1, n + 1):
        if g[y + dy * i][x + dx * i] in 'Ta': g[y + dy * i][x + dx * i] = '.'
for x, y in list(SIGNS.values()) + list(NPCS.values()) + list(ITEMS.values()) + list(HIDDEN.values()):
    if g[y][x] in 'Ta~R': g[y][x] = '.'
D = dict(up=(0, -1), down=(0, 1), left=(-1, 0), right=(1, 0))
# walkable ground nobody can get to becomes scrub forest, so it reads as mass and not as a place
_b = set(SIGNS.values()) | set(NPCS.values()) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
_r = m.reach(ENTRY[0], _b)
for y in range(H):
    for x in range(W):
        if g[y][x] in '.,;:' and (x, y) not in _r and (x, y) not in _b: g[y][x] = 'a' if (x * 3 + y * 5) % 7 == 0 else 'T'
for y in range(H):
    for x in range(W):
        if g[y][x] == 'a': g[y][x] = 'T'   # palmetto reads as a flat olive square beside clear water
BLOCKS = set(SIGNS.values()) | set(NPCS.values()) | {v[:2] for v in TRAINERS.values()} | set(ITEMS.values())
rows = m.rows()
def sight(k):
    x, y, d, n = TRAINERS[k]; s = set()
    for i in range(1, n + 1):
        c = (x + D[d][0] * i, y + D[d][1] * i)
        if rows[c[1]][c[0]] in SOLID or rows[c[1]][c[0]] in 'L' or c in BLOCKS: break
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
        for k in TRAINERS: print('   skip', k, not (m.reach(a[0], BLOCKS | sight(k)) & set(b)) and 'forced' or '')
    for k in TRAINERS: print(k, sorted(sight(k)))
    for k, v in ITEMS.items(): print(k, any((v[0]+a, v[1]+c) in r for a, c in D.values()))
    for p in list(SIGNS.values()) + list(NPCS.values()): print('face', p, any((p[0]+a, p[1]+c) in r for a, c in D.values()))
    for p in HIDDEN.values(): print('hidden', p, p in r)
    print('docks', D1, D2, 'land', LAND1, LAND2, [p in r for p in (D1, D2, LAND1, LAND2)])
    print('swing', SWING, 'bridges', BR)
