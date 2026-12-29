from common import *
R=random.Random(8)
W,Hh,L=8.5,7.2,46   # half width, height, length; windows left, books right
steel=mat('st',.16,.45,.3); white=mat('wh',.8,.6); 
def planks(x0,x1,y0,y1,z,c,w,l,rough,name,up=1):
    ms=[Batch(mat(f'{name}{i}',c*k,rough,noise_amt=.18,scale=3)) for i,k in enumerate((.82,1,1.2))]; x=x0
    while x<x1:
        y=y0-R.uniform(0,l)
        while y<y1: ms[R.randrange(3)].box(x+.004,min(x+w,x1)-.004,max(y,y0)+.004,min(y+l,y1),z-.04,z); y+=l
        x+=w
    for m in ms: m.done()
planks(-W,W,-3,L,0,.42,.24,2.4,.22,'fl'); mesh('under',[(-W,-3,-.03),(W,-3,-.03),(W,L,-.03),(-W,L,-.03)],[(0,1,2,3)],mat('u',.1,.9))
# timber slat ceiling between deep beams, with long lights
sl=Batch(mat('slat',.45,.5,noise_amt=.2,scale=2)); 
for i in range(100): sl.box(-W+i*.17,-W+i*.17+.075,-3,L,Hh-.28,Hh-.04)
sl.done(); mesh('ceil',[(-W,-3,Hh),(W,-3,Hh),(W,L,Hh),(-W,L,Hh)],[(0,1,2,3)],mat('cb',.06,.9))
bm=Batch(mat('beam',.5,.5,noise_amt=.2,scale=2)); li=Batch(mat('li',1,emit=7))
for i in range(10): bm.box(-W,W,1+i*4.8,1.32+i*4.8,Hh-.85,Hh-.2)
for x in (-4.5,0,4.5):
    for i in range(10): li.box(x-.06,x+.06,1.7+i*4.8,5.4+i*4.8,Hh-.62,Hh-.56)
bm.done(.02); li.done()
# window wall
mu=Batch(steel)
for i in range(32): 
    y=-3+i*1.6; big=i%3==0; mu.box(-W-.12,-W+(.16 if big else .05),y-.035-(.05 if big else 0),y+.035+(.05 if big else 0),0,Hh)
for z in (.05,.55,2.7,4.9,Hh-.15): mu.box(-W-.08,-W+.05,-3,L,z-.04,z+.04)
mu.done()
# end wall of glass too
en=Batch(steel)
for i in range(12): en.box(-W+i*1.55-.04,-W+i*1.55+.04,L,L+.2,0,Hh)
for z in (.05,2.7,4.9): en.box(-W,W,L,L+.2,z-.04,z+.04)
en.done()
# double height bookcases, a gallery walkway half way up the right wall
oak=mat('oak',.5,.45,noise_amt=.22,scale=2.5); bk=[Batch(mat(f'bk{i}',c,.65)) for i,c in enumerate((.05,.12,.24,.42,.68,.85,.18))]
ca=Batch(oak)
def case_x(x,y0,y1,z0,z1,face):   # shelves along y, open toward face
    d=.34; a,b=sorted((x,x-face*d)); back=x-face*d
    ca.box(min(back,back-face*.03),max(back,back-face*.03),y0,y1,z0,z1)
    n=round((y1-y0)/1.0); 
    for i in range(n+1): y=y0+(y1-y0)*i/n; ca.box(a,b,y-.025,y+.025,z0,z1)
    m=round((z1-z0)/.38)
    for j in range(m+1): 
        z=z0+(z1-z0)*j/m; ca.box(a,b,y0,y1,z-.02,z+.02)
        if j==m: break
        y=y0+.04
        while y<y1-.06:
            if R.random()<.05: y+=R.uniform(.12,.4); continue
            t=R.choice((.022,.03,.038,.05)); h=R.uniform(.2,.33); q=R.uniform(.2,.27); f=x-face*.02
            if (y-y0)%1.0>.93: y+=.08; continue
            bk[R.randrange(7)].box(min(f,f-face*q),max(f,f-face*q),y,y+t-.003,z+.02,z+.02+h); y+=t
for i in range(8): case_x(W-.55,.4+i*5.6,5.6+i*5.6,.1,2.9,-1); case_x(W-.55,.4+i*5.6,5.6+i*5.6,3.5,6.2,-1)
mesh('rw',[(W,-3,0),(W,L,0),(W,L,Hh),(W,-3,Hh)],[(0,1,2,3)],white)
wk=Batch(oak); wk.box(W-2.0,W-.5,-3,L,3.05,3.3); wk.done(.01)
ra=Batch(steel); ra.box(W-2.0,W-1.94,-3,L,4.28,4.33)
for i in range(330): ra.box(W-1.98,W-1.96,-3+i*.15,-3+i*.15+.018,3.3,4.3)
for i in range(11): ra.box(W-1.98,W-1.8,-.4+i*4.8,-.22+i*4.8,0,Hh)
ra.done()
# low cases standing across the right half, further back
for i in range(4): case_x(3.6,14+i*7,18.5+i*7,.1,1.65,-1)
ca.done(.006); [b.done() for b in bk]
# long reading tables with lamps and chairs
tb=Batch(oak); lg=Batch(steel); sh=mat('shade',.3,.3,.5); gl=mat('glow',1,emit=12); seat=mat('seat',.13,.75)
def chair(x,y,f):
    c=Batch(oak); c.box(x-.22,x+.22,y-.21,y+.21,.43,.47)
    for a in (-1,1):
        for b in (-1,1): c.beam((x+a*.23,y+b*.22,0),(x+a*.19,y+b*.18,.45),.035)
        c.beam((x+f*.2,y+a*.18,.45),(x+f*.29,y+a*.19,.88),.032)
    for z in (.62,.72,.82): c.box(x+f*.25-.015,x+f*.25+.015,y-.2,y+.2,z,z+.055)
    c.done(.006); k=Batch(seat); k.box(x-.2,x+.2,y-.19,y+.19,.47,.5); k.done(.012)
def table(x,y,l):
    tb.box(x-.6,x+.6,y,y+l,.72,.77)
    for a in (-.48,.48):
        for b in (.2,l-.2): lg.box(x+a-.03,x+a+.03,y+b-.03,y+b+.03,0,.72)
    n=int(l/.85)
    for i in range(n):
        yy=y+.45+i*(l-.6)/n
        for f in (-1,1): chair(x+f*R.uniform(.72,.86),yy+R.uniform(-.05,.05),f)
    for i in range(int(l/1.7)):
        yy=y+.9+i*1.7; lg.box(x-.09,x+.09,yy-.06,yy+.06,.77,.79); lg.box(x-.012,x+.012,yy-.012,yy+.012,.78,1.17)
        lathe([(.17,1.14),(.13,1.22),(.05,1.27),(.0,1.28)],(x,yy,0),sh,24); lathe([(.0,1.15),(.13,1.15)],(x,yy,0),gl,20)
    for i in range(int(l*1.6)):
        z=.77; xx=x+R.choice((-1,1))*R.uniform(.22,.4); yy=y+R.uniform(.3,l-.3)
        for j in range(R.choice((1,1,2,4))): 
            t=R.uniform(.02,.045); b=[Batch(mat(f'bk{q}')) for q in [R.randrange(7)]][0]; a=R.uniform(-.2,.2)
            b.pts([(xx+u*math.cos(a)-w*math.sin(a),yy+u*math.sin(a)+w*math.cos(a),zz) for zz in (z,z+t) for u,w in ((-.09,-.125),(.09,-.125),(.09,.125),(-.09,.125))]); b.done(); z+=t
for y in (4.2,11.5,18.8,26,33): table(-4.6,y,5.6)
for y in (5.2,): table(3.2,y,4.6)
tb.done(.015); lg.done()
# reading chairs by the window corner on the right front, with a plant
def lounge(x,y,rot):
    B=Batch(mat('fab',.5,.9,noise_amt=.15,scale=20,bump=.1)); B.box(-.36,.36,-.36,.3,.22,.42); B.pts([(-.36,.26,.3),(.36,.26,.3),(.36,.42,.3),(-.36,.42,.3),(-.36,.4,.98),(.36,.4,.98),(.36,.54,.98),(-.36,.54,.98)])
    for a in (-1,1): B.box(a*.42-.07,a*.42+.07,-.36,.42,.22,.62)
    o=B.done(.05); o.location=(x,y,0); o.rotation_euler=(0,0,rot)
    l=Batch(oak)
    for a in (-.36,.36):
        for b in (-.28,.32): l.beam((a*1.1,b,0),(a,b,.24),.04)
    o=l.done(); o.location=(x,y,0); o.rotation_euler=(0,0,rot)
lounge(2.55,2.9,.5); lounge(4.6,3.1,-.6); lathe([(0,.42),(.33,.42),(.34,.45),(0,.46)],(3.55,2.6,0),oak,40); lathe([(.04,0),(.04,.43)],(3.55,2.6,0),steel,12)
def plant(x,y,s):
    lathe([(.0,0),(.2,0),(.27,.45),(.24,.45),(.22,.4),(0,.4)],(x,y,0),white,40)
    v=[];f=[]
    for i in range(46):
        a=R.uniform(0,6.28);r=R.uniform(.25,1);h=R.uniform(.8,1.9)*s;w=R.uniform(.08,.16);k=len(v)
        for j in range(7):
            t=j/6; rr=r*t*s; z=.4+h*(t*1.6-.75*t*t); ww=w*math.sin(math.pi*min(1,t*.92+.06)); cx,cy=x+rr*math.cos(a),y+rr*math.sin(a); v+=[(cx-ww*math.sin(a),cy+ww*math.cos(a),z),(cx+ww*math.sin(a),cy-ww*math.cos(a),z)]
        f+=[(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2) for j in range(6)]
    mesh('pl',v,f,mat('plant',.13,.4),smooth=True)
plant(5.9,3.6,.95); plant(-7.7,3.0,1.0); plant(-7.7,17.5,1.1)
# outdoors: trees and lawn
mesh('lawn',[(-90,-20,-.3),(-W-.2,-20,-.3),(-W-.2,110,-.3),(-90,110,-.3)],[(0,1,2,3)],mat('lawn',.3,.95,noise_amt=.35,scale=3)); mesh('lawn2',[(-W,L+.3,-.3),(60,L+.3,-.3),(60,110,-.3),(-W,110,-.3)],[(0,1,2,3)],mat('lawn'))
T=[tree_mesh(i,8,11000,.2) for i in (1,2,3)]
for i in range(22): put(T[i%3],(-W-4-R.uniform(0,16),-1+i*3.6,-.3),R.uniform(.7,1.3),R.uniform(0,6))
for i in range(10): put(T[i%3],(-20+i*5,L+9+R.uniform(0,14),-.3),R.uniform(.8,1.3),R.uniform(0,6))
if NIGHT:
    world(.02)
    for i in range(6): area((0,2+i*8,Hh-.9),(0,2+i*8,0),5,190,7)
else:
    world(1.3); sun(-62,33,9,.8)
    for i in range(5): area((-W+.4,3+i*9,4),(4,3+i*9,2),7,170,6)
    for i in range(5): area((1,3+i*9,Hh-.9),(1,3+i*9,0),4,70,6)
if TALL: cam((-.6,-1.2,1.75),(-.6,20,1.75),.62,(0,.32))
else: cam((-.2,-1.6,1.9),(-.2,20,1.9),.86,(0,-.06))
render('library',.1 if NIGHT else -.1)
