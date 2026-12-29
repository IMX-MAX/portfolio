# front of a Toronto Rocket, laid out flat: x -50..50, y 0..106. Three maps: colour, gloss, glow. No lettering.
from PIL import Image, ImageDraw
import math
K=20; W,H=100*K,106*K
def curve(d):
    out=[]; last=d[-1][-2:]
    for v in d:
        cx,cy,x,y=v if len(v)==4 else ((last[0]+v[0])/2,(last[1]+v[1])/2,*v)
        for i in range(1,25):
            q=i/24;r=1-q; out.append(((r*r*last[0]+2*r*q*cx+q*q*x+50)*K,(r*r*last[1]+2*r*q*cy+q*q*y)*K))
        last=(x,y)
    return out
flip=lambda d:[tuple(-n if i%2==0 else n for i,n in enumerate(v)) for v in d]
col=Image.new('L',(W,H),150); glo=Image.new('L',(W,H),110); em=Image.new('L',(W,H),0)
C,G,E=(ImageDraw.Draw(i) for i in (col,glo,em))
def fill(d,c,g=None,e=None,both=False):
    for z in ([d,flip(d)] if both else [d]):
        p=curve(z); C.polygon(p,fill=c)
        if g is not None: G.polygon(p,fill=g)
        if e is not None: E.polygon(p,fill=e)
def line(pts,w,c,g=60):
    for m in (1,-1):
        p=[((m*x+50)*K,y*K) for x,y in pts]; C.line(p,fill=c,width=int(w*K),joint='curve'); G.line(p,fill=g,width=int(w*K))
def dot(x,y,r,c,g=20,e=None):
    b=[(x-r+50)*K,(y-r)*K,(x+r+50)*K,(y+r)*K]; C.ellipse(b,fill=c); G.ellipse(b,fill=g)
    if e is not None: E.ellipse(b,fill=e)
fill([(-49.9,31),(-49,18,-42,8),(-30,-2,0,-2),(30,-2,42,8),(49,18,49.9,31),(48,50,39.5,60),(28,70,0,71),(-28,70,-39.5,60),(-48,50,-49.9,31)],9,22)
fill([(18.5,26),(42.5,26),(43,46,36,55),(30,61.5,18.5,63)],16,6,4,True)
fill([(-10,28),(10,28),(10,63),(-10,63)],16,6,6)
for d in ([(24,8.5),(32,10.5),(39,19),(25,18.5)],): fill(d,40,10,0,True)
fill([(-13,8),(13,8),(15,18),(-15,18)],14,30,0)
for m in (-1,1): dot(m*28.8,14.5,2.4,120,10,150); dot(m*33.4,15.6,2.1,90,10,20)
C.line([(0,22.3*K),(W,22.3*K)],fill=60,width=K//2)
line([(14.6,0),(14.6,71)],1.2,70); line([(14.6,71),(15.6,106)],1.0,25)
line([(20.5,42),(21.5,53),(33,74)],.7,10,90); line([(22.5,42),(23.5,53),(35,74)],.5,10,90); 
for m in (-1,1): dot(m*33.5,74,1.4,90)
fill([(16.5,90),(36,88,50,76),(50,95),(36,99,16.5,99.5)],14,40,None,True)
fill([(-15,90),(0,91.5,15,90),(15,101),(-15,101)],14,50)
for m in (-1,1):
    dot(m*39.5,88.5,4.9,190,30); dot(m*39.5,88.5,3.9,235,10,255); dot(m*28.8,92.5,3.3,170,30); dot(m*28.8,92.5,2.5,150,10,90)
for x in range(-14,14,3): C.polygon([((x+50)*K,99.5*K),((x+51.5)*K,99.5*K),((x+53)*K,96.5*K),((x+51.5)*K,96.5*K)],fill=215)
C.line([(0,100.5*K),(W,100.5*K)],fill=60,width=K//2)
# crest, plain
fill([(17,78),(6,77),(6,82),(14,83)],235,40,None,True); fill([(-8.8,72.2),(8.8,72.2),(5.8,84),(0,90.5,-5.8,84)],235,40)
fill([(15.5,78.8),(6,77.9),(6,81.1),(13.4,82)],60,40,None,True); fill([(-7.2,73.4),(7.2,73.4),(4.6,83.5),(0,88.4,-4.6,83.5)],60,40)
for n,i in (('col',col),('glo',glo),('em',em)): i.save(f'face_{n}.png')
