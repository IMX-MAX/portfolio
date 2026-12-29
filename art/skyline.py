from common import *
R=random.Random(4)
def tower_mat(i,base,glass,fx,fz,frame):
    m=bpy.data.materials.new(f't{i}'); m.use_nodes=True; n=m.node_tree.nodes;l=m.node_tree.links; b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],s.inputs[0])
    def M(op,a,c=None):
        x=n.new('ShaderNodeMath'); x.operation=op
        for k,z in enumerate((a,c)):
            if z is None: continue
            if isinstance(z,(int,float)): x.inputs[k].default_value=z
            else: l.new(z,x.inputs[k])
        return x.outputs[0]
    u=M('DIVIDE',M('ADD',s.outputs[0],s.outputs[1]),fx); v=M('DIVIDE',s.outputs[2],fz)
    win=M('MULTIPLY',M('GREATER_THAN',M('FRACT',u),frame),M('GREATER_THAN',M('FRACT',v),.34))
    cx=n.new('ShaderNodeCombineXYZ'); l.new(M('FLOOR',u),cx.inputs[0]); l.new(M('FLOOR',v),cx.inputs[1]); cx.inputs[2].default_value=i
    w=n.new('ShaderNodeTexWhiteNoise'); l.new(cx.outputs[0],w.inputs[0])
    val=M('ADD',M('MULTIPLY',win,glass-base),base); col=M('MULTIPLY',val,M('ADD',M('MULTIPLY',w.outputs[0],.5),.75)); l.new(col,b.inputs['Base Color'])
    l.new(M('SUBTRACT',.75,M('MULTIPLY',win,.6)),b.inputs['Roughness'])
    if NIGHT:
        b.inputs['Emission Color'].default_value=(1,1,1,1); l.new(M('MULTIPLY',M('MULTIPLY',win,M('GREATER_THAN',w.outputs[0],.74)),M('MULTIPLY',w.outputs[0],1.6)),b.inputs['Emission Strength'])
    return m
mats=[tower_mat(i,*p) for i,p in enumerate([(.6,.1,5,4.6,.35),(.8,.16,7,5,.5),(.16,.04,5,4.6,.2),(.5,.12,16,4.6,.1),(.85,.25,5.5,5,.55),(.28,.07,6,4.6,.25),(.7,.1,22,4.6,.06),(.42,.16,5,9,.3)])]
bat=[Batch(m) for m in mats]
def bld(x,y,w,d,h,mi=None,steps=None):
    b=bat[R.randrange(len(bat)) if mi is None else mi]; steps=R.random()<.45 if steps is None else steps
    if steps: 
        z=h*R.uniform(.55,.85); b.box(x-w/2,x+w/2,y,y+d,0,z); q=R.uniform(.55,.8); b.box(x-w*q/2,x+w*q/2,y+d*.1,y+d*.9,z,h)
    else: b.box(x-w/2,x+w/2,y,y+d,0,h)
    roof.box(x-w*.22,x+w*.18,y+d*.2,y+d*.7,h,h+R.uniform(5,12))
    if R.random()<.18: roof.beam((x,y+d/2,h),(x,y+d/2,h+R.uniform(20,45)),1.6)
roof=Batch(mat('roof',.4,.8))
# low waterfront, then condo rows, then the financial core to the right (east)
for x in range(-1300,1500,46): bld(x+R.uniform(-10,10),1760+R.uniform(0,60),R.uniform(28,44),30,R.uniform(12,38),steps=False)
for row,(y,lo,hi) in enumerate([(1850,50,125),(1980,70,165),(2150,60,190),(2400,70,200)]):
    x=-1500
    while x<1700:
        core=math.exp(-((x-430)/330)**2); west=math.exp(-((x+430)/300)**2)
        if not (-640<x<-330 and row<2): bld(x,y+R.uniform(-30,60),R.uniform(24,42),R.uniform(26,40),R.uniform(lo,hi)*(.45+.75*max(core,west*.75)))
        x+=R.uniform(38,74)
for x,y,w,d,h,mi in [(300,2120,58,58,298,1),(392,2150,54,60,275,5),(250,2070,48,48,223,2),(465,2060,46,46,239,0),(520,2140,52,50,261,6),(345,2030,40,40,183,2),(585,2080,44,44,208,3),(640,2020,38,40,170,4),(180,2100,40,40,187,7),(700,2130,40,40,196,0),(430,1960,38,38,152,3),(560,1940,36,36,140,6),(770,2040,36,36,150,1)]: bld(x,y,w,d,h,mi,steps=R.random()<.4)
for b in bat: b.done()
roof.done()
# CN Tower: three-legged shaft, pod, SkyPod, mast
T=(-520,1990,0); con=mat('con',.72,.7,noise_amt=.12,scale=.05); dark=mat('dk',.06,.2); white=mat('wh',.85,.5)
tri=lambda a,z:1-.42*(.5-.5*math.cos(3*a))*max(0,1-z/420)
lathe([(33,0),(26,40),(20.5,100),(16.5,170),(13.5,250),(11.5,330),(10.5,345)],T,con,96,shape=tri)
lathe([(10,330),(17,334),(24,338),(25.5,342),(24,346)],T,white); lathe([(24,346),(24.4,347),(24.4,352),(24,353)],T,dark)
lathe([(24,353),(25,354),(25,357),(23,358)],T,white); lathe([(23,358),(22.6,359),(22,364)],T,dark); lathe([(22,364),(22,366),(12,371),(7.5,374),(6.6,440),(6,446)],T,con)
lathe([(6,444),(9.2,447),(9.2,449)],T,white); lathe([(9.2,449),(9,454)],T,dark); lathe([(9,454),(7,458),(4,460)],T,white)
lathe([(3.6,460),(3.2,495),(2.3,496),(2,525),(1.2,526),(.9,553),(0,554)],T,white,24)
# Rogers Centre with its ribbed roof
D=(-660,1900,0); lathe([(103,0),(105,30),(103,34)],D,mat('rc',.6,.7),96)
v=[(102*math.cos(a)*math.cos(e),102*math.sin(a)*math.cos(e),34+50*math.sin(e)) for e,a in []]
lathe([(103*math.cos(e),34+52*math.sin(e)) for e in [i*math.pi/2/14 for i in range(15)]],D,white,96)
rb=Batch(mat('rib',.35,.7))
for k in range(-4,5):
    pr=[(D[0]+k*21,D[1]-math.sqrt(max(0,103**2-(k*21)**2))*math.cos(t),34+52*math.sin(t)*math.sqrt(max(0,1-(k*21/103)**2))+.8) for t in [i*math.pi/2/12 for i in range(13)]]
    for p,q in zip(pr,pr[1:]): rb.beam(p,q,2.2)
rb.done()
# lake
m=bpy.data.materials.new('lake'); m.use_nodes=True; n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.05,.05,.05,1); b.inputs['Roughness'].default_value=.06
g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.05,.16,1); l.new(g.outputs['Position'],mp.inputs[0]); t=n.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=7; t.inputs['Scale'].default_value=1; l.new(mp.outputs[0],t.inputs[0]); p=n.new('ShaderNodeBump'); p.inputs['Strength'].default_value=.55; p.inputs['Distance'].default_value=3; l.new(t.outputs[0],p.inputs['Height']); l.new(p.outputs[0],b.inputs['Normal'])
mesh('lake',[(-6000,-200,0),(6000,-200,0),(6000,1745,0),(-6000,1745,0)],[(0,1,2,3)],m)
mesh('land',[(-6000,1745,2),(6000,1745,2),(6000,9000,2),(-6000,9000,2)],[(0,1,2,3)],mat('land',.3,.9)); 
# a sailboat on the right, an island ferry on the left
def sail(x,y,s):
    k=Batch(white); k.pts([(x-5*s,y,1.2*s),(x+6*s,y,1.2*s),(x+5*s,y+2*s,0),(x-4*s,y+2*s,0),(x-5*s,y,1.8*s),(x+7*s,y,1.8*s),(x+7*s,y+2*s,1.8*s),(x-5*s,y+2*s,1.8*s)]); k.done()
    mesh('sail',[(x,y+s,3*s),(x-5*s,y+1.2*s,3*s),(x,y+s,19*s),(x+.4*s,y+s,2.6*s),(x+6.5*s,y+.6*s,2.4*s),(x+.4*s,y+s,16*s)],[(0,1,2),(3,4,5)],white); z=Batch(dark); z.beam((x+.1,y+s,1),(x+.1,y+s,20*s),.25*s); z.done()
sail(150,620,1.6); sail(265,980,1.5); sail(-300,1300,1.4)
if NIGHT: world(.05); sun(150,50,.12)
else: world(.55); sun(238,30,4.6)
if TALL: cam((-60,-60,16),(-60,2000,16),.8,(0,.43))
else: cam((0,-60,16),(0,2000,16),2.05,(0,.22))
render('skyline',0.5 if NIGHT else -.35)
