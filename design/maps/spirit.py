W,H=36,30
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(2,2,32,26,'.')
f(12,20,2,10,':')                                  # trail up from River Road (south)
f(5,19,26,2,':'); f(5,8,2,12,':'); f(29,8,2,12,':'); f(5,7,26,2,':')   # camp loop lanes
f(16,9,8,9,'~'); f(15,9,1,9,';'); f(24,9,1,9,';'); f(18,12,4,3,'M')  # Spirit Pond with a dark hammock islet
f(8,10,6,8,','); f(10,12,2,2,'*')                  # west hammock grass, seance circle flowers
f(25,10,4,8,','); p([(26,13),(27,15)],'Y')
f(2,2,9,4,','); f(3,3,2,2,'T'); f(11,2,14,3,'.'); f(12,2,3,2,'*'); f(25,2,9,4,','); f(30,3,2,1,'T')  # north woods
f(2,6,3,1,'L'); f(31,6,3,1,'L'); f(2,7,3,13,','); f(31,7,3,13,',')    # ledges off the north woods
f(2,21,9,6,','); f(3,23,2,2,'~'); f(15,22,15,5,','); f(20,23,3,2,'T'); f(30,21,4,6,'.')
f(2,26,2,1,'T'); f(31,22,3,1,'T'); f(32,24,2,3,',')   # hidden pocket SE behind trees
f(30,21,1,6,'T'); f(30,24,1,1,'.')
open('spirit.txt','w').write('\n'.join(''.join(r) for r in g)+'\n')
print('\n'.join(''.join(r) for r in g))
