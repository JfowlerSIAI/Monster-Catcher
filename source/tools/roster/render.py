import sys
from PIL import Image
sys.path.insert(0,'/home/user/roster')
def rows(s): return [r for r in s.strip('\n').split('\n')]
def full(half): return [r + r[::-1] for r in half]
def img(half, pal, scale=4):
    im = Image.new('RGBA', (16, 16), (240,240,230,255))
    for y, r in enumerate(full(half)):
        for x, c in enumerate(r):
            if c != '.': im.putpixel((x, y), tuple(int(pal[c][i:i+2], 16) for i in (1,3,5)) + (255,))
    return im.resize((16*scale, 16*scale), Image.NEAREST)
def sheet(items, path, cols=10, scale=4):
    W = cols; H = (len(items)+cols-1)//cols
    out = Image.new('RGBA', (W*(16*scale+4), H*(16*scale+4)), (255,255,255,255))
    for i,(half,pal) in enumerate(items):
        out.paste(img(half,pal,scale), ((i%cols)*(16*scale+4), (i//cols)*(16*scale+4)))
    out.save(path)
if __name__ == '__main__':
    from plans import P
    pal = {'k':'#202020','A':'#58a0d0','a':'#a8d8f0','B':'#e07040','w':'#ffffff'}
    for k,v in P.items(): assert all(len(r)==8 for r in rows(v)) and len(rows(v))==16, (k,[len(r) for r in rows(v)])
    sheet([(rows(v),pal) for v in P.values()], '/home/user/roster/plans.png', cols=8, scale=5)
    print(list(P))
