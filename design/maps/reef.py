W,H=36,30
g=[['~']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(0,13,6,2,'B')                         # boat dock from Grovepoint (west)
f(6,9,8,11,';'); f(7,10,5,3,','); f(8,16,5,3,','); p([(12,9),(6,19),(13,15)],'Y')   # Island A: landing cay
f(9,4,2,5,'B')                          # boardwalk north
f(4,1,18,4,';'); f(5,2,8,2,','); f(14,1,6,3,','); p([(4,1),(21,1),(13,2)],'R')     # Island B: north bar
f(22,2,6,1,'B')                         # timbers east
f(28,1,6,9,';'); f(29,2,4,4,','); p([(33,1),(28,6)],'Y'); f(28,9,6,1,'L')          # Island D: NE cay, ledge south
f(28,10,6,3,';')
f(14,13,5,2,'B')                        # boardwalk east from A
f(19,10,9,9,';'); f(20,11,3,3,','); f(24,15,3,3,','); p([(23,12),(24,12),(25,12),(22,16),(21,17)],'R')  # Island C: the wreck (debris rocks)
f(24,19,2,3,'B')                        # boardwalk south
f(8,22,24,6,';'); f(10,23,6,3,','); f(19,24,6,3,','); f(27,22,4,4,','); p([(17,22),(26,26),(9,27)],'Y'); p([(16,24),(17,24)],'R')  # Island E: south reef bar
f(4,24,4,1,';'); f(2,23,3,4,';'); f(2,24,2,2,',')       # hidden pocket SW (sand spit)
f(31,24,3,1,'B'); f(34,22,1,5,';')       # east pier to a lonely sandbar
open('reef.txt','w').write('\n'.join(''.join(r) for r in g)+'\n')
print('\n'.join(''.join(r) for r in g))
