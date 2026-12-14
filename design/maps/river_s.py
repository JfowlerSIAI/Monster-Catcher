# ROUTE 12 RIVER ROAD (south half), id 'river'. Cape (south x20-21) -> Spirit Camp (north x12-13); Old Fort spur (south x34-35, across the bridge).
import sys; sys.path.insert(0,'/home/user/r12'); from lib import Map
m=Map(40,60); f=m.f; p=m.p
f(2,2,36,56,'.')
# the river (north-flowing) x26-31, full height
f(26,0,6,60,'~'); f(25,2,1,56,';'); f(32,2,1,56,';')
f(27,9,2,3,'M'); f(29,40,2,3,'M')                    # hammock islets
f(25,48,8,2,'B')                                     # bridge to the east bank (Old Fort road)
f(25,21,4,1,';'); f(32,21,1,1,';'); f(25,22,1,1,';'); f(28,22,5,1,';')  # zig-zag sandbar ford
# --- west bank, south: entry road + field
f(20,50,2,10,':'); f(20,48,5,2,':')
f(3,50,15,7,','); f(6,52,3,2,'~'); f(13,54,2,1,'Y'); f(2,57,18,1,'.'); f(18,50,2,8,'.')
f(22,51,3,6,','); 
# --- west bank, middle: road west then north, tall-grass maze inside the bend
f(20,39,2,9,':'); f(6,39,16,2,':'); f(6,28,2,11,':')
f(9,30,11,8,','); f(12,32,2,2,'T'); f(16,34,2,2,'~'); f(10,36,3,1,'T')   # maze clumps
f(22,30,3,9,','); f(2,41,18,5,','); f(4,43,2,2,'T'); f(14,42,3,2,'~')
f(2,46,18,1,'L'); f(10,46,2,1,'.')                  # ledge: one-way drop into the south field (gap at x10-11)
f(2,30,4,8,','); f(2,38,4,1,'.')
# --- west bank, upper: road east then north to the ford/bridge corner
f(6,26,16,2,':'); f(20,14,2,12,':')
f(2,15,17,1,'L'); f(9,15,2,1,'.')                   # ledge drop from the north woods
f(2,16,17,10,','); f(5,18,3,3,'T'); f(12,20,4,3,'~'); f(15,23,2,1,'Y')
f(22,14,3,7,','); f(22,23,3,3,'.')
# --- north: road west along rows 12-13 to the Spirit Camp lane x12-13
f(12,12,10,2,':'); f(12,0,2,12,':')
f(2,2,9,12,','); f(3,3,3,2,'T'); f(7,8,2,2,'~'); f(2,11,3,3,'T'); f(4,13,1,1,'.')   # NW hammock, pocket with item
f(14,2,11,8,'.'); f(16,3,4,3,','); f(22,5,2,1,'Y'); f(14,10,8,2,',')
# --- east bank (Ranger's Walk): bridge -> fort spur south, river path north to the ford
f(33,2,5,56,'.'); f(33,48,3,2,':'); f(34,50,2,10,':')
f(33,24,5,6,','); f(35,31,1,1,'.'); f(33,30,5,1,'L')   # ledge strip: one-way back south
f(33,35,5,8,','); f(36,44,2,3,'Y'); f(33,52,1,5,','); f(36,52,2,5,',')
f(33,2,5,4,','); f(35,8,2,2,'R'); f(33,12,5,8,',')
f(36,57,2,1,'T'); f(32,58,2,2,'T'); f(36,58,4,2,'T')
f(0,58,20,2,'T'); f(22,58,4,2,'T'); f(0,0,12,2,'T'); f(14,0,12,2,'T'); f(32,0,8,2,'T')
f(0,0,2,60,'T'); f(38,0,2,60,'T')
f(20,58,2,2,':'); f(34,58,2,2,':'); f(12,0,2,2,':')
rows=m.rows()
if __name__=='__main__':
    for i,r in enumerate(rows): print('%2d %s'%(i,r))
    m.check([(20,59),(12,0),(34,59)])
