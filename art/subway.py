from common import *
import os
R=random.Random(2); HERE=os.path.dirname(os.path.abspath(__file__))
X0=3.75; YN=8.0; EDGE=X0-.09; WALL=X0+3.6; CEIL=4.6
rnd=lambda q,e:max(0,1-min(1,abs(q))**e)**(1/e)
half=lambda y:50 if y>=34 else 50*rnd((34-y)/34,2.4)
def rake(y): q=(80-y)/80; return .5*q*q if q<0 else .65*(.5*q**1.1+.5*q**6)
wrap=lambda q:.28*(1-rnd(q,2.5))
def skin(q,y): return (X0+1.57+q*half(y)*.0314,YN+2.24*(rake(y)+wrap(q)),(90-y)*.0314)
# concrete cast in panels
def concrete(name,c,sx,sz,off):
    m=bpy.data.materials.new(name); m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.75
    g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.radians(90),0,math.radians(90)); 
    s=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],s.inputs[0]); cb=n.new('ShaderNodeCombineXYZ'); l.new(s.outputs[1],cb.inputs[0]); l.new(s.outputs[2],cb.inputs[1])
    br=n.new('ShaderNodeTexBrick'); br.offset=0; l.new(cb.outputs[0],br.inputs[0]); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=sx; br.inputs['Row Height'].default_value=sz; br.inputs['Mortar Size'].default_value=.012; br.inputs['Bias'].default_value=0
    br.inputs['Color1'].default_value=(c*.86,)*3+(1,); br.inputs['Color2'].default_value=(c*1.12,)*3+(1,); br.inputs['Mortar'].default_value=(c*.35,)*3+(1,)
    mpp=n.new('ShaderNodeMapping'); mpp.inputs['Scale'].default_value=(1,.55,1.6); l.new(g.outputs['Position'],mpp.inputs[0])
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.1; t.inputs['Detail'].default_value=9; t.inputs['Roughness'].default_value=.68; l.new(mpp.outputs[0],t.inputs[0])
    r=n.new('ShaderNodeMapRange'); r.inputs[1].default_value=.3; r.inputs[2].default_value=.72; r.inputs[3].default_value=.5; r.inputs[4].default_value=1.35; l.new(t.outputs[0],r.inputs[0])
    x=n.new('ShaderNodeVectorMath'); x.operation='SCALE'; l.new(br.outputs[0],x.inputs[0]); l.new(r.outputs[0],x.inputs[3]); l.new(x.outputs[0],b.inputs['Base Color'])
    p=n.new('ShaderNodeBump'); p.inputs['Strength'].default_value=.35; p.inputs['Distance'].default_value=.04; l.new(t.outputs[0],p.inputs['Height']); l.new(p.outputs[0],b.inputs['Normal']); return m
con=concrete('con',.42,3.6,2.3,0)
for m in (-1,1):
    mesh('wall',[(m*WALL,-3,-1.5),(m*WALL,130,-1.5),(m*WALL,130,CEIL+1.6),(m*WALL,-3,CEIL+1.6)],[(0,1,2,3)],con)
hole=Batch(mat('hole',.05,.9)); 
for m in (-1,1):
    for i in range(34):
        for z in (.25,1.15,2.35,3.4):
            for d in (.7,2.9):
                y=i*3.6+d; x=m*(WALL-.004); hole.box(x-.004,x+.004,y-.035,y+.035,z-.035,z+.035)
hole.done()
ledge=Batch(mat('ledge',.35,.6)); pipe=mat('pipe',.3,.4,.6)
for m in (-1,1): ledge.box(m*WALL-.07,m*WALL+.07,-3,130,2.98,3.08)
ledge.done()
# track beds
bed=mat('bed',.07,.85,noise_amt=.6,scale=2.5,bump=.3); mesh('bed',[(-WALL,-3,-1.25),(WALL,-3,-1.25),(WALL,130,-1.25),(-WALL,130,-1.25)],[(0,1,2,3)],bed)
tie=Batch(mat('tie',.16,.8,noise_amt=.4,scale=4)); rail=Batch(mat('rail',.75,.18,1)); 
for m in (-1,1):
    c=m*(X0+1.57)
    for i in range(150): tie.box(c-1.25,c+1.25,-2+i*.8,-1.72+i*.8,-1.25,-1.12)
    for q in (-.75,.75): rail.box(c+q-.035,c+q+.035,-3,130,-1.12,-.96)
    rail.box(c+m*1.35-.05,c+m*1.35+.05,-3,130,-1.05,-.9)
tie.done(); rail.done()
# platform: polished terrazzo in bands
terr=[]
for i,c in enumerate((.62,.34)):
    m=mat(f'ter{i}',c,.16,noise_amt=.22,scale=34); terr.append(m)
y=-3;k=0
while y<130:
    d=2.6 if k%2==0 else .8; mesh('p',[(-EDGE,y,0),(EDGE,y,0),(EDGE,y+d,0),(-EDGE,y+d,0)],[(0,1,2,3)],terr[k%2]); y+=d;k+=1
side=Batch(mat('pside',.25,.8,noise_amt=.3,scale=2))
for m in (-1,1): side.box(m*(EDGE-.04)-.04,m*(EDGE-.04)+.04,-3,130,-1.25,-.005)
side.done()
yel=mat('yel',.5,.55); tac=Batch(yel); 
for m in (-1,1): tac.box(min(m*EDGE,m*(EDGE-.62)),max(m*EDGE,m*(EDGE-.62)),-3,130,0,.012)
tac.done()
bv=[];bf=[]
for m in (-1,1):
    for i in range(420):
        for j in range(8):
            cx=m*(EDGE-.05-j*.074); cy=-.5+i*.074; k0=len(bv)
            for r,z in ((.026,.012),(.017,.022)):
                for a in range(6): bv.append((cx+r*math.cos(a*1.047),cy+r*math.sin(a*1.047),z))
            for a in range(6): bf.append((k0+a,k0+(a+1)%6,k0+6+(a+1)%6,k0+6+a))
            bf.append(tuple(k0+6+a for a in range(6)))
mesh('bumps',bv,bf,mat('bump',.62,.5))
# ceiling: slab over the tracks, warm planked panels rising over the platform, long lights at each edge
slab=mat('slab',.2,.85,noise_amt=.4,scale=.8)
wood=[mat(f'wd{i}',c,.42,noise_amt=.25,scale=1.2) for i,c in enumerate((.36,.42,.3))]; PL=[Batch(w) for w in wood]
for m in (-1,1):
    mesh('slab',[(m*(EDGE-.2),-3,CEIL-.35),(m*WALL,-3,CEIL),(m*WALL,130,CEIL),(m*(EDGE-.2),130,CEIL-.35)],[(0,1,2,3)],slab)
    n=11
    for i in range(n):
        a=(EDGE-.62)*(1-i/n); b=(EDGE-.62)*(1-(i+1)/n)-.03; za=CEIL-.45+1.35*(i/n); zb=CEIL-.45+1.35*((i+1)/n)
        for s in range(-1,33):
            y0=s*4+(i%3)*1.3; P=PL[R.randrange(3)]; P.pts([(m*a,y0,za),(m*b,y0,zb),(m*b,y0+3.98,zb),(m*a,y0+3.98,za),(m*a,y0,za+.03),(m*b,y0,zb+.03),(m*b,y0+3.98,zb+.03),(m*a,y0+3.98,za+.03)])
for P in PL: P.done()
bulk=Batch(mat('bulk',.55,.5)); lite=Batch(mat('lite',1,emit=9)); 
for m in (-1,1):
    a,b=sorted((m*(EDGE-.62),m*(EDGE-.1))); bulk.box(a,b,-3,130,CEIL-.75,CEIL-.35)
    for i in range(-2,85): lite.box(a+.12,b-.12,i*1.5,i*1.5+1.44,CEIL-.79,CEIL-.745)
bulk.done(); lite.done()
pipes=Batch(pipe)
for m in (-1,1):
    for q,z,w in ((1.0,.3,.16),(1.35,.25,.09),(2.6,.35,.2)): pipes.box(m*(EDGE+q)-w/2,m*(EDGE+q)+w/2,-3,130,CEIL-z-w,CEIL-z)
    for i in range(24): pipes.box(m*(EDGE+1.8)-1.3,m*(EDGE+1.8)+1.3,i*5.5+2,i*5.5+2.12,CEIL-.62,CEIL-.5)
pipes.done()
mesh('end',[(-WALL,120,-2),(WALL,120,-2),(WALL,120,7),(-WALL,120,7)],[(0,1,2,3)],mat('end',.05,.9))
mesh('over',[(-WALL,-3,6.3),(WALL,-3,6.3),(WALL,130,6.3),(-WALL,130,6.3)],[(0,1,2,3)],mat('end',.05,.9))
# the train
def image_mat(name,base,gl,em,es):
    m=bpy.data.materials.new(name); m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    def im(f):
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{HERE}/{f}'); t.image.colorspace_settings.name='Non-Color'; t.extension='EXTEND'; return t.outputs[0]
    c=im(base); l.new(c,b.inputs['Base Color']); g=im(gl); r=n.new('ShaderNodeMapRange'); r.inputs[4].default_value=.9; r.inputs[3].default_value=.03; l.new(g,r.inputs[0]); l.new(r.outputs[0],b.inputs['Roughness'])
    mt=n.new('ShaderNodeMapRange'); mt.inputs[1].default_value=.4; mt.inputs[2].default_value=.55; mt.inputs[4].default_value=.55; l.new(c,mt.inputs[0]); l.new(mt.outputs[0],b.inputs['Metallic'])
    if em:
        e=im(em); l.new(e,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=es
    b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.05; return m
fm=image_mat('face','face_col.png','face_glo.png','face_em.png',5)
qs=[math.sin(math.pi/2*i/60) for i in range(-60,61)]; ys=[.05+(105.9)*(j/110)**1.15 for j in range(111)]
v=[skin(q,y) for y in ys for q in qs]; n=len(qs); uv=[((q*half(y)+50)/100,1-y/106) for y in ys for q in qs]
mesh('nose',v,[(j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1) for j in range(110) for i in range(n-1)],fm,uv,True)
steel=mat('body',.62,.33,.65,noise_amt=.06,scale=3); 
L=[YN+2.24*(rake(y)+wrap(1)) for y in ys]; v=[];f=[]
for s in (-1,1):
    k0=len(v)
    for j,y in enumerate(ys): v+=[(X0+1.57+s*half(y)*.0314,L[j],(90-y)*.0314),(X0+1.57+s*half(y)*.0314,125,(90-y)*.0314)]
    f+=[(k0+2*j,k0+2*j+1,k0+2*j+3,k0+2*j+2) for j in range(110)]
mesh('body',v,f,steel,smooth=True)
glass=mat('tglass',.02,.04); dk=mat('gasket',.03,.5); door=mat('door',.7,.3,.65); inl=mat('inside',.9,emit=1.6)
def pan(d0,d1,y0,y1,m,out): 
    b=Batch(m); b.box(X0-out,X0+.02,YN+d0*2.24,YN+d1*2.24,(90-y1)*.0314,(90-y0)*.0314); return b.done(.012)
pan(.62,.92,24,89,dk,.004); pan(.64,.90,25,88,door,.012); pan(.68,.86,29,56,glass,.016)
rl=Batch(mat('rail2',.8,.2,1)); rl.beam((X0-.06,YN+1.28,.3),(X0-.06,YN+1.28,1.6),.035); rl.done(.01)
d=1.2
while d<48:
    pan(d-.02,d+.74,21,90,dk,.004)
    for a in (.0,.365): pan(d+a,d+a+.35,22,89.5,door,.02); pan(d+a+.05,d+a+.30,27,57,glass,.024); pan(d+a+.07,d+a+.28,29,55,inl,.0245)
    pan(d+1.02,d+1.78,26,58,dk,.008); pan(d+1.05,d+1.75,27.5,56.5,glass,.012); pan(d+1.09,d+1.71,30,54,inl,.0125); d+=2.35
trim=Batch(dk); trim.box(X0-.012,X0,YN+1.1,125,-.02,.03); trim.box(X0-.008,X0,YN+1.3,125,2.12,2.15); trim.done()
und=Batch(mat('under',.03,.8)); und.box(X0+.3,X0+2.85,YN+1.0,125,-1.1,-.45); und.box(X0+1.35,X0+1.8,YN-.35,YN+1,-.85,-.55); und.box(X0+1.2,X0+1.95,YN-.4,YN-.15,-.92,-.48); und.done(.03)
world(.25)
for i in range(8): area((0,-1+i*9,CEIL-.2),(0,-1+i*9,0),2,70,6)
area((X0+.6,1.2,3.6),(X0+1.4,YN,1.2),1.8,45)
if TALL: cam((0,0,1.75),(0,20,1.75),.62,(.06,.36))
else: cam((0,0,2.0),(0,20,2.0),.9,(.0,-.05))
if NIGHT: S.world.node_tree.nodes
render('subway',-.75 if NIGHT else .35)
