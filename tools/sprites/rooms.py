# Builds a room's shell (roadmap 332): python3 tools/sprites/rooms.py assets/sprites [preview.png]
#   wallpapers.png  64 x 48 a wallpaper: a wall two tiles high (rows 0 to 31), then one a tile high (32 to 47), skirting and all
#   floors.png      64 x 64 a floor
#   beams.png       the walls' timber (BEAMS_SHEET in src/data/sprites.js says what is where)
# Side by side in catalogue order (WALLPAPERS and FLOORS in src/data/furniture.js, read from there, so a new one with a
# known pattern is drawn by running this again). Each repeats edge to edge. Paint over them: a painted sheet is kept,
# and only what the catalogue has gained since is drawn beside it.
import os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import save_sheet
from farm_rooms import noise, smooth

def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def mix(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def lit(c,k): return mix(c,(255,246,220),k) if k>0 else mix(c,(38,20,28),-k)
def sw(name):
    s=open('src/data/furniture.js').read(); b=s[s.index(f'export const {name} = ['):]; b=b[:b.index('].map(')]
    return re.findall(r"\['([^']+)', '(#[0-9a-f]{6})', '(#[0-9a-f]{6})', '(\w+)'\]",b)
W=64
def nz(x,y,s=0): return noise(x%W,y,s)
RAIL=[hx(c) for c in('#c49a66','#9c7144','#6e4a2c','#452d1f')]
def paper(name,B,A,pat,x,y):   # the paper itself, 64 px before it repeats
    if pat=='plain':
        k=nz(x,y,1); c=lit(B,.10) if k>.95 else lit(B,-.07) if k<.05 else B
        return lit(c,-.05) if nz(x//5,y//2,2)>.86 else c
    if pat=='stripe':
        q=x%16; return lit(A,-.12) if q==9 else A if 4<=q<9 else lit(B,.22) if q==0 else (A if q==12 else B)
    if pat=='dots':
        for cx,cy in((4,5),(12,13)):
            dx,dy=(x-cx+8)%16-8,(y-cy+8)%16-8; d=abs(dx)+abs(dy)
            if d==0:return lit(A,.45)
            if d==1:return A
            if d==2 and dx and dy:return mix(A,B,.6)
        return lit(A,.15) if ((x%16,y%16) in((12,5),(4,13))) else B
    if pat=='check':
        on=(x//8+y//8)%2; c=A if on else B; return lit(c,.18) if y%8==0 else lit(c,-.08) if y%8==7 else c
    if pat=='boards':
        n,q=x//8,x%8; c=mix(B,A,noise(n,3,4)*.55)
        if q==7:return lit(A,-.45)
        if q==0:return lit(c,.2)
        if smooth(x*1.1,y/9,5)>.72:c=lit(c,-.16)
        return c
    if pat=='brick':
        row=y//4; off=(row%2)*4; q=(x+off)%8
        if y%4==3 or q==7:return mix(lit(B,-.35),(150,130,115),.35)
        c=mix(B,A,noise(((x+off)%W)//8,row,6)*.9); return lit(c,.16) if y%4==0 else c
    if pat=='sprig':
        for sx,sy in((4,3),(12,11)):
            dx,dy=(x-sx+8)%16-8,(y-sy+8)%16-8
            if dx==0 and -1<=dy<=4:return lit(A,-.3)
            if (dx,dy) in((-1,1),(1,2),(-1,3)):return A
            if (dx,dy) in((-2,0),(2,1),(-2,2)):return lit(A,.25)
            if (dx,dy)==(0,-2):return lit(A,.1)
        return B
def wall(name,B,A,pat):
    px={}
    for h,y0 in((32,0),(16,32)):
        for y in range(h):
            for x in range(W):
                left=h-1-y
                if left<5:   # skirting: a lit lip, the board, its foot in shade
                    c=RAIL[(0,1,1,2,3)[4-left]]
                    if left in(2,3) and nz(x//5,left,8)>.8:c=lit(c,-.12)
                else:
                    c=paper(name,B,A,pat,x,y+(0 if h==32 else 16))
                    top=.42*(1-y/9)**1.3 if y<9 else 0
                    c=lit(c,-top) if top>0 else c
                    if left==5:c=lit(c,-.16)
                px[x,y0+y]=c
    return px
def floor(name,B,A,pat):
    px={}; F=64
    if pat=='boards':
        for y in range(F):
            n,k=y//8,y%8
            for x in range(F):
                o=int(noise(n,2,5)*F); q=(x+o)%F; m=0 if q<34 else 1; e=q if m==0 else q-34; L=34 if m==0 else 30
                c=mix(lit(B,.05),mix(B,A,.7),noise(n,m,7))
                if k==7:c=lit(A,-.38) if noise(x//3,n,9)>.2 else lit(A,-.2)
                elif e==0:c=lit(A,-.38)
                else:
                    if k==0:c=lit(c,.13)
                    if smooth(q/7.0,y*1.5,4)>.70 and 3<q<F-3:c=lit(c,-.10)
                    if e in(2,L-2) and k in(1,5):c=lit(A,-.25)
                px[x,y]=c
    elif name=='Herringbone':
        for y in range(F):
            for x in range(F):
                p,q=x//4,y//4; d=(p-q)%8; t=d>=4   # planks 16 x 4, laid across and down in turn, the pattern whole every 32 px
                if not t: u,v,id_=d*4+x%4,y%4,((p-d)%16,q%16)
                else: k=7-d; u,v,id_=k*4+y%4,x%4,(p%16,(q-k)%16+40)
                c=mix(lit(B,.06),mix(B,A,.6),noise(id_[0],id_[1],11))
                if u==15 or v==3:c=lit(mix(A,B,.15),-.10)
                elif v==0:c=lit(c,.07)
                if t:c=lit(c,-.05)
                px[x,y]=c
    elif pat=='weave':
        for y in range(F):
            for x in range(F):
                bx,by=x//8,y//8; al=(bx+by)%2; s,k=((y%8)//2,x%8) if al else ((x%8)//2,y%8); edge=(y%2 if al else x%2)
                c=mix(B,A,noise(bx*4+s,by,3)*.5); c=lit(c,-.14) if edge else c
                if k==7:c=lit(A,-.2)
                elif k==0:c=lit(c,-.08)
                elif k==3 and not edge:c=lit(c,.14)
                px[x,y]=c
    elif name in('Stone','Slate tiles'):   # flags of three widths in courses that do not line up
        rowsy=[0,14,30,46,64]
        cuts=[[0,18,40],[9,30,50],[0,24,42],[12,28,54]]
        for y in range(F):
            r=max(i for i in range(4) if y>=rowsy[i]); 
            for x in range(F):
                cs=cuts[r]; i=max([j for j in range(3) if x>=cs[j]],default=2); x0=cs[i]; x1=(cs+[cs[0]+F])[i+1]; u=(x-x0)%F; w=x1-x0; v=y-rowsy[r]; h=rowsy[r+1]-rowsy[r]
                c=mix(lit(B,.08),mix(B,A,.8),noise(r,i,13))
                if u==w-1 or v==h-1:c=lit(A,-.42)
                elif (u in(0,w-2) and v in(0,h-2)):c=lit(A,-.25)
                elif v==0 or u==0:c=lit(c,.16)
                elif u==w-2 or v==h-2:c=lit(c,-.12)
                else:
                    k=smooth(x/6,y/6,15); c=lit(c,-.07) if k>.66 else lit(c,.05) if k<.3 else c
                px[x,y]=c
    else:
        S=16
        for y in range(F):
            for x in range(F):
                i,j,u,v=x//S,y//S,x%S,y%S
                if pat=='check':c=A if (i+j)%2 else B; c=mix(c,(120,100,90),noise(i,j,17)*.10); G=lit(mix(A,B,.35),-.2)
                else:c=mix(lit(B,.06),mix(B,A,.6),noise(i,j,17)); G=lit(A,-.28)
                if u==S-1 or v==S-1:c=G
                elif v==0 or u==0:c=lit(c,.15 if pat=='tiles' else .08)
                elif u==S-2 or v==S-2:c=lit(c,-.1)
                else:
                    k=smooth(x/5,y/5,19+i+j*4); c=lit(c,-.06) if k>.7 else lit(c,.05) if k<.25 else c
                px[x,y]=c
    return px

TOP=[hx(c) for c in('#7d5c3e','#6a4c33','#5a3f2b','#4a3323','#38261b','#231712')]
def beams():
    im=Image.new('RGBA',(128,64)); put=lambda x,y,c,a=255:im.putpixel((x,y),c+(a,))
    def grain(along,over):
        if along==60:return TOP[4]
        return TOP[3 if noise(along//8,over,5)>.72 else 1 if noise(along//4,over,6)>.86 else 2]
    for a in range(64):
        for o in range(16): put(a,o,grain(a,o)); put(64+o,a,grain(a,o))   # a beam lying across, one lying up and down
    for k in range(8):   # the edges of half a tile, laid over the grain: left, right, foot, head
        put(80,k,TOP[5]); put(81,k,TOP[1]); put(87,8+k,TOP[5]); put(86,8+k,TOP[4])
        put(80+k,23,TOP[5]); put(80+k,22,TOP[4]); put(80+k,24,TOP[5]); put(80+k,25,TOP[0])
    for (x,y) in((80,32),(87,40),(80,55),(87,63)): put(x,y,TOP[5])   # the inner corners: head left, head right, foot left, foot right
    for i in range(16):   # a wall between two rooms, seen end on
        for j in range(16):
            k=i%8; c=5 if k==7 else 1 if k==0 else 2
            if 0<k<7 and noise(i,j//4,3)>.75:c+=1
            if j<2:c=min(5,c+1)
            if j>12:c=1 if j==13 else 4
            if i in(0,15):c=5
            put(96+i,j,TOP[c])
    for j in range(16):   # a doorway's posts, left and right of the wall's face; then the strip where two floors meet
        for i,(l,r) in enumerate(((1,4),(3,3),(5,5))): put(96+i,16+j,TOP[l]); put(100+i,16+j,TOP[r])
        for i,c in enumerate((0,2,5)): put(104+i,16+j,TOP[c]); put(96+j,36+i,TOP[c])
    for j in range(16):   # the way out: daylight on the floor, the frame, a mat
        for i in range(16): put(112+i,48+j,(255,232,178),round(255*(.08+j*.02)))
        for i,c in((0,4),(1,1),(14,1),(15,4)): put(112+i,48+j,TOP[c])
    for j in range(11):
        for i in range(12):
            e=i in(0,11) or j in(0,10); put(114+i,50+j,hx('#5e1f1a') if e else hx('#e3cf9a') if j in(2,8) else hx('#a53d2c'))
    return im

def sheet(name,fn,h):
    s=sw(name); im=Image.new('RGBA',(W*len(s),h))
    for n,(title,base,acc,pat) in enumerate(s):
        for (x,y),c in fn(title,hx(base),hx(acc),pat).items(): im.putpixel((n*W+x,y),c+(255,))
    return im
def grown(im,path):
    """a painted sheet the catalogue has outgrown keeps what is painted and gains the rest"""
    if os.path.exists(path):
        old=Image.open(path).convert('RGBA')
        if old.height==im.height and old.width<im.width: im.paste(old,(0,0)); return save_sheet(im,path,force=True)
    save_sheet(im,path)

if __name__=='__main__':
    args=[a for a in sys.argv[1:] if not a.startswith('-')]; out=args[0] if args else 'assets/sprites'
    walls,floors,wood=sheet('WALLPAPERS',wall,48),sheet('FLOORS',floor,64),beams()
    grown(walls,f'{out}/wallpapers.png'); grown(floors,f'{out}/floors.png'); save_sheet(wood,f'{out}/beams.png')
    if len(args)>1:   # each twice across (floors twice down too), to check the seams
        n=walls.width//W; prev=Image.new('RGBA',(6*(2*W+8),2*(48+2*W+16)),(60,50,40,255))
        for k in range(n):
            X,Y=k%6*(2*W+8),k//6*(48+2*W+16)
            for a in range(2):
                prev.paste(walls.crop((k*W,0,k*W+W,48)),(X+a*W,Y))
                for b in range(2): prev.paste(floors.crop((k*W,0,k*W+W,64)),(X+a*W,Y+56+b*64))
        prev.resize((prev.width*2,prev.height*2),0).save(args[1])
