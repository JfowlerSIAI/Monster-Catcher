# STARLIGHT CITY v3 (Rob 12-14: "more of a city feel. More stuff to buy, people, houses"). Real anchor: Orlando downtown
# (Lake Eola fountain, citrus heritage; the theme parks are out of town). Street grid: Boulevard rows 20-21 (east exit:
# Beachline), North Rd x10-11 (Ocala Scrub, closed), South Rd x14-15 (Cowpen Prairie, closed), Center Ave x30-31,
# Upper St rows 10-11, Lower St rows 30-31.
import sys; sys.path.insert(0,'/home/user/r12'); from lib import Map
W,H=48,40
m=Map(W,H); f=m.f; p=m.p
f(2,2,W-4,H-4,'.')
f(0,0,W,2,'T'); f(0,H-2,W,2,'T'); f(0,0,2,H,'T'); f(W-2,0,2,H,'T')
f(2,20,W-2,2,':'); f(10,0,2,20,':'); f(14,22,2,H-22,':'); f(30,3,2,34,':'); f(2,10,W-4,2,':'); f(2,30,W-4,2,':')
# Lake Luma plaza (fountain) in the north-centre block
f(13,2,13,8,'.'); f(15,3,8,5,'~'); f(18,4,2,2,'R'); f(13,2,1,8,'*'); f(25,2,1,8,'*')
# pocket parks / flower beds / palms
f(33,33,12,4,'*'); f(36,34,6,2,'.'); f(2,33,8,4,'O'); f(3,34,6,2,'.'); f(5,36,2,1,'.')
for x in (4,8,17,24,35,42): p([(x,19) if x!=35 else (37,19),(x,22)],'Y')
p([(12,13),(12,17),(28,13),(28,17),(33,24),(44,24)],'Y')
BUILD=[ # (art, x, y, w, h, door, kind/label)
 ('gymStage', 3, 4, 5, 5, 'gym'),
 ('aptBlue', 33, 3, 5, 6, 'house'), ('aptPeach', 39, 3, 5, 6, 'house'),
 ('houseRed', 3, 13, 5, 5, 'house'), ('deptStore', 17, 12, 8, 7, 'dept'),
 ('healHall', 33, 13, 5, 5, 'inn'), ('stall', 39, 12, 5, 6, 'market'),
 ('houseGreen', 3, 23, 5, 5, 'house'), ('aptMint', 8, 23, 5, 5, 'house'),
 ('cafe', 17, 23, 5, 5, 'cafe'), ('seedShop', 23, 23, 5, 5, 'seeds'),
 ('boutique', 33, 23, 5, 5, 'gifts'), ('aptPeach', 39, 23, 5, 6, 'house'),
 ('houseRed', 17, 32, 5, 5, 'house'), ('houseGreen', 23, 32, 5, 5, 'house'),
]
def door(b): a,x,y,w,h,k=b; return (x+w//2, y+h-1)
# (paved city: no door paths needed)
for b in []:
    dx,dy=door(b); y=dy+1
    while y<H-2 and m.g[y][dx]!=':': m.g[y][dx]=':'; y+=1
rows=m.rows()
if __name__=='__main__':
    blocks=set()
    for b in BUILD:
        a,x,y,w,h,k=b; d=door(b)
        for i in range(x,x+w):
            for j in range(y,y+h):
                if (i,j)!=d: blocks.add((i,j))
    for i,r in enumerate(rows): print('%2d %s'%(i,r))
    m.check([(W-1,20),(10,0),(14,H-1)]+[(door(b)[0],door(b)[1]+1) for b in BUILD],blocks)
