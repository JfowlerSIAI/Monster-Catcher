# ROUTE 13 PRAIRIE ROAD (north half), id 'river_n'. Spirit Camp (east rows 36-37) -> Prairieton (north x6-7, closed).
import sys; sys.path.insert(0,'/home/user/r12'); from lib import Map
m=Map(50,44); f=m.f; p=m.p
f(2,2,46,40,'.')
# creek (spring run) flowing east, rows 30-33, with a footbridge at x36-37 and a log ford at x10-11
f(2,30,46,3,'~'); f(2,29,46,1,';'); f(2,33,46,1,';')
f(36,29,2,5,'B'); f(10,29,2,5,'B')
# --- SE: entry from Spirit Camp, hammock road west along rows 36-37
f(14,36,36,2,':'); f(36,34,2,2,':')
f(38,34,10,2,','); f(16,38,30,3,','); f(20,39,3,1,'T'); f(30,38,2,2,'~'); f(42,39,2,2,'Y')
f(2,34,12,7,','); f(4,36,2,2,'~'); f(2,39,3,2,'T'); f(14,38,2,3,'.')     # SW pocket off the log ford (item)
f(10,34,2,2,':'); f(10,36,4,2,':')
# --- the wet prairie (middle): open marsh with a boardwalk shortcut and an outer land loop
f(14,12,24,16,','); f(16,14,20,12,'~'); f(25,12,2,18,'B'); f(16,19,20,2,'B')   # boardwalk cross over the sink marsh
f(15,13,1,1,'R'); f(36,26,1,1,'R'); f(18,15,3,2,'M'); f(31,22,3,2,'M')
f(25,26,2,3,'B')
f(36,12,2,17,':'); f(38,12,10,17,','); f(42,15,3,3,'T'); f(40,22,2,2,'Y'); f(44,25,2,2,'~')  # east loop road + grass
f(38,11,10,1,'L'); f(44,11,1,1,'.')                                                     # NE ledge: one-way drop
# --- west: sandhill (palmetto + rock), road north to Prairieton
f(10,12,2,17,':'); f(12,12,2,16,','); f(2,12,8,17,','); f(4,14,2,2,'Y'); f(7,20,2,2,'R'); f(3,24,3,2,'Y'); f(2,28,8,1,'.')
f(6,10,8,2,':'); f(6,0,2,10,':'); f(10,10,28,2,':')
# --- north: sandhill woods with a dead-end lookout NE and a pond NW
f(2,2,4,8,','); f(2,6,2,2,'~'); f(8,2,30,6,'.'); f(9,3,8,3,','); f(20,2,3,2,'Y'); f(24,4,6,3,','); f(32,2,2,2,'R')
f(8,8,30,1,'L'); f(22,8,2,1,'.')
f(38,2,10,8,','); f(41,4,3,2,'T'); f(46,2,2,2,'.')
f(0,0,6,2,'T'); f(8,0,42,2,'T'); f(0,42,50,2,'T'); f(0,0,2,44,'T'); f(48,0,2,36,'T'); f(48,38,2,6,'T')
f(48,36,2,2,':'); f(6,0,2,2,':')
rows=m.rows()
if __name__=='__main__':
    for i,r in enumerate(rows): print('%2d %s'%(i,r))
    m.check([(49,36),(6,0)])
