import math
W,H=1200,1060
T={'Sugarsand':(140,175,0),'Prairieton':(560,255,6),'Silverrun':(610,345,0),'Starlight City':(700,470,5),'Cape Halcyon':(860,445,4),'Grovepoint':(885,565,3),'Bigwater':(640,665,2),'Beacon Inlet':(905,650,1),'Palm Haven':(915,735,0),'Neon Bay':(895,870,0),'Sawgrass Landing':(715,850,7),'Farthest Key':(470,985,8)}
T['_wp']=(985,700,0)
R=[(1,'Palm Haven','_wp'),(2,'_wp','Beacon Inlet'),(3,'Palm Haven','Bigwater'),(4,'Beacon Inlet','Bigwater'),(5,'Beacon Inlet','Grovepoint'),(6,'Grovepoint','Bigwater'),(7,'Grovepoint','Cape Halcyon'),(8,'Cape Halcyon','Starlight City'),(9,'Bigwater','Starlight City'),(10,'Starlight City','Silverrun'),(11,'Silverrun','Prairieton'),(12,'Prairieton','Cape Halcyon'),(13,'Prairieton','Sugarsand'),(14,'Bigwater','Sawgrass Landing'),(15,'Palm Haven','Neon Bay'),(16,'Sawgrass Landing','Neon Bay')]
GATED={14,15}
BUILT={1,2,5,7}
D=[('Great Sink','Prairieton',None,(470,320)),('Old Fort','Prairieton','Cape Halcyon',(800,300)),('Falling Waters','Prairieton','Sugarsand',(330,135)),('Launch Range','Cape Halcyon',None,(965,410)),('Shipwreck Reef','Grovepoint',None,(985,540)),('Cypress Strand','Sawgrass Landing',None,(590,760)),('Bone Valley Pits','Grovepoint','Bigwater',(775,540)),('Spirit Camp','Prairieton','Cape Halcyon',(760,385)),('Dry Tortugas','Farthest Key',None,(330,1010))]
s=[];a=s.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="DejaVu Sans">')
a('<rect width="100%" height="100%" fill="#6fb3d8"/><rect width="1200" height="60" fill="#d9c9a3"/>')
a('<path d="M40,60 L860,60 C880,140 870,220 880,300 C900,400 950,520 960,640 C970,760 950,860 900,900 C860,930 790,925 740,900 C690,870 650,820 620,760 C590,700 560,620 540,560 C520,500 500,430 470,370 C440,320 400,280 340,265 C260,250 160,250 40,240 Z" fill="#cfe3a0" stroke="#4d6b3a" stroke-width="4"/>')
for i in range(13):
    t=i/12; x=780-330*t; y=925+55*math.sin(t*2.6)
    a(f'<ellipse cx="{x}" cy="{y}" rx="{18-6*t}" ry="7" fill="#e9dfb0" stroke="#4d6b3a" stroke-width="2"/>')
def blob(cx,cy,rx,ry,f,op=1):a(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{f}" opacity="{op}"/>')
blob(260,170,200,60,'#5f8f4a')       # panhandle pines
blob(150,235,110,14,'#fbf6e6')       # sugar sand
blob(590,300,80,70,'#6f9e5a',0.85)   # springs & oaks
blob(560,250,40,25,'#c9b46a',0.9)    # prairie
blob(870,560,30,90,'#f2a83a',0.6)    # citrus coast
blob(740,820,140,80,'#8aa25a',0.9)   # everglades
blob(895,870,40,30,'#c9a0dc',0.9)    # metropolis
blob(700,470,45,32,'#f3c6e0',0.9)    # theme park
blob(720,620,62,45,'#4f9fcb')        # okeechobee
a('<circle cx="470" cy="320" r="18" fill="#24506b" stroke="#5b4426" stroke-width="3"/>')
def halo(x,y,t,fs,st='normal',fw='bold'):
    for k in ('stroke="#fff" stroke-width="4" stroke-linejoin="round"',''):
        a(f'<text x="{x}" y="{y}" font-size="{fs}" font-style="{st}" font-weight="{fw}" text-anchor="middle" fill="#1b1b1b" {k}>{t}</text>')
def road(pts,dash=''):
    d="M"+" L".join(f"{x:.0f},{y:.0f}" for x,y in pts)
    a(f'<path d="{d}" stroke="#fff6dc" stroke-width="10" fill="none" stroke-linecap="round"/><path d="{d}" stroke="#7a4b23" stroke-width="4" fill="none" stroke-linecap="round" {dash}/>')
mid=lambda p,q:((p[0]+q[0])/2,(p[1]+q[1])/2)
DASH='stroke-dasharray="10,7"'
for n,u,v in R:
    if n in BUILT: a(f'<path d="M{T[u][0]},{T[u][1]} L{T[v][0]},{T[v][1]}" stroke="#2ecc40" stroke-width="22" opacity="0.75" stroke-linecap="round" fill="none"/>')
for n,u,v in R: road([T[u][:2],T[v][:2]],DASH if n in GATED else '')
keys=[T['Neon Bay'][:2]]+[(780-330*(i/12),925+55*math.sin(i/12*2.6)) for i in range(0,13,2)]+[T['Farthest Key'][:2]]
road(keys,DASH)
for name,u,v,pt in D:
    p=T[u][:2] if v is None else mid(T[u],T[v])
    a(f'<line x1="{p[0]}" y1="{p[1]}" x2="{pt[0]}" y2="{pt[1]}" stroke="#7a4b23" stroke-width="3" stroke-dasharray="4,5"/>')
    a(f'<polygon points="{pt[0]},{pt[1]-9} {pt[0]+9},{pt[1]} {pt[0]},{pt[1]+9} {pt[0]-9},{pt[1]}" fill="#fff" stroke="#7a4b23" stroke-width="2.5"/>')
    halo(pt[0],pt[1]+24,name,13,'italic','normal')
def num(x,y,n):a(f'<circle cx="{x}" cy="{y}" r="13" fill="#fff" stroke="#7a4b23" stroke-width="2.5"/><text x="{x}" y="{y+5}" font-size="14" font-weight="bold" text-anchor="middle" fill="#7a4b23">{n}</text>')
for n,u,v in R:
    m=mid(T[u],T[v]); num(m[0],m[1],n)
num(660,955,17)
for name,(x,y,g) in T.items():
    if name=='_wp': continue
    if name in ('Palm Haven','Beacon Inlet','Grovepoint'): a(f'<circle cx="{x}" cy="{y}" r="26" fill="#2ecc40" opacity="0.75"/>')
    if g: a(f'<rect x="{x-15}" y="{y-15}" width="30" height="30" rx="5" fill="#c0392b" stroke="#2b1b1b" stroke-width="3"/><text x="{x}" y="{y+6}" font-size="17" font-weight="bold" text-anchor="middle" fill="#fff">{g}</text>')
    elif name=='Palm Haven': a(f'<circle cx="{x}" cy="{y}" r="15" fill="#ffd23f" stroke="#2b1b1b" stroke-width="3"/><text x="{x}" y="{y+5}" font-size="13" font-weight="bold" text-anchor="middle">S</text>')
    else: a(f'<circle cx="{x}" cy="{y}" r="12" fill="#fff" stroke="#2b1b1b" stroke-width="3"/>')
    halo(x,y-24,name,16)
for t,x,y,c in [('PANHANDLE',260,205,'#eaf4dc'),('SPRINGS',640,300,'#1f3d16'),('PRAIRIE',560,285,'#5b4426'),('OKEECHOBEE',735,600,'#e8f4ff'),('EVERGLADES',760,795,'#2f3d1a'),('THE KEYS',640,1030,'#1b3d55'),('GULF',300,520,'#1b3d55'),('ATLANTIC',1080,700,'#1b3d55')]:
    a(f'<text x="{x}" y="{y}" font-size="15" letter-spacing="3" font-weight="bold" text-anchor="middle" fill="{c}" opacity="0.9">{t}</text>')
a('<g transform="translate(40,640)"><rect x="-20" y="-40" width="330" height="70" rx="8" fill="#ffffffdd" stroke="#555"/><text x="0" y="-8" font-size="28" font-weight="bold" letter-spacing="4">SABALIA</text><text x="0" y="16" font-size="13">Region 1 · Florida-inspired · routes 1–17</text></g>')
a('<g transform="translate(40,740)"><rect x="-20" y="-24" width="500" height="176" rx="8" fill="#ffffffdd" stroke="#555"/>'
  '<circle cx="9" cy="-3" r="9" fill="#ffd23f" stroke="#2b1b1b" stroke-width="2"/><text x="28" y="2" font-size="13">Start town (West Palm analog)</text>'
  '<rect x="0" y="16" width="18" height="18" rx="3" fill="#c0392b" stroke="#2b1b1b" stroke-width="2"/><text x="28" y="30" font-size="13">Gym town (badge order)</text>'
  '<circle cx="9" cy="51" r="8" fill="#fff" stroke="#2b1b1b" stroke-width="2"/><text x="28" y="56" font-size="13">Town, no gym</text>'
  '<polygon points="9,70 17,78 9,86 1,78" fill="#fff" stroke="#7a4b23" stroke-width="2"/><text x="28" y="83" font-size="13">Dead-end area</text>'
  '<line x1="0" y1="104" x2="20" y2="104" stroke="#7a4b23" stroke-width="4" stroke-dasharray="6,4"/><text x="28" y="109" font-size="13">Gated: 14, 15 after badge 6; 17 after badge 7</text>'
  '<line x1="0" y1="132" x2="20" y2="132" stroke="#2ecc40" stroke-width="12" opacity="0.75"/><text x="28" y="137" font-size="13">Built (v0.26): Routes 1, 2, 5, 7; Palm Haven, Beacon Inlet, Grovepoint</text></g>')
a('</svg>')
open('/tmp/fl3/s.svg','w').write('\n'.join(s))
