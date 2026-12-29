from common import *
R=random.Random(11)
con=mat('con',.6,.75,noise_amt=.28,scale=.35,bump=.05); st=mat('st',.13,.5,.3); lite=mat('lt',.72,.5)
# The bridge runs away from the upper right towards the left horizon
DECK=38; HALF=13; org=Vector((-6,62,0)); d=Vector((-.95,.31,0)).normalized(); s=Vector((d.y,-d.x,0))
P=lambda a,o,z:tuple(org+d*a+s*o+Vector((0,0,z)))
sb=Batch(st); cb=Batch(con); lb=Batch(lite)
def slab(B,a0,a1,o0,o1,z0,z1): B.pts([P(a0,o0,z0),P(a1,o0,z0),P(a1,o1,z0),P(a0,o1,z0),P(a0,o0,z1),P(a1,o0,z1),P(a1,o1,z1),P(a0,o1,z1)])
slab(cb,-260,420,-HALF,HALF,DECK,DECK+1.1); slab(lb,-260,420,-HALF-.6,-HALF+.2,DECK+.5,DECK+1.9)
for i in range(136): slab(sb,-260+i*5,-259.5+i*5,-HALF,HALF,DECK-1.7,DECK)
for o in (-9,-3,3,9): slab(sb,-260,420,o-.25,o+.25,DECK-2.2,DECK)
slab(sb,-260,420,-HALF+.2,-HALF+.6,DECK-6.6,DECK-6)
# the luminous veil: rods and masts along the edge
v=Batch(lite)
for i in range(1000): v.beam(P(-150+i*.38,-HALF-.5,DECK+1.8),P(-150+i*.38,-HALF-.5,DECK+6.2),.055)
for i in range(60):
    a=-148+i*8; v.beam(P(a,-HALF-.3,DECK-1),P(a,-HALF-1.4,DECK+9),.36); v.beam(P(a,-HALF-3,DECK+6.4),P(a,-HALF+1,DECK+7.4),.2); v.beam(P(a,-HALF-1.4,DECK+9),P(a+8,-HALF-.6,DECK+6),.08); v.beam(P(a,-HALF-1.4,DECK+9),P(a-8,-HALF-.6,DECK+6),.08)
v.done()
piers=[(-212,0),(-128,0),(-44,0),(40,0),(114,1),(176,1),(232,1),(284,1),(334,1)]
def pier(a):
    for z0,z1,w,h in ((0,3.5,5.2,14.6),(3.5,28,3.6,13.2),(28,29,4.4,14.2),(29,33,3.9,13.6),(33,35.6,4.6,14.4),(35.6,DECK,5.0,14.8)):
        if z0==3.5 or z0==29:
            for q in (-1,1): slab(cb,a-w/2,a+w/2,min(q*h,q*4.2),max(q*h,q*4.2),z0,z1)
            slab(cb,a-w/2+.8,a+w/2-.8,-4.4,4.4,z0 if z0>4 else 22,z1)
            slab(cb,a-w/2-.25,a-w/2,-h+1.4,-h+3.2,z0,z1)
        else: slab(cb,a-w/2,a+w/2,-h,h,z0,z1)
for a,_ in piers: pier(a)
# steel arch ribs with lattice between them
def arch(a0,a1):
    a0+=2.4;a1-=2.4;n=16; 
    for o in (-11,-3.7,3.7,11):
        lo=[];up=[]
        for i in range(n+1):
            t=i/n; q=4*t*(1-t); lo.append((a0+(a1-a0)*t,9+(DECK-13.5)*q**.92)); up.append((a0+(a1-a0)*t,min(DECK-2.3,17+(DECK-17.6)*q**.8)))
        for k in range(n):
            sb.beam(P(lo[k][0],o,lo[k][1]),P(lo[k+1][0],o,lo[k+1][1]),.8,1.0); sb.beam(P(up[k][0],o,up[k][1]),P(up[k+1][0],o,up[k+1][1]),.6,.75)
            A,B=((lo[k],up[k+1]) if k<n/2 else (up[k],lo[k+1])); sb.beam(P(A[0],o,A[1]),P(B[0],o,B[1]),.34)
        for k in range(n+1): sb.beam(P(lo[k][0],o,lo[k][1]),P(up[k][0],o,up[k][1]),.4); sb.beam(P(up[k][0],o,up[k][1]),P(up[k][0],o,DECK-1.7),.45)
    for k in range(0,n+1,1):
        t=k/n;q=4*t*(1-t);a=a0+(a1-a0)*t;z=9+(DECK-13.5)*q**.92; sb.beam(P(a,-11,z),P(a,11,z),.32)
        if k<n: 
            t2=(k+1)/n;q2=4*t2*(1-t2);b=a0+(a1-a0)*t2;z2=9+(DECK-13.5)*q2**.92
            for o in (-11,-3.7,3.7): sb.beam(P(a,o,z),P(b,o+7.35,z2),.2); sb.beam(P(a,o+7.35,z),P(b,o,z2),.2)
for (a,_),(b,_) in zip(piers,piers[1:]): arch(a,b)
for b in (sb,cb,lb): b.done()
# valley floor and the river
def ground(x,y):
    riv=x-(-10+9*math.sin(y*.028)+y*-.09); base=-1.2+3.2*(1-math.exp(-(riv/8.5)**2))+noise.noise((x*.05,y*.05,0))*1.1+noise.noise((x*.3,y*.3,2))*.18
    side=max(0,abs(x+30)-105); return base+side*.33+max(0,y-250)*.10
nx,ny=200,200; v=[]; f=[]
for j in range(ny):
    y=-14+(j/ny)**1.9*560
    for i in range(nx): x=(i/(nx-1)-.5); x=x*(70+y*2.6)-6; v.append((x,y,ground(x,y)))
f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
mesh('ground',v,f,mat('grd',.3,.95,noise_amt=.45,scale=.9,bump=.25),smooth=True)
m=mat('river',.05,.05); n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.3; t.inputs['Detail'].default_value=5; g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs[0]); p=n.new('ShaderNodeBump'); p.inputs['Strength'].default_value=.12; p.inputs['Distance'].default_value=.3; l.new(t.outputs[0],p.inputs['Height']); l.new(p.outputs[0],b.inputs['Normal'])
mesh('riv',[(-200,-20,.15),(200,-20,.15),(200,500,.15),(-200,500,.15)],[(0,1,2,3)],m)
# trail on the right bank
tv=[]
for i in range(90):
    y=-12+i*2.6; x=6.5+7*math.sin(y*.024)+y*-.02; w=1.7
    for q in (-w,w): tv.append((x+q,y,max(ground(x,y),ground(x+q,y))+.05))
mesh('trail',tv,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(89)],mat('trail',.5,.9,noise_amt=.12,scale=4),smooth=True)
trail=lambda y:6.5+7*math.sin(y*.024)+y*-.02
rv=lambda y:-10+9*math.sin(y*.028)+y*-.09
# grasses, stones, trees
v=[];f=[]
for i in range(52000):
    y=-10+R.random()**1.8*75; x=R.uniform(-42-y*.6,42+y*.8)
    if abs(x-trail(y))<2.0 or abs(x-rv(y))<6.8: continue
    z=ground(x,y); h=R.uniform(.18,.62)*(1.3 if abs(x-rv(y))<12 else .8); a=R.uniform(0,6.28); w=.022; k=len(v); lx,ly=R.gauss(0,.18),R.gauss(0,.18)
    v+=[(x-w*math.cos(a),y-w*math.sin(a),z),(x+w*math.cos(a),y+w*math.sin(a),z),(x+lx*h*2,y+ly*h*2,z+h)]; f.append((k,k+1,k+2))
mesh('grass',v,f,mat('grass',.34,.8,noise_amt=.5,scale=.7))
for i in range(90):
    y=R.uniform(-6,70); x=rv(y)+R.choice((-1,1))*R.uniform(5,7.4); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=R.uniform(.18,.7),location=(x,y,ground(x,y)+.05)); o=bpy.context.object; o.scale=(1.3,1,.6); o.rotation_euler=(0,0,R.random()*6); o.data.materials.append(con)
T=[tree_mesh(i,11,16000,.21,spread=sp) for i,sp in ((1,.8),(2,1),(3,1.1),(6,.7))]
pts=[(-25,13,1.0),(-33,22,1.2),(27,16,.8),(39,27,1.0)]
for i in range(330):
    y=36+R.random()**.9*330; x=R.uniform(-60-y*.85,50+y*.8)
    if abs(x-rv(y))<10 or abs(x-trail(y))<5: continue
    o=(Vector((x,y,0))-org).dot(s)
    if -26<o<17: continue
    pts.append((x,y,R.uniform(.8,1.5)))
for i,(x,y,q) in enumerate(pts): put(T[i%4],(x,y,ground(x,y)-.1),q,R.uniform(0,6))
if NIGHT: world(.10); sun(-60,40,.7)
else: world(.7); sun(-105,30,5)
if TALL: cam((3,-13,2.9),(3,30,2.9),.5,(.0,.26))
else: cam((0,-15,3.4),(0,30,3.4),.78,(0,.15))
render('valley',.6 if NIGHT else -.2)
