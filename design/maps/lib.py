SOLID=set('KOMT~FSPYLWCQVptRG')  # '<' '>' are side ledges, handled like L
class Map:
    def __init__(s,W,H,c='T'):
        s.W,s.H=W,H; s.g=[[c]*W for _ in range(H)]
    def f(s,x,y,w,h,c):
        for j in range(y,y+h):
            for i in range(x,x+w): s.g[j][i]=c
    def p(s,pts,c):
        for x,y in pts: s.g[y][x]=c
    def rows(s): return [''.join(r) for r in s.g]
    def reach(s,start,blocks=()):
        # BFS with one-way ledges (hop down: from y-1 onto L moving down lands y+1)
        bl=set(blocks); seen={start}; q=[start]
        while q:
            x,y=q.pop()
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx,ny=x+dx,y+dy
                if not(0<=nx<s.W and 0<=ny<s.H): continue
                t=s.g[ny][nx]
                if t=='L':
                    if dy==1 and ny+1<s.H and s.g[ny+1][nx] not in SOLID and (nx,ny+1) not in bl:
                        n=(nx,ny+1)
                    else: continue
                elif t in '<>':
                    if dx==(1 if t=='>' else -1) and 0<=nx+dx<s.W and s.g[ny][nx+dx] not in SOLID|{'L','<','>'} and (nx+dx,ny) not in bl: n=(nx+dx,ny)
                    else: continue
                elif t in SOLID or (nx,ny) in bl: continue
                else: n=(nx,ny)
                if n not in seen: seen.add(n); q.append(n)
        return seen
    def check(s,entries,blocks=()):
        ok=True
        for a in entries:
            r=s.reach(a,blocks)
            for b in entries:
                if b not in r: print('UNREACH',a,'->',b); ok=False
        # walkable tiles not reachable from first entry
        r=s.reach(entries[0],blocks)
        lost=[(x,y) for y in range(s.H) for x in range(s.W) if s.g[y][x] not in SOLID and s.g[y][x] not in 'L<>' and (x,y) not in r and (x,y) not in blocks]
        if lost: print('unreachable tiles',len(lost),lost[:12])
        print('OK' if ok else 'FAIL')
