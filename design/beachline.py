W,H=34,44
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
# open interior
f(2,2,30,40,'.')
# --- north: road from the (closed) Starlight end, x16-17
f(16,0,2,12,':')
# NW pasture (fenced) with gate on the east side, grass + pond inside
f(2,3,12,9,'F'); f(3,4,10,7,','); f(9,6,3,2,'~'); f(13,7,1,2,'.'); f(14,7,2,2,'.')
f(4,5,1,1,'R')  # salt lick
# NE scrub under the power line: tall grass, palmettos, poles (R) along y=5
f(19,2,13,9,','); p([(20,5),(24,5),(28,5),(31,5)],'R'); p([(22,8),(23,8),(29,3),(26,9)],'Y')
f(19,6,3,1,'.'); f(30,7,2,2,'.')
# east-west road (Beachline proper) y12-13 from x5 to x17
f(5,12,13,2,':')
# NE ledge band: hop south from the power-line scrub onto the sandhill
f(18,14,14,1,'L'); f(18,12,14,2,'.'); f(24,12,2,2,','); f(29,13,2,1,'Y')
# west scrub maze (palmetto rows with gaps) x2-14, y14-27, road runs x5-6 down the middle
f(2,14,13,14,','); f(5,14,2,15,':')
for y,gaps in ((16,(3,)),(19,(10,11)),(22,(3,)),(25,(12,))):
    f(7,y,8,1,'Y')
    for gx in gaps:
        if gx>=7: f(gx,y,1,1,',')
for y in (17,23): f(2,y,3,1,'Y')
f(2,24,3,4,','); f(2,23,3,1,'Y'); f(3,23,1,1,','); f(2,26,1,1,'.')  # hidden-ish pocket SW
f(15,14,3,14,'Y'); f(15,20,3,2,'.')  # palmetto wall between west scrub and centre, with a gap
# centre: tortoise sandhill x18-31 y15-27 (sand, burrows), reached by the ledge or from the south lane
f(18,15,14,13,';'); p([(20,17),(25,18),(29,16),(22,22),(27,24),(30,21)],'R')
f(21,19,3,2,','); f(26,20,3,3,','); f(19,25,2,2,',')
# south connector road y28-29 from x5 to x17, then south x16-17
f(5,28,13,2,':'); f(16,28,2,16,':')
f(18,28,14,1,'.'); f(18,29,14,1,'T'); f(22,29,2,1,'.')   # tree line with a gap back up to the sandhill
# SW pasture 2 (fenced) with a gate at its east end
f(2,31,11,9,'F'); f(3,32,9,7,','); f(12,35,1,2,'.'); f(13,35,3,2,'.'); f(6,34,2,2,'R')
f(2,40,14,2,','); f(14,31,2,4,'Y')
# SE pond with tall grass, and a ledge back down to the road near the exit
f(19,31,13,9,','); f(22,32,7,5,'~'); f(18,31,1,10,'.')
f(18,40,14,1,'L'); f(18,41,14,1,'.'); f(25,30,2,1,'.')
f(19,30,6,1,'.'); f(27,30,5,1,'.')
f(16,42,2,2,':')
for r in g: print(''.join(r))
