W,H=40,30
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(2,2,36,26,';')
f(6,0,2,6,':')                                   # haul road from Citrus Ridge (north)
f(6,6,2,8,':'); f(6,13,26,2,':'); f(30,13,2,12,':'); f(12,23,20,2,':')   # haul loop
f(2,2,4,10,','); f(9,2,10,5,','); f(10,4,3,2,'~'); p([(15,3),(16,3)],'R')    # NW scrub
f(20,2,7,9,'~'); f(19,2,1,9,';'); p([(22,4),(23,7)],'~')                     # pit lake 1
f(28,2,10,6,','); f(28,8,10,1,'L'); f(33,8,2,1,';')                          # NE spoil bench, ledge down (gap 33-34)
f(28,9,10,3,';'); f(34,10,3,1,'R')
f(9,8,9,4,','); f(11,9,2,2,'R'); f(9,7,9,1,'R'); f(14,7,1,1,';')            # spoil mounds around the fossil bed
f(2,15,11,7,','); f(4,17,3,3,'~'); f(2,22,4,1,'L')                           # SW pit scrub, ledge to fossil pocket
f(2,23,5,5,';'); f(3,24,3,3,','); p([(2,27),(6,23)],'R')                      # hidden fossil pocket (only via ledge)
f(7,22,1,6,'R'); f(8,22,4,1,'R'); g[26][7]=';'
f(14,16,14,6,'~'); f(13,16,1,6,';'); f(16,18,3,2,';'); f(16,17,1,1,'~')      # big pit lake 2 with a spoil islet
f(28,16,1,6,';'); p([(16,18),(17,18),(18,18),(16,19),(17,19),(18,19)],',')
f(33,15,5,12,','); f(35,18,2,2,'R'); f(32,26,6,1,'R')                        # east scrub
f(12,25,18,3,','); f(9,26,3,2,';'); p([(20,26),(21,26)],'R')                  # south spoil grass
f(16,18,3,2,','); f(14,18,2,1,'B')
open('bone.txt','w').write('\n'.join(''.join(r) for r in g)+'\n')
print('\n'.join(''.join(r) for r in g))
