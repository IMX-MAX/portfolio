from common import *
R=random.Random(5)
# Street runs along y; the gallery stands on the right. Its glass front is a long hull: widest in the middle, sweeping past each end as a "sail".
con=mat('con',.62,.7,noise_amt=.1,scale=.4); steel=mat('steel',.3,.4,.6); wood=mat('fir',.4,.5,noise_amt=.2,scale=2); dark=mat('dark',.05,.3)
glass=mat('glass',.35,.05,.75); XF=11
def sec(t,s):  # t along (0 near sail..1 far), s up 0..1
    y=20+t*126; bulge=math.sin(math.pi*min(1,max(0,t*.94+.05)))**.6
    z0=4.6; z1=z0+8+9.5*bulge
    if t<.12: z1+= (1-t/.12)**1.2*4.5; y-=(1-t/.12)*(s-.3)*6
    x=XF-.4-2.3*math.sin(math.pi*(.12+.62*s))*bulge+s*s*3.4*(1-.5*(t<.12))
    if t<.12: k=1-t/.12; x+=6.2*k-1.2*k*s; y+=1.6*k
    return (x,y,z0+(z1-z0)*s)
NT,NS=126,14
def gm():
    m=bpy.data.materials.new('gm'); m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    g=n.new('ShaderNodeNewGeometry'); w=n.new('ShaderNodeTexWhiteNoise'); l.new(g.outputs['Random Per Island'],w.inputs[1]) if w.inputs.get('W') and False else None
    r=n.new('ShaderNodeMapRange'); r.inputs[3].default_value=.10; r.inputs[4].default_value=.42; l.new(g.outputs['Random Per Island'],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Metallic'].default_value=.85; b.inputs['Roughness'].default_value=.05
    if NIGHT: b.inputs['Emission Color'].default_value=(1,1,1,1); r2=n.new('ShaderNodeMapRange'); r2.inputs[3].default_value=.25; r2.inputs[4].default_value=1.0; l.new(g.outputs['Random Per Island'],r2.inputs[0]); l.new(r2.outputs[0],b.inputs['Emission Strength'])
    return m
v=[];f=[]
for i in range(NT):
    for j in range(NS):
        k=len(v); v+=[sec(a/NT,b/NS) for a,b in ((i,j),(i+1,j),(i+1,j+1),(i,j+1))]; f.append((k,k+1,k+2,k+3))
mesh('glass',v,f,gm())
fr=Batch(steel); rib=Batch(wood); off=lambda p,d:(p[0]-d,p[1],p[2])
for i in range(NT+1):
    for j in range(NS): 
        a,b=off(sec(i/NT,j/NS),.05),off(sec(i/NT,(j+1)/NS),.05); fr.beam(a,b,.09 if i%3 else .2,.1)
        if i%3==0: rib.beam(off(a,-.5),off(b,-.5),.22,.6)
for j in range(NS+1):
    for i in range(NT): fr.beam(off(sec(i/NT,j/NS),.05),off(sec((i+1)/NT,j/NS),.05),.1 if j%NS else .34)
# braces across the free-standing sail
for a,b in (((0,0),(.1,.55)),((.1,.0),(0,.6)),((0,.55),(.11,1)),((.11,.5),(0,1)),((0,.3),(.11,.3)),((0,.72),(.11,.72))): fr.beam(off(sec(*a),-.7),off(sec(*b),-.5),.3)
fr.done(); rib.done()
bd=Batch(con); bd.box(XF+9.5,XF+45,24,40,0,17); bd.box(XF+4.5,XF+45,40,150,0,17); bd.box(XF+8,XF+45,8,24,0,12.5); bd.box(XF+7.5,XF+45,7.6,24,4.3,4.8); bd.done()
jn=Batch(mat('jn',.25,.8)); 
for i in range(9): jn.box(XF+7.96,XF+8,8+i*1.9,8.03+i*1.9,4.8,12.5)
for i in range(14): jn.box(XF+8+i*2.6,XF+8.03+i*2.6,7.96,8,0,12.5)
jn.box(XF+7.96,XF+45,7.95,8,8.6,8.64); jn.done()
rf=Batch(mat('rf',.5,.6)); 
for i in range(7): x=XF+12+i*4.4; rf.pts([(x,9,12.5),(x+4,9,12.5),(x+4,24,12.5),(x,24,12.5),(x+3.4,9,15.4),(x+4,9,15.4),(x+4,24,15.4),(x+3.4,24,15.4)])
rf.done()
bt=Batch(mat('bt',.45,.35,.5)); bt.box(XF+16,XF+44,40,72,17,34); bt.done(); bl=Batch(dark)
for i in range(6): bl.box(XF+15.95,XF+16,42+i*5,45+i*5,20,31)
bl.done()
# ground floor glazing under the hull
gf=Batch(mat('shop',.08,.08,emit=.5 if NIGHT else .02)); gf.box(XF+2.9,XF+3,24,146,.2,4.2); gf.done(); gm2=Batch(steel)
for i in range(50): gm2.box(XF+2.8,XF+3,24+i*2.5,24.1+i*2.5,0,4.4)
for i in range(16): gm2.beam((XF+1.0,27+i*8,0),(XF+.6,27+i*8,4.7),.28)
gm2.done(); sf=Batch(mat('soffit',.35,.6)); sf.box(XF-1.6,XF+3,21,146,4.35,4.6); sf.done()
# road, sidewalks, rails
mesh('road',[(-11,-12,0),(XF-5,-12,0),(XF-5,400,0),(-11,400,0)],[(0,1,2,3)],mat('road',.13,.55,noise_amt=.35,scale=1.6,bump=.12))
sw=Batch(mat('walk',.5,.75,noise_amt=.15,scale=1.5)); sw.box(XF-5,XF+60,-12,400,-.1,.16); sw.box(-60,-11,-12,400,-.1,.16); sw.done()
sj=Batch(mat('sj',.2,.8)); 
for i in range(80): sj.box(XF-5,XF+8,-10+i*1.8,-9.97+i*1.8,.16,.165); sj.box(-17,-11,-10+i*1.8,-9.97+i*1.8,.16,.165)
for x in (XF-3.2,XF-1.4,XF+.4): sj.box(x,x+.03,-12,130,.16,.165)
sj.done()
slab=Batch(mat('tslab',.3,.6,noise_amt=.25,scale=2)); rl=Batch(mat('rl',.85,.15,1))
for c in (-8.3,-4.7):
    slab.box(c-1.25,c+1.25,-12,300,0,.012)
    for q in (-.75,.75): rl.box(c+q-.05,c+q+.05,-12,300,.0,.03)
slab.done(); rl.done()
zb=Batch(mat('paint',.8,.6))
for i in range(15): zb.box(-10.7+i*1.1,-10.15+i*1.1,14.5,17.5,.013,.02)
zb.done()
# old shopfront houses across the road
gl2=mat('hw',.05,.1,emit=.0); hl=mat('hwl',.9,emit=1.1); y=13; hs=[Batch(mat(f'br{i}',c,.8,noise_amt=.2,scale=5)) for i,c in enumerate((.22,.34,.5,.16))]; tr=Batch(mat('trim',.75,.6)); gw=Batch(gl2); gwl=Batch(hl)
while y<190:
    w=R.choice((5,5.5,6.2,7)); h=R.uniform(8.5,12.5); b=hs[R.randrange(4)]; b.box(-31,-17,y,y+w,0,h)
    tr.box(-17.02,-16.65,y,y+w,h-.35,h); tr.box(-17.02,-16.7,y,y+w,3.5,3.95)
    if R.random()<.55: b.pts([(-26,y+.2,h),(-17,y+.2,h),(-17,y+w-.2,h),(-26,y+w-.2,h),(-26,y+w/2-.1,h+2.8),(-17,y+w/2-.1,h+2.8),(-17,y+w/2+.1,h+2.8),(-26,y+w/2+.1,h+2.8)])
    for fl in range(2):
        for k in range(3):
            yy=y+w*(k+.5)/3; z=4.6+fl*2.9
            if z+1.8<h-.3: tr.box(-17.02,-16.93,yy-.6,yy+.6,z-.12,z+1.9); (gwl if NIGHT and R.random()<.5 else gw).box(-17.02,-16.91,yy-.47,yy+.47,z,z+1.75)
    (gwl if NIGHT and R.random()<.6 else gw).box(-17.02,-16.95,y+.35,y+w-.35,.6,3.3); y+=w+.05
for b in hs+[tr,gw,gwl]: b.done()
# distant towers
tw=Batch(mat('far',.6,.7)); 
for i in range(26): x=R.uniform(-60,75);h=R.uniform(26,80);yy=R.uniform(210,330); tw.box(x,x+15,yy,yy+15,0,h); [tw.box(x-.3,x+15.3,yy-.3,yy,z*4,z*4+1.3) for z in range(int(h/4))]
tw.done()
# streetcar coming up the near-left track
CX,CY=-8.3,8.6
body=mat('scb',.42,.25,.1); wht=mat('scw',.85,.3); sg=mat('scg',.03,.05)
def car(n0,n1,front):
    v=[];f=[];N=40;prof=[(1.27,.35),(1.27,1.0),(1.27,2.2),(1.24,2.9),(1.1,3.3),(.8,3.5),(0,3.56)]; ring=[(-x,z) for x,z in prof]+[(x,z) for x,z in prof[::-1][1:]]
    st=[(n0+q*1.5 if front else n0+q*.01, .74+.26*(1-(1-q)**2.2)**.5 if front else 1, (1-q)) for q in [i/14 for i in range(15)]]+[(n1,1,0)]
    for y0,k,q in st:
        for x,z in ring: v.append((CX+x*k,y0+(z-.35)**2*.075*(1 if front else 0)*(1 if y0<n1 else 0),z if z<3 else 3+(z-3)*(1-.25*q)))
    M=len(ring)
    for i in range(len(st)-1): f+=[(i*M+j,(i+1)*M+j,(i+1)*M+j+1,i*M+j+1) for j in range(M-1)]
    f.append(tuple(range(M))); return mesh('car',v,f,body,smooth=False)
for i in range(5): car(CY+i*6.1,CY+i*6.1+5.7,i==0)
be=Batch(sg); 
for i in range(4): be.box(CX-1.18,CX+1.18,CY+5.6+i*6.1,CY+6.2+i*6.1,.4,3.35)
for i in range(5):
    a=CY+i*6.1+(1.9 if i==0 else .4); be.box(CX+1.262,CX+1.285,a,CY+i*6.1+5.4,1.25,2.75); be.box(CX-1.285,CX-1.262,a,CY+i*6.1+5.4,1.25,2.75)
be.box(CX-1.2,CX+1.2,CY+.4,CY+30,.08,.36); be.done(.01)
def fx(y0,z): return CY+(z-.35)**2*.075-.02
ws=Batch(sg); ws.pts([(CX-.9,fx(0,1.35)-.03,1.35),(CX+.9,fx(0,1.35)-.03,1.35),(CX+.9,CY+.5,1.35),(CX-.9,CY+.5,1.35),(CX-.88,fx(0,2.75)-.03,2.75),(CX+.88,fx(0,2.75)-.03,2.75),(CX+.88,CY+1,2.75),(CX-.88,CY+1,2.75)]); ws.done(.05)
wb=Batch(wht); wb.box(CX-.92,CX+.92,CY-.03,CY+.1,.95,1.2); wb.done(.02)
hd=mat('head',1,emit=14); 
for m in (-1,1): o=lathe([(0,-.01),(.13,-.01),(.13,.05)],(0,0,0),hd,24); o.rotation_euler=(math.pi/2,0,0); o.location=(CX+m*.68,CY-.03,.8)
pn=Batch(steel); pn.beam((CX,CY+9,3.5),(CX,CY+7.6,4.6),.06); pn.beam((CX,CY+7.6,4.6),(CX,CY+9,5.7),.06); pn.beam((CX-.7,CY+9,5.72),(CX+.7,CY+9,5.72),.06); pn.box(CX-.6,CX+.6,CY+7,CY+12,3.5,3.75); pn.done()
# overhead wires and poles, bare lamp standards
wr=Batch(dark)
for c in (-8.3,-4.7): wr.beam((c,-12,5.76),(c,300,5.76),.035)
for i in range(9):
    y=22+i*17 if i else 9.5; 
    for x in (-11.8,XF-4.3): 
        wr.beam((x,y,0),(x,y,8.6),.2); wr.beam((x,y,8.4),(x+(-1 if x>0 else 1)*2.6,y,9.0),.09); q=x+(-1 if x>0 else 1)*3; wr.box(q-.45,q+.45,y-.14,y+.14,8.92,9.08)
    wr.beam((-11.8,y,7.0),(-6.5,y,5.9),.03); wr.beam((-6.5,y,5.9),(XF-4.3,y,7.0),.03)
wr.done()
# trees by the corner
T=[tree_mesh(i,7,7000,.17) for i in (4,5)]
for i,(x,y) in enumerate([(XF+5,4),(XF+9.5,2.5),(XF+14,5.5),(-13.6,17),(-13.6,29),(-13.6,46),(-13.6,63)]): put(T[i%2],(x,y,.15),R.uniform(.62,.85),i)
if NIGHT:
    world(.05)
    for i in range(5): area((3,6+i*17,8.7),(3,6+i*17,0),1,260)
    area((XF+4,0,5),(XF+10,9,6),4,300)
else: world(.75); sun(-118,42,4.2)
if TALL: cam((-3,-2.5,1.8),(8,30,1.8),.62,(.0,.36))
else: cam((-3,-3,1.9),(4.2,32,1.9),.74,(0,.17))
render('ago',.6 if NIGHT else -.2)
