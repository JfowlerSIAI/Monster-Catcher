W,H=40,30
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(2,2,36,26,'.')
f(34,0,2,5,':'); f(22,4,14,2,':')                   # trail from River Road (north, east side)
f(2,2,18,5,','); f(5,3,2,2,'Y'); f(14,4,2,1,'R')    # NW scrub
f(26,6,12,3,','); f(36,2,2,2,'Y')
f(4,8,24,17,'~')                                     # the moat
f(6,10,20,13,'K')                                    # coquina walls
f(8,12,16,9,'.'); f(9,13,6,3,','); f(17,16,5,4,','); p([(12,18),(20,13)],'R')   # courtyard (ruins, grass)
f(5,9,2,2,'K'); f(25,9,2,2,'K'); f(5,22,2,2,'K'); f(25,22,2,2,'K')              # bastions
f(15,6,2,4,'B'); f(15,10,2,2,'.')                    # drawbridge over the moat (north gate)
f(15,6,2,2,':'); f(15,4,2,2,':'); f(16,4,6,2,':')
f(28,8,1,17,';'); f(29,8,9,18,';'); f(31,10,6,5,','); f(31,18,6,5,','); p([(33,16),(34,16)],'R')  # east shore (sand, dune grass)
f(28,15,10,1,'L'); f(33,15,2,1,';')                  # dune ledge (gap 33-34)
f(2,8,2,18,','); f(2,25,26,3,','); f(10,26,2,1,'Y'); f(22,25,2,2,'R')          # west & south grass
f(4,25,24,1,';')
f(22,21,2,1,'.'); f(22,22,2,3,'B')                   # sally port (south postern) over the moat
p([(22,24),(23,24)],'B')
f(38,0,2,30,'T')
open('fort.txt','w').write('\n'.join(''.join(r) for r in g)+'\n')
print('\n'.join(''.join(r) for r in g))
