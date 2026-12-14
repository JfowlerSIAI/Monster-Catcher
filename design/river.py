W,H=46,30
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(2,2,42,26,'.')
# the river (north-flowing), x20-25, with a bridge on rows 12-13 and a south ford of stepping sand
f(20,2,6,26,'~'); f(19,2,1,26,';'); f(26,2,1,26,';')
f(19,12,8,2,'B')                                   # bridge
f(21,6,3,2,'M'); f(22,18,2,3,'M')                  # mangrove-ish hammock islets (solid)
f(20,23,6,1,';'); p([(21,23),(24,23)],'~')         # sandbar ford (zig-zag)
f(20,23,6,1,';')
# east side (from Cape): road rows 12-13
f(27,12,19,2,':')
f(30,3,12,7,','); f(33,5,2,2,'~'); f(37,4,1,1,'R'); f(27,3,3,7,'.'); f(28,6,1,2,'Y')
f(28,10,16,1,'L'); f(36,10,2,1,'.')                # ledge from the NE marsh down to the road (stair gap 36-37)
f(30,16,13,9,','); f(34,18,3,3,'~'); f(29,15,15,1,'.'); f(27,24,17,2,','); f(40,19,2,2,'Y'); f(27,16,2,8,'.')
f(43,16,1,8,'T')
# west side: road continues west to Prairieton (closed), rows 14-15 at the edge
f(2,12,17,2,':'); f(0,14,6,2,':'); f(5,13,1,1,':'); f(2,14,3,1,':')
f(2,2,16,8,','); f(6,4,3,3,'~'); f(12,3,2,1,'R'); f(2,10,17,1,'L'); f(10,10,2,1,'.')   # NW water-hyacinth marsh with ledge
f(3,16,15,10,','); f(7,18,2,4,'Y'); f(12,22,4,1,'Y'); f(14,17,3,2,'~'); f(2,16,1,10,'T')
f(3,26,16,2,'.'); f(18,26,1,2,'.'); f(19,26,1,1,';')
# north spur to the (closed) Spirit Camp trail at x12-13 top; south spur to the (closed) Old Fort at x34-35 bottom
f(12,0,2,4,':'); f(34,26,2,4,':')
for r in g: print(''.join(r))
