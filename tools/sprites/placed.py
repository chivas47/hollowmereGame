# Builds assets/sprites/placed.png: python3 tools/sprites/placed.py assets/sprites/placed.png [preview.png]
# Layout (assets/sprites/README.md): crafted objects, 16x48 frames with the object's tile in the bottom 16 rows, one
# row in the order of PLACED_SHEET.order (src/data/sprites.js). Colours are drawn in.
#
# Roadmap 300: each object is built from lit shapes (cylinders, boxes, domes) in a few shared materials of six tones,
# lit from the top left, and gets a dark outline of its own colour. No shadow: the game lays one. Its size and where its
# top is are read off the finished picture into src/data/placedSizes.js, so smoke, marks, shadows, icons and what goes
# see-through all follow a repainted object by themselves. Three places are fixed, for what the game draws over a frame:
# the incubator's nest (its egg stands on row 35, columns 6 to 9), the pot's soil (row 37) and a bomb's fuse end (11, 32).
# <kind>.lit: the same thing alight, drawn while it burns; the kind itself is out.
import json, math, sys
from PIL import Image
from artsrc import save_sheet

W, H = 16, 48
B = 45   # each object's last row; its outline is on row 46

# Each material's six tones, dark to light: cool in shade, warm in light.
R = {
'wood':['4a2c22','6b4029','8c5832','ad7440','cb9454','e6ba7c'],'dark':['2f1f1e','452c26','5e3d2e','785038','936748','b08560'],
'iron':['23262f','363c48','505966','707b88','97a3ad','c9d3d8'],'steel':['3c4350','5a6472','7f8b98','a5b1ba','cad5da','f0f6f6'],
'copper':['5a2a22','85402b','b05c34','d07f48','eaa668','fbd3a0'],'clay':['5c2e28','84442f','a85e3e','c67d54','dc9e74','f0c6a0'],
'stone':['4a474c','67636a','858086','a39e9f','c0bbb5','dedacd'],'brick':['54222a','7c3030','a04438','bf5e46','d8825e','eeab84'],
'brass':['6b4420','96642a','c08a34','e0b048','f4d274','fdf0b4'],'cream':['8a7460','b09a7c','d0bc98','e6d6b4','f4e8cc','fffaea'],
'glass':['3a5a70','5a84a0','86b0c6','aed2de','d0eaf0','f4ffff'],'slime':['1f5a3a','2f8046','4eaa50','7ccc60','aee67e','e0fab8'],
'roof':['5a2026','842e2e','ac4236','cc5e44','e48460','f4b08c'],'hon':['7a4a1c','a86c24','d09030','ecb446','f8d470','fff0b0'],
'red':['5a1a28','842630','b03a3c','d05850','e88870','f8bca0'],'coal':['17131a','241c22','36272a','4a3230','5e3e36','7a5242'],
'fire':['8a2a1c','c8481e','ee7a28','fcaa3c','ffd866','fff8c8'],'oil':['7a5210','a87814','d0a01e','ecc43a','f8e070','fffbc0'],
'purple':['3c2458','5a387e','7c54a4','a078c8','c4a0e4','e8d0fa'],'blue':['1f3a6a','2c5a94','4080bc','66a8d8','98d0ec','d4f2fa'],'leaf':['24452c','35633a','4c8446','6ca654','94c66a','c4e494']}
hx=lambda h:tuple(int(h[i:i+2],16) for i in(0,2,4))
# A frame being painted. A pixel is (material, tone 0 to 5), so relighting a part is adding to its tone.
class C:
    def __init__(s): s.p={}
    def d(s,x,y,m,t): 
        if 0<=x<W and 0<=y<H: s.p[x,y]=(m,max(0,min(5,t)))
    # a round thing standing: x0..x1 by y0..y1, narrower by bulge at its two ends
    def cyl(s,x0,x1,y0,y1,m,b=0,bulge=0):
        for y in range(y0,y1+1):
            k=(y-y0)/max(1,y1-y0); e=round(bulge*(1-math.sin(math.pi*k)))
            a,z=x0+e,x1-e; n=z-a
            for x in range(a,z+1):
                u=(x-a)/max(1,n); s.d(x,y,m,round([2.6,4.2,4.8,3.8,3.2,2.6,2,1.2][min(7,int(u*8))]+b))
    # a flat thing: top lit, right side and foot in shade
    def box(s,x0,x1,y0,y1,m,b=0,top=1):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                t=3+b
                if y<y0+top: t=5+b
                elif x==x0: t=4+b
                elif x==x1: t=1+b
                elif y==y1: t=2+b
                s.d(x,y,m,t)
    # a ball, or a dome with straight sides below cy down to y1
    def dome(s,cx,cy,rx,ry,m,y1=None,b=0,ball=False):
        for y in range(int(cy-ry),(y1 if y1 is not None else int(cy+ry))+1):
            for x in range(W):
                nx=(x-cx)/rx; ny=(y-cy)/ry if y<cy or ball else 0
                if nx*nx+ny*ny<=1:
                    nz=math.sqrt(max(0,1-nx*nx-ny*ny)); l=-.55*nx-.6*ny+.55*nz
                    s.d(x,y,m,round(1.0+4.2*max(0,l)+b))
    def h(s,x0,x1,y,m,t): [s.d(x,y,m,t) for x in range(x0,x1+1)]
    def v(s,x,y0,y1,m,t): [s.d(x,y,m,t) for y in range(y0,y1+1)]
    def sh(s,x0,x1,y0,y1,k): # relight what is there
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                if (x,y) in s.p: m,t=s.p[x,y]; s.d(x,y,m,t+k)
    def img(s):
        o=Image.new('RGBA',(W,H)); P=o.load()
        for (x,y),(m,t) in s.p.items(): P[x,y]=hx(R[m][t])+(255,)
        for x in range(W):
            for y in range(H):
                if (x,y) in s.p: continue
                for q in((x,y+1),(x+1,y),(x-1,y),(x,y-1)):
                    if q in s.p and s.p[q][0]!='blue': r,g,b=hx(R[s.p[q][0]][0]); P[x,y]=(int(r*.55+8),int(g*.5+5),int(b*.55+8),255);break
        return o
def grid(c,x0,x1,y0,y1,w,h,k=-1):   # courses of stone or brick
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            row=(y-y0)//h
            if (y-y0)%h==h-1 or (x-x0+(row%2)*(w//2))%w==w-1: c.sh(x,x,y,y,k)
def mouth(c,x0,x1,y0,y1,lit):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            if y==y0 and x in(x0,x1): continue
            c.d(x,y,'coal',0 if y<y1 else 2)
    if lit:
        mid=(x0+x1)/2
        for x in range(x0,x1+1):
            for y in range(y0+1,y1+1):
                f=(y-y0)/(y1-y0)*3.2-abs(x-mid)*.7+(1 if (x*3+y)%4==0 else 0)
                if f>.4: c.d(x,y,'fire',min(5,1+int(f*1.6)))
def furnace(lit=0):
    c=C(); c.cyl(5,10,24,31,'stone',-1); c.h(4,11,24,'stone',5); c.h(4,11,25,'stone',2)
    c.dome(7.5,36,6.9,6.5,'stone',B); grid(c,1,14,30,B,5,4); c.h(1,14,B,'stone',1)
    c.box(3,12,35,36,'iron',0,1); mouth(c,4,11,37,43,lit); c.h(3,12,44,'iron',3); return c
def kiln(lit=0):
    c=C(); c.cyl(6,9,23,28,'brick',0); c.h(5,10,23,'stone',4)
    c.dome(7.5,38,6.9,11,'brick',B); grid(c,1,14,27,B,4,3); c.h(1,14,B,'stone',2); c.h(1,14,44,'stone',4)
    for x,y in((4,37),(5,36),(6,35),(7,35),(8,35),(9,35),(10,36),(11,37)): c.d(x,y,'stone',4)
    mouth(c,5,10,36,43,lit); return c
def smoker(lit=0):
    c=C(); c.cyl(10,12,17,30,'iron',0); c.h(9,13,17,'iron',4); c.h(9,13,18,'iron',1)
    c.cyl(2,13,29,42,'iron',0); c.h(2,13,28,'iron',4); c.h(3,12,27,'iron',3)
    for y in(31,36): c.h(2,13,y,'copper',3); c.d(4,y,'copper',5); c.d(12,y,'copper',1)
    mouth(c,5,10,38,41,lit); c.box(5,7,33,33,'brass'); 
    for x in(3,12): c.v(x,43,B,'iron',2)
    return c
def barrel():
    c=C(); c.cyl(1,14,25,B,'wood',0,2)
    for x in(4,7,10,12): c.sh(x,x,27,B,-1)
    for x in range(3,13): c.d(x,25,'wood',4 if x<10 else 3)
    c.h(4,11,24,'wood',2); c.sh(5,10,25,25,-1)
    for y in(28,29,41,42):
        for x in range(W):
            if (x,y) in c.p: c.d(x,y,'iron',[3,4,5,4,3,3,2,1][min(7,max(0,(x-1)*8//14))]-(y in(29,42)))
    c.box(6,9,35,36,'brass'); c.v(7,37,39,'brass',4); c.v(8,37,38,'brass',2); c.h(5,10,34,'brass',3); return c
def crock():
    c=C(); c.dome(7.5,37,6.9,7,'clay',39)
    for i,y in enumerate(range(40,B+1)): c.cyl(1+(i+1)//2,14-(i+1)//2,y,y,'clay',-(i>3))
    c.cyl(4,11,30,32,'clay',0); c.dome(7.5,29,5.4,4.2,'cream',30); c.h(3,12,30,'red',3); c.d(12,31,'red',2); c.d(13,32,'red',3); c.d(4,30,'red',5)
    for x in(4,7,10): c.d(x,31,'cream',4)
    c.h(2,13,37,'cream',4); c.h(2,13,39,'cream',3)
    for x in range(2,14,3): c.d(x,38,'blue',2); c.d(x+1,38,'blue',3)
    return c
def churn():
    c=C(); c.cyl(7,8,15,27,'wood',0); c.box(5,10,15,16,'wood',1)
    for i,y in enumerate(range(28,B+1)): e=2-(i*2)//17; c.cyl(2+e,13-e,y,y,'wood')
    for x in(5,8,11): c.sh(x,x,30,B,-1)
    c.h(3,12,27,'wood',5); c.h(3,12,28,'wood',3)
    for y in(31,32,42,43): 
        for x in range(1,15):
            if (x,y) in c.p: c.d(x,y,'copper',c.p[x,y][1]-(y%2==0)*0+(0 if y in(31,42) else -1))
    c.d(9,26,'cream',5); c.d(10,27,'cream',5); c.d(10,28,'cream',4); return c
def vat():
    c=C(); c.box(1,14,42,B,'wood'); c.box(1,2,21,41,'wood'); c.box(13,14,21,41,'wood',-1); c.box(1,14,20,23,'wood',0,1)
    c.cyl(7,8,15,30,'steel'); 
    for y in range(24,30,2): c.h(7,8,y,'steel',1)
    c.box(4,11,14,15,'iron',1); c.box(3,12,30,32,'dark',1)
    for y in range(33,42): c.cyl(3,12,y,y,'hon',1 if y==33 else 0)
    c.h(3,12,33,'hon',5); c.h(3,12,37,'red',2)
    for q in((5,35),(9,36),(6,39),(10,40)): c.d(*q,'hon',1)
    c.d(4,43,'cream',5);c.d(5,43,'cream',4); return c
def eggpress():
    c=C(); c.box(1,14,42,B,'iron'); c.cyl(3,12,40,41,'brass'); c.box(1,2,20,41,'iron',1); c.box(13,14,20,41,'iron',-1); c.box(1,14,18,21,'iron')
    c.cyl(7,8,12,27,'steel'); c.h(3,12,12,'copper',4); c.d(3,11,'red',4); c.d(12,11,'red',2); c.d(3,12,'red',3);c.d(12,12,'red',2)
    for y in(23,25): c.h(7,8,y,'steel',1)
    c.box(4,11,27,28,'copper',0)
    c.dome(7.5,36,4,6.5,'cream',36); c.dome(7.5,36,4,6.5,'cream',36)
    for i,y in enumerate((37,38,39)): c.cyl(4+i//2,11-i//2,y,y,'cream',-1-(i>1)); 
    c.h(4,11,39,'brass',4); return c
def oilpress():
    c=C(); c.box(1,14,43,B,'dark',1); c.cyl(7,8,14,26,'steel'); c.box(2,13,14,15,'wood',1)
    for y in(18,20,22,24): c.h(7,8,y,'steel',1)
    c.box(3,12,25,27,'wood',0)
    c.cyl(2,13,28,40,'wood',0)
    for x in(4,6,9,11): c.v(x,28,40,'dark',0)
    for y in(30,38): c.cyl(2,13,y,y,'iron',1)
    c.box(1,14,41,42,'stone',0); c.d(7,41,'oil',4);c.d(8,41,'oil',3); c.v(8,42,42,'oil',5)
    c.box(6,10,42,B,'glass',0); 
    for y in(43,44,45): c.cyl(6,10,y,y,'oil',1)
    return c
def slimepress():
    c=C(); c.cyl(7,8,15,22,'steel'); c.box(4,11,14,15,'red',0); c.dome(7.5,26,6.5,5,'copper',27); c.h(1,14,27,'copper',2)
    c.cyl(2,13,28,41,'glass',0)
    for y in range(32,42): c.cyl(3,12,y,y,'slime',1 if y==32 else 0)
    c.h(4,8,31,'slime',4); c.d(5,34,'slime',5);c.d(6,34,'slime',5);c.d(9,37,'slime',5);c.d(5,39,'slime',4)
    c.d(5,36,'coal',0);c.d(9,35,'coal',0); c.v(3,29,39,'glass',5)
    c.box(1,14,42,B,'copper'); 
    for x in(3,8,12): c.d(x,44,'copper',5)
    return c
def loom():
    c=C(); c.box(1,2,17,B,'wood',1); c.box(13,14,17,B,'wood',-1); c.box(1,14,18,20,'wood'); c.box(1,14,40,42,'wood')
    for x in range(3,13): c.v(x,21,30,'cream',5 if x%2 else 1)
    c.box(3,12,29,30,'dark',1)
    for y in range(31,40):
        for x in range(3,13):
            k=(abs(x-7.5)+y)%6; c.d(x,y,'red' if k<3.6 else 'hon',4 if k<1.6 else 3)
    c.v(12,31,39,'red',1); c.box(0,15,17,17,'wood',1); return c
def beebox():
    c=C(); 
    for x in(2,3,12,13): c.v(x,43,B,'dark',2)
    c.box(2,13,34,42,'hon'); c.box(2,13,24,33,'hon')
    for y in(28,33,38): c.sh(2,13,y,y,-2)
    c.box(1,14,20,23,'wood',0,2); c.h(6,9,40,'coal',0); c.h(5,10,41,'wood',5); c.box(6,9,26,26,'dark'); c.box(6,9,35,35,'dark'); return c
def rod():
    c=C(); c.box(2,13,42,B,'stone',0,1); c.box(4,11,38,41,'stone',0,1); c.cyl(7,8,12,37,'copper',0); c.v(7,6,12,'copper',5); c.v(7,3,6,'brass',5); c.v(8,8,12,'copper',2)
    c.dome(7.5,14,3,3,'brass',16)
    for y in(12+4,): c.h(5,10,17,'copper',2)
    for y in(26,29,32): c.dome(7.5,y,3.4,1.2,'glass',y+1)
    c.box(5,10,35,37,'iron'); c.d(11,39,'copper',4);c.v(12,39,44,'copper',2); return c
def vane():
    c=C(); c.box(3,12,42,B,'stone',0,1); c.cyl(7,8,22,41,'iron',0); c.box(5,10,39,41,'iron'); 
    c.h(1,14,28,'iron',4); c.h(1,14,29,'iron',1); c.d(0,28,'brass',4);c.d(15,28,'brass',3);c.d(0,29,'brass',2);c.d(15,29,'brass',2); c.dome(7.5,25,2.5,2,'brass',26)
    # heron, facing right
    pts='''
.........33.....
........3453....
........54.4433.
........54......
........45......
.........54.....
..12.....45.....
.12334445554....
122333444443....
.1122333332.....
...1111221......
......3..3......
......3..3......
......2..2......'''.strip('\n').split('\n')
    for j,r in enumerate(pts):
        for i,ch in enumerate(r):
            if ch!='.': c.d(i,8+j,'steel' if j<11 else 'iron',int(ch))
    c.d(12,10,'brass',4);c.d(13,10,'brass',3);c.d(14,10,'brass',2);c.d(11,10,'brass',4);c.d(10,9,'coal',0);c.d(7,7,'iron',3);c.d(8,8,'iron',3); return c
def silo():
    c=C(); c.cyl(1,14,14,B,'stone',0)
    for y in range(18,B,5): c.cyl(1,14,y,y,'iron',0)
    grid(c,1,14,14,B,7,5,-1)
    c.dome(7.5,14,7.4,10,'roof',14); c.h(0,15,14,'roof',1); c.h(1,9,13,'roof',4)
    for x in(4,8,12): c.sh(x,x,7,12,-1)
    c.cyl(7,8,1,4,'brass',0)
    for y in range(20,38,3): c.h(10,12,y,'iron',4)
    c.v(10,18,38,'iron',1); c.v(12,18,38,'iron',1)
    c.box(4,8,38,B,'wood'); c.sh(6,6,39,B,-1); c.d(8,41,'brass',5); c.box(3,6,24,27,'coal'); c.h(3,6,27,'hon',4); c.d(4,26,'hon',5);c.d(5,26,'hon',3); return c
def sprinkler(m,k):   # k: 0 to 2, better and better
    c=C(); c.box(3-k//2,12+k//2,43,B,'stone',0,1); c.cyl(5,10,41,42,'iron',0); c.cyl(7,8,37,40,m,0)
    c.dome(7.5,35,3.4,3.2,m,b=0,ball=True);
    for s,x in((-1,4),(1,11)):   # an arm each side, its nozzle, and water off its tip
        c.d(x,35,m,3); c.d(x+s,35,m,4 if s<0 else 2); c.d(x+2*s,35,'brass',5 if s<0 else 3); c.d(x+2*s,34,'brass',4 if s<0 else 2)
        c.p[x+3*s,32]=('blue',5); c.p[x+4*s,33]=('blue',4); c.p[x+4*s,35]=('blue',4); c.p[x+4*s,38]=('blue',3)
        if k: c.d(x-s,31,'brass',4 if s<0 else 2); c.d(x-s,32,m,3); c.p[x,29]=('blue',5); c.p[x+s,28]=('blue',4)
    if k: c.h(4,11,40,'brass',4); c.h(5,10,41,'brass',2)
    if k>1: c.dome(7.5,31,2.2,3.2,'purple',31); c.d(7,29,'purple',5); c.h(5,10,32,'brass',4)
    return c
def chest(big=0):
    c=C(); t=26 if big else 30; m='wood'
    c.box(1,14,t+7,B,m); 
    for y in range(t,t+7): c.h(1,14,y,m,[4,5,5,4,3,3,2][y-t])
    c.d(1,t,m,3); del c.p[1,t]; del c.p[14,t]
    c.h(1,14,t+7,'dark',0)
    for y in range(t+11,B,4): c.sh(2,13,y,y,-1)
    for x in((2,3,12,13) if big else (3,12)):
        for y in range(t,B+1): c.d(x,y,'steel' if big else 'iron',[4,5,5,4,3,2,2][min(6,y-t)] if y<t+7 else 3-(x>8))
    c.box(6,9,t+6,t+10,'brass'); c.d(7,t+8,'coal',0);c.d(7,t+9,'coal',0); return c
def lantern(lit=0):
    c=C(); c.box(4,11,43,B,'iron',0,1); c.box(6,9,40,42,'iron'); c.cyl(7,8,27,39,'iron',0); c.box(5,10,26,27,'iron'); 
    for y in range(16,26):
        for x in range(4,12): c.d(x,y,'fire' if lit else 'glass',(5 if abs(x-7.5)<1.6 and 18<y<25 else 4) if lit else (4 if x<7 and y<21 else 2 if x>9 else 3))
    if not lit: c.v(7,21,24,'cream',4); c.v(8,21,24,'cream',2); c.d(7,20,'coal',0)
    c.v(4,16,25,'iron',3); c.v(11,16,25,'iron',1); c.h(3,12,15,'iron',4); c.h(4,11,14,'iron',3); c.h(5,10,13,'iron',3); c.h(6,9,12,'iron',2); c.d(7,10,'iron',3);c.d(8,10,'iron',3);c.h(7,8,11,'iron',1); return c
def pic(c,x,y,rows,key):   # a small picture in letters: key[letter] = (material, tone)
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch in key: c.d(x+i,y+j,*key[ch])
def bomb(m):
    c=C(); c.dome(7.5,40,5.9,5.6,'coal',b=-1,ball=True); c.d(5,37,'iron',4); c.d(6,36,'iron',4); c.d(5,38,'iron',3); c.d(6,37,'iron',5)
    for x in range(2,14):
        for y in(41,42):
            if (x,y) in c.p: c.d(x,y,m,(4 if x<6 else 3 if x<11 else 2)-(y==42))
    c.box(6,9,33,34,'iron'); c.d(9,32,'wood',3); c.d(10,31,'wood',4); c.d(11,32,'wood',3); return c
def sign():
    c=C(); c.box(7,8,35,B,'dark',1,0); c.box(0,15,22,34,'wood',0,1); 
    for y in(26,30): c.h(1,14,y,'wood',1); c.h(1,14,y+1,'wood',4)
    for x0,x1,y in((3,9,24),(11,12,24),(3,5,28),(7,12,28),(3,10,32)): c.h(x0,x1,y,'dark',0)
    for x,y in((1,24),(14,24),(1,32),(14,32)): c.d(x,y,'iron',4)
    for x,y,k in((4,45,3),(5,44,4),(5,45,2),(10,44,4),(10,45,3),(11,45,2),(6,45,3),(9,45,3)): c.d(x,y,'leaf',k)
    return c
def computer():
    c=C(); c.box(2,13,38,B,'wood',0,1); c.sh(3,12,42,42,-1); c.box(6,9,43,43,'brass')
    c.box(1,14,20,35,'iron',1,1); 
    for y in range(22,34):
        for x in range(3,13): c.d(x,y,'leaf',0)
    for x0,x1,y in((4,9,23),(4,7,25),(4,11,27),(4,6,29),(4,8,31)): c.h(x0,x1,y,'slime',4)
    c.d(10,31,'slime',5); c.v(12,22,33,'leaf',1); c.h(3,6,22,'leaf',2)
    c.box(1,14,36,37,'iron',0); 
    for x in range(3,11,2): c.d(x,36,'cream',4)
    c.d(12,36,'red',4); c.v(11,15,19,'iron',3); c.v(4,17,19,'iron',3); c.d(11,14,'red',4); c.d(4,16,'brass',5); return c
def minibin():
    c=C(); c.box(2,13,34,B,'wood'); 
    for x in(5,8,11): c.v(x,36,B,'wood',1)
    for y in range(28,34): c.h(0 if y>30 else 1,15 if y>30 else 14,y,'leaf',[4,4,3,3,2,1][y-28])
    c.h(1,14,28,'leaf',5); c.box(0,15,33,33,'dark',1); c.box(2,3,34,B,'iron',0); c.box(12,13,34,B,'iron',-1)
    c.dome(7.5,40,2.6,2.6,'brass'); c.d(7,40,'brass',0); c.d(8,40,'brass',0); return c
def copier():
    c=C(); c.box(1,14,41,B,'stone'); c.h(1,14,43,'stone',1); c.cyl(3,12,38,40,'brass'); c.cyl(2,13,20,37,'glass',-1)
    for y in range(22,38): 
        for x in(2,3): c.d(x,y,'glass',4)
    pic(c,4,23,['...55...','..5443..','.554432.','.554332.','.554332.','.544322.','.544322.','..4332..','..4322..','..4322..','...32...','...32...','........'],{k:('purple',int(k)) for k in '12345'})
    c.h(5,10,37,'purple',1); c.cyl(3,12,18,20,'brass'); c.cyl(5,10,16,17,'iron'); c.d(7,14,'purple',5); c.d(8,15,'purple',3); c.d(7,15,'purple',4); return c
def dryer():
    c=C(); c.box(1,2,17,B,'wood',1); c.box(13,14,17,B,'wood',-1); c.box(0,15,16,18,'wood',0); 
    for y in(26,35,42): c.h(3,12,y,'wood',4); c.h(3,12,y+1,'wood',1)
    f=[('red',19),('hon',19),('purple',19),('hon',28),('purple',28),('red',28)]
    for i,(m,y) in enumerate(f):
        x=3+(i%3)*3+(i%3>1); c.d(x+1,y,'leaf',2); c.v(x,y+2,y+4,m,4); c.v(x+1,y+1,y+5,m,3); c.v(x+2,y+2,y+4,m,2); c.d(x,y+2,m,5)
    for x in range(3,13): 
        k=(x*5)%7
        if k!=3: c.d(x,41,'leaf' if k<3 else 'cream',3+k%2); c.d(x,40,'leaf' if k<3 else 'cream',4) if k%2 else None
    return c
def shroom(c,x,y,w):   # a cap w wide, its stem under it
    for j in range(2): c.d(x+w//2,y+w//2+j,'cream',4); c.d(x+w//2+1,y+w//2+j,'cream',2)
    h=w//2
    for j in range(h):
        e=max(0,h-1-j)//(1 if w<6 else 1); c.h(x+min(e,w//2-1),x+w-min(e,w//2-1),y+j,'clay',4-(j>h//2)); c.d(x+w-min(e,w//2-1),y+j,'clay',1); c.d(x+min(e,w//2-1),y+j,'clay',4)
    c.d(x+w//2-(w>4),y+(h>1),'cream',5)
def mushlog():
    c=C()
    for y in range(35,45): c.h(1,14,y,'wood',[4,4,3,3,3,2,2,1,1,0][y-35])
    for x,y in((8,37),(9,37),(12,39),(13,39),(7,41),(8,41),(11,42),(10,36)): c.d(x,y,'wood',1)
    for x,y in((9,35),(10,35),(11,35),(12,35),(11,36),(13,35)): c.d(x,y,'leaf',4 if y==35 else 3)
    for x in range(0,6):
        for y in range(35,45):
            d=((x-2.5)/3)**2+((y-39.5)/5)**2
            if d<=1.05: c.d(x,y,'wood',5 if d<.12 else 3 if d<.35 else 4 if d<.75 else 1)
    c.box(2,4,45,45,'dark'); c.box(11,13,45,45,'dark')
    shroom(c,2,28,6); shroom(c,10,30,4); shroom(c,7,33,3); return c
def incubator():
    c=C(); c.box(1,14,38,B,'wood',0,1); c.sh(2,13,42,42,-1); c.box(3,8,40,43,'dark'); c.d(8,41,'brass',5); c.box(11,12,41,42,'coal'); c.d(11,41,'red',2)
    c.dome(7.5,28,6.4,8,'glass',36,-1)
    for y in range(24,36): c.d(2,y,'glass',5) if y%5 else None
    c.d(4,23,'glass',5); c.d(5,22,'glass',5); c.d(3,25,'glass',5); c.v(12,29,35,'glass',1)
    for x in range(3,13): c.d(x,35,'hon',4 if x%3 else 5); c.d(x,36,'hon',3 if x%2 else 2)
    c.d(3,34,'hon',4); c.d(12,34,'hon',2); c.d(4,34,'hon',3); c.d(11,34,'hon',3)
    c.cyl(1,14,37,37,'brass'); c.cyl(6,9,18,19,'brass'); c.d(7,17,'brass',4); c.d(8,17,'brass',2); return c
def seedmaker():
    c=C(); 
    for i,y in enumerate(range(18,26)): c.cyl(1+i//2,14-i//2,y,y,'copper',0)
    c.h(1,14,18,'copper',5); c.h(2,13,19,'copper',1)
    for x,y in((4,17),(7,16),(8,17),(11,17),(6,17),(9,16)): c.d(x,y,'hon',4 if x%2 else 5)
    c.box(2,13,26,42,'wood'); c.sh(3,12,34,34,-1); c.box(2,3,43,B,'dark',1); c.box(12,13,43,B,'dark',0)
    c.dome(6.5,30,3,3,'brass'); c.d(6,30,'dark',0);c.d(7,30,'dark',0)
    for x,y in((6,26),(7,26),(3,29),(3,31),(10,29),(10,31),(6,34),(7,34)): c.d(x,y,'brass',3)
    c.box(4,11,37,41,'dark'); c.h(5,10,38,'coal',0)
    for x in range(5,11): c.d(x,39,'hon',5 if x%2 else 3); c.d(x,40,'hon',3 if x%2 else 4)
    c.h(13,14,29,'iron',4); c.v(15,25,29,'iron',3); c.d(15,24,'red',4); return c
def pot():
    c=C()
    for i,y in enumerate(range(39,B+1)): c.cyl(2+i//3,13-i//3,y,y,'clay',0)
    c.cyl(1,14,36,38,'clay',0); c.h(1,14,36,'clay',5); c.h(1,14,39,'clay',1); c.h(3,12,37,'dark',1); c.h(4,11,37,'dark',0)
    for x in range(4,12,2): c.d(x,42,'cream',4); c.d(x+1,41,'cream',4)
    return c
def owl():
    c=C(); c.box(1,14,42,B,'stone',0,1); c.dome(7.5,33,6.4,7,'stone',41); c.dome(7.5,25,6,6,'stone',29)
    for x in(2,3,12,13): c.d(x,19,'stone',4 if x<8 else 2); c.d(x,20,'stone',4 if x<8 else 2); c.d(x,21,'stone',3)
    c.d(2,18,'stone',4); c.d(13,18,'stone',2); c.h(5,10,20,'stone',2)
    for x0 in(3,8):
        for x in range(x0,x0+5):
            for y in range(23,28):
                if (x in(x0,x0+4)) and y in(23,27): continue
                c.d(x,y,'stone',5 if x0<8 else 4)
        c.box(x0+1,x0+3,24,26,'hon'); c.d(x0+2,25,'coal',0); c.d(x0+2,24,'coal',0)
    c.d(7,27,'brass',4); c.d(8,27,'brass',3); c.d(7,28,'brass',3); c.d(8,28,'brass',1)
    for y in(31,33,35,37):
        for x in range(5+(y//2)%2,11,2): c.d(x,y,'stone',1); c.d(x,y-1,'stone',5)
    c.v(3,31,38,'stone',1); c.v(12,31,38,'stone',0)
    for x in(5,6,9,10): c.d(x,41,'brass',3)
    for x,y in((1,42),(2,42),(2,43),(10,44),(11,44),(12,45)): c.d(x,y,'leaf',3)
    return c
def figure():
    c=C(); c.box(2,13,43,B,'stone',-1,1); c.dome(7.5,32,5,8,'steel',42,-1); c.dome(7.5,22,4.2,5.4,'steel',26,-1); c.cyl(5,10,26,28,'steel',-2)
    for x in(5,6,9,10): c.d(x,23,'coal',0)
    c.d(5,22,'steel',5); c.d(6,22,'steel',4); c.h(9,10,22,'steel',3); c.v(7,23,25,'steel',4); c.v(8,23,25,'steel',1)
    c.v(4,31,36,'steel',0); c.v(11,31,36,'steel',0); c.h(4,6,37,'steel',4); c.h(9,11,37,'steel',2); c.h(4,11,38,'steel',0)
    c.dome(7.5,33.5,2,2,'purple'); c.d(7,33,'purple',5); c.d(7,32,'purple',5); c.v(7,40,42,'steel',0)
    for x,y in((3,30),(4,29),(4,30),(10,41),(11,41),(11,40),(3,43),(4,43)): c.d(x,y,'leaf',4 if x<8 else 2)
    return c
def paper(lit=0):
    c=C(); c.box(4,11,43,B,'dark',1,1); c.cyl(7,8,29,42,'dark',1); c.box(5,10,28,28,'red')
    c.dome(7.5,20,6.2,7,'cream',20); 
    for i,y in enumerate(range(21,28)): e=round(6.2*math.sqrt(1-(i/7.6)**2)); c.cyl(8-e,7+e,y,y,'cream',0)
    if lit:
        for (x,y),(m,v) in list(c.p.items()):
            if m=='cream': d=abs(x-7.5)/6+abs(y-21)/8; c.p[x,y]=('fire',5 if d<.55 else 4 if d<1.05 else 3)
    else:
        for y in(17,20,23,26): c.sh(1,14,y,y,-1)
    if lit:
        for y in(17,20,23,26):
            for x in range(16):
                if c.p.get((x,y),('',0))[0]=='fire': c.sh(x,x,y,y,-1)
    pic(c,6,19,['.3..','3223','.33.','.3.3'],{'3':('red',3),'2':('red',4)})
    c.box(4,11,13,14,'red'); c.box(6,9,12,12,'dark',1); c.v(7,9,11,'dark',3); c.d(8,9,'dark',2); return c
def skep():
    c=C(); c.box(1,14,41,42,'wood',0,1); c.box(2,3,43,B,'dark',1); c.box(12,13,43,B,'dark'); c.dome(7.5,34,6.4,9.6,'hon',40)
    for y in range(26,41,3): c.sh(1,14,y,y,-2); c.sh(1,14,y+1,y+1,0)
    for y in range(25,41):
        for x in range(1,15):
            if (x+y*2)%5==0: c.sh(x,x,y,y,-1)
    c.box(6,9,36,40,'coal',-3,0); c.d(6,36,'hon',1); c.d(9,36,'hon',1); c.h(5,10,35,'wood',4); c.d(5,36,'wood',3); c.d(10,36,'wood',2); c.d(7,23,'hon',4); c.d(8,23,'hon',2); return c
def bench():
    c=C(); 
    for x in(1,13): c.box(x,x+1,27,B,'dark',1 if x<8 else 0,0)
    c.box(0,15,27,30,'wood',0,1); c.box(0,15,32,34,'wood',0,1); c.box(0,15,37,39,'wood',1,1); c.h(0,15,40,'wood',1); c.h(3,12,43,'dark',2)
    for x,y in((4,28),(5,28),(10,33),(11,33),(6,38),(7,38),(12,38)): c.sh(x,x,y,y,-1)
    pic(c,6,28,['4..4','.44.'],{'4':('dark',1)}); return c
def frame_(c,y0,y1):
    c.box(0,15,y0,y1,'wood',0,1); c.h(1,14,y1-1,'wood',1)
    c.d(0,y0,'brass',4); c.d(15,y0,'brass',3); c.d(0,y1,'brass',3); c.d(15,y1,'brass',2)
def easel(c,y):
    c.v(2,y,B,'dark',3); c.v(3,y,42,'dark',2); c.v(13,y,B,'dark',2); c.v(12,y,42,'dark',1); c.box(1,14,y,y+1,'wood',1,1)
def surveymap():
    c=C(); easel(c,37); frame_(c,18,36)
    pic(c,2,20,['444444444444','432224444434','422122444444','422222233444','443222332444','bb4433324444','bbb44442244x','bbbb442122x4','bbbbb442x244','bbb44444x444','4b444xx44c44','444x4444ccc4','44x444444c44','344444444443'],
        {'4':('cream',4),'3':('cream',2),'2':('leaf',4),'1':('leaf',2),'b':('blue',3),'x':('red',2),'c':('dark',2)}); return c
def stilllife():
    c=C(); c.v(7,14,18,'dark',3); c.v(8,14,18,'dark',1); easel(c,36); frame_(c,18,35)
    pic(c,2,20,['222233333333','222333333333','223333g33333','2333r3gyy333','333rrrgyyypp','33rRrrOyypPp','33rrrrOOopp3','bBBBBBBBBBBb','4bBbbbbbbbb4','44bbBbbbbb44','555bbbbbb555','444455554444','444444444444'],
        {'2':('blue',2),'3':('glass',2),'r':('red',3),'R':('red',5),'g':('leaf',2),'y':('brass',4),'O':('copper',4),'o':('copper',2),'p':('purple',2),'P':('purple',4),'b':('blue',1),'B':('blue',4),'4':('wood',4),'5':('cream',3)}); return c
def boat():
    c=C(); c.box(3,12,43,B,'dark',1,1); c.v(5,40,42,'dark',2); c.v(10,40,42,'dark',1); c.d(6,44,'brass',4);c.d(7,44,'brass',5);c.d(8,44,'brass',4);c.d(9,44,'brass',3)
    for i,y in enumerate(range(34,41)): c.h(0+[0,0,1,1,2,3,4][i],15-[0,0,1,1,2,3,5][i],y,'cream' if i==2 else 'blue' if i<4 else 'red',[4,2,4,2,3,2,1][i])
    c.h(0,15,34,'wood',4); c.v(8,12,33,'wood',3); c.v(7,12,13,'wood',2)
    for y in range(15,33): 
        w=(y-14)//3+1; c.h(9,9+min(w,6),y,'cream',5 if y<24 else 4); c.d(9+min(w,6),y,'cream',2)
    for y in range(18,33):
        w=(y-17)//3+1; c.h(6-min(w,5),6,y,'cream',4); c.d(6,y,'cream',2); c.d(6-min(w,5),y,'cream',5)
    c.h(9,13,27,'red',3); c.h(9,14,28,'red',2); c.h(9,12,12,'red',4); c.h(9,11,13,'red',2); return c
def recycler():
    c=C(); 
    for i,y in enumerate(range(20,27)): c.cyl(1+i//3,14-i//3,y,y,'iron',1)
    c.h(1,14,20,'steel',5); c.h(2,13,21,'iron',0)
    for x,y,m,k in((3,19,'leaf',4),(4,18,'leaf',5),(4,19,'leaf',3),(6,17,'cream',5),(7,17,'cream',4),(6,18,'cream',4),(7,18,'cream',2),(6,19,'cream',3),(7,19,'cream',2),(9,19,'copper',4),(10,18,'copper',5),(10,19,'copper',3),(11,19,'copper',2),(12,19,'glass',4)): c.d(x,y,m,k)
    c.box(1,14,27,42,'steel',-1); c.box(2,4,43,B,'iron'); c.box(11,13,43,B,'iron',-1)
    pic(c,3,29,['...44.....','..4..43...','.4....3...','.4...333..','.....33...','..4....3..','.444...3..','4444...2..','.33...22..','..3332....'],{'4':('slime',4),'3':('slime',3),'2':('slime',1)})
    c.box(12,13,29,31,'red'); c.box(3,12,40,41,'coal',-1,0); 
    for x in(1,14): 
        for y in(28,41): c.d(x,y,'brass',4)
    return c

ART = {
    'emberbomb': bomb('red'), 'blastbomb': bomb('steel'), 'greatbomb': bomb('purple'), 'slimepress': slimepress(), 'chest': chest(), 'bigchest': chest(1),
    'sign': sign(), 'farmcomputer': computer(), 'minibin': minibin(), 'sprinkler': sprinkler('copper', 0), 'sprinkler2': sprinkler('steel', 1), 'sprinkler3': sprinkler('steel', 2),
    'crock': crock(), 'churn': churn(), 'vat': vat(), 'brewbarrel': barrel(), 'eggpress': eggpress(), 'loom': loom(), 'oilpress': oilpress(), 'beebox': beebox(),
    'gemcopier': copier(), 'dryer': dryer(), 'mushroomlog': mushlog(), 'incubator': incubator(), 'silo': silo(), 'smoker': smoker(), 'furnace': furnace(), 'kiln': kiln(),
    'lightningrod': rod(), 'lantern': lantern(), 'seedmaker': seedmaker(), 'gardenpot': pot(), 'stoneowl': owl(), 'oddfigure': figure(), 'paperlantern': paper(),
    'skep': skep(), 'bench': bench(), 'weathervane': vane(), 'surveymap': surveymap(), 'stilllife': stilllife(), 'modelboat': boat(), 'recycler': recycler(),
    'lantern.lit': lantern(1), 'paperlantern.lit': paper(1), 'furnace.lit': furnace(1), 'kiln.lit': kiln(1), 'smoker.lit': smoker(1),
}
ORDER = list(ART)   # PLACED_SHEET.order (src/data/sprites.js) is the same list

def build(path, preview=None):
    img = Image.new('RGBA', (W * len(ORDER), H))
    for n, c in enumerate(ART.values()): img.paste(c.img(), (n * W, 0))
    save_sheet(img, path)
    if preview:
        out = Image.new('RGBA', ((W + 4) * 12, (H + 2) * -(-len(ORDER) // 12)), (112, 160, 84, 255))
        for i in range(len(ORDER)): out.alpha_composite(img.crop((i * W, 0, i * W + W, H)), ((i % 12) * (W + 4) + 2, (i // 12) * (H + 2)))
        out.resize((out.width * 8, out.height * 8), Image.NEAREST).save(preview)

def sizes(js='src/data/placedSizes.js', path='assets/sprites/placed.png'):
    """how big each thing on the sheet stands, read off the picture (so one painted by hand counts too): [px across where it meets the ground, px tall, the column of its top]"""
    img, out = Image.open(path).convert('RGBA').getchannel('A').point(lambda v: 255 if v >= 128 else 0), {}
    for n, kind in enumerate(ORDER):
        x0, y0, x1, y1 = img.crop((n * W, 0, n * W + W, H)).getbbox(); foot = img.crop((n * W, y1 - 4, n * W + W, y1)).getbbox()
        top = img.crop((n * W, y0, n * W + W, y0 + 2)).getbbox()
        out[kind] = [foot[2] - foot[0], y1 - y0, (top[0] + top[2]) // 2]
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/placed.py from assets/sprites/placed.png (do not edit by hand; build_art.py keeps it in step):\n')
        f.write('// how big each placed object stands, [px across where it meets the ground, px tall, the column of its top].\n')
        f.write('export const PLACED_SIZES = ' + json.dumps(out) + ';\n')

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/placed.png', sys.argv[2] if len(sys.argv) > 2 else None)
    sizes()
