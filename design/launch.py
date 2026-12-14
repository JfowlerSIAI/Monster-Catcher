W,H=36,28
g=[['T']*W for _ in range(H)]
def f(x,y,w,h,c):
    for j in range(y,y+h):
        for i in range(x,x+w): g[j][i]=c
def p(pts,c):
    for x,y in pts: g[y][x]=c
f(2,2,32,24,'.')
# Mosquito Lagoon shore: east and north-east water with sand beach
f(28,2,6,24,'~'); f(25,2,3,24,';'); f(20,2,8,3,'~'); f(19,5,9,1,';')
f(26,8,2,3,'~'); f(29,12,2,2,';')            # sandbar pocket in the lagoon (reached from the sand)
f(27,12,2,1,';')
# west access road (rows 12-13) to the crawlerway
f(0,12,14,2,':')
# Pad A (north): fenced concrete square with gantry, gate on the south side
f(4,2,12,8,'F'); f(5,3,10,6,':'); f(9,4,2,2,'R'); f(13,4,1,1,'R'); f(9,9,2,1,':')
f(9,10,2,2,':')
# Pad B (south-east): fenced, gate on its west side
f(15,16,10,8,'F'); f(16,17,8,6,':'); f(19,18,2,2,'R'); f(15,19,1,2,':'); f(12,19,3,2,':')
# crawlerway: wide gravel track from the road east then south
f(14,12,4,2,':'); f(16,14,2,2,':')
# scrub and tall grass fields
f(2,15,10,9,','); f(4,17,2,2,'R'); f(8,21,2,1,'Y'); f(2,24,10,2,',')
f(18,6,7,5,','); f(20,8,2,1,'Y'); f(22,11,3,4,','); f(18,11,4,1,'.')
f(2,10,6,2,','); f(16,2,3,6,','); 
# ledge: from the north scrub down to the road (one-way)
f(18,11,4,1,'L'); f(16,8,2,1,'L')
# south-east beach strip with a pocket only reachable along the sand
f(25,24,3,2,';'); f(13,24,12,2,','); f(12,14,4,1,'.')
for r in g: print(''.join(r))
