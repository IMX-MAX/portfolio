import bpy, math, random, sys, time
from mathutils import Vector, noise
ARGS=dict(a.split('=') for a in sys.argv[1:] if '=' in a)
NIGHT=ARGS.get('night')=='1'; TALL=ARGS.get('tall')=='1'; Q=float(ARGS.get('q','0.5')); SPP=int(ARGS.get('spp','24'))
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; COL=S.collection
_m={}
def mat(name,c=.5,rough=.7,metal=0,emit=0,noise_amt=0,scale=1,bump=0,trans=0):
    if name in _m: return _m[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(c,c,c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if trans: b.inputs['Transmission Weight'].default_value=trans; b.inputs['IOR'].default_value=1.1
    if emit: b.inputs['Emission Color'].default_value=(1,1,1,1); b.inputs['Emission Strength'].default_value=emit
    if noise_amt or bump:
        g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=8; t.inputs['Roughness'].default_value=.65
        l.new(g.outputs['Position'],t.inputs['Vector'])
        if noise_amt:
            r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7
            r.inputs['To Min'].default_value=c*(1-noise_amt); r.inputs['To Max'].default_value=min(1,c*(1+noise_amt)); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            p=n.new('ShaderNodeBump'); p.inputs['Strength'].default_value=min(1,bump); p.inputs['Distance'].default_value=bump/scale; l.new(t.outputs[0],p.inputs['Height']); l.new(p.outputs[0],b.inputs['Normal'])
    _m[name]=m; return m
def mesh(name,v,f,m=None,uv=None,smooth=False):
    d=bpy.data.meshes.new(name); d.from_pydata(v,[],f); d.update()
    if uv:
        u=d.uv_layers.new()
        for lp in d.loops: u.data[lp.index].uv=uv[lp.vertex_index]
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    if m: d.materials.append(m)
    o=bpy.data.objects.new(name,d); COL.objects.link(o); return o
CUBE=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
class Batch:
    """many boxes/beams in one mesh"""
    def __init__(s,m): s.v=[];s.f=[];s.m=m
    def pts(s,p):
        k=len(s.v); s.v+=p; s.f+=[tuple(i+k for i in q) for q in CUBE]
    def box(s,x0,x1,y0,y1,z0,z1): s.pts([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])
    def beam(s,a,b,w,h=None):
        a=Vector(a);b=Vector(b);h=h or w; d=(b-a).normalized(); up=Vector((0,0,1)) if abs(d.z)<.95 else Vector((0,1,0))
        r=d.cross(up).normalized()*w/2; u=r.cross(d).normalized()*h/2
        s.pts([tuple(p) for p in (a-r-u,a+r-u,b+r-u,b-r-u,a-r+u,a+r+u,b+r+u,b-r+u)])
    def done(s,bevel=0):
        o=mesh('batch',s.v,s.f,s.m)
        if bevel: q=o.modifiers.new('b','BEVEL'); q.width=bevel; q.segments=2
        return o
def lathe(prof,c,m,n=64,smooth=True,shape=None):
    v=[];f=[]
    for r,z in prof:
        for i in range(n):
            a=2*math.pi*i/n; q=r*(shape(a,z) if shape else 1); v.append((c[0]+q*math.cos(a),c[1]+q*math.sin(a),c[2]+z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    return mesh('lathe',v,f,m,smooth=smooth)
def sun(az,el,power,angle=1.5):
    d=bpy.data.lights.new('s','SUN'); d.energy=power; d.angle=math.radians(angle); o=bpy.data.objects.new('s',d); COL.objects.link(o)
    a=math.radians(az);e=math.radians(el); v=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def area(p,to,size,power,sy=None):
    d=bpy.data.lights.new('a','AREA'); d.energy=power; d.size=size
    if sy: d.shape='RECTANGLE'; d.size_y=sy
    o=bpy.data.objects.new('a',d); COL.objects.link(o); o.location=p; o.rotation_euler=(Vector(p)-Vector(to)).to_track_quat('Z','Y').to_euler(); return o
def world(v,hor=None):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(v,v,v,1)
def cam(p,look,f,shift=(0,0)):
    """f = focal length as a fraction of image height"""
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); COL.objects.link(o); S.camera=o; o.location=p
    o.rotation_euler=(Vector(p)-Vector(look)).to_track_quat('Z','Y').to_euler()
    W,H=(900,1600) if TALL else (1600,1000)
    d.sensor_fit='HORIZONTAL'; d.sensor_width=36; d.lens=36*f*H/W; d.shift_x=shift[0]*H/W; d.shift_y=shift[1]*H/W; d.clip_end=20000
    S.render.resolution_x=int(W*Q); S.render.resolution_y=int(H*Q)
def render(name,exposure=0):
    S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_denoising=True; S.cycles.max_bounces=6; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False
    S.render.film_transparent=True; S.view_settings.view_transform='AgX'; S.view_settings.exposure=exposure
    S.render.threads_mode='AUTO'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
    S.render.filepath=f"{__import__('os').path.dirname(__file__)}/out/{name}{'-night' if NIGHT else ''}{'-tall' if TALL else ''}.png"
    t=time.time(); bpy.ops.render.render(write_still=True); print('RENDERED',name,round(time.time()-t,1),'s')
def tree_mesh(seed,h=9,leaves=9000,leaf=.22,m_wood=None,m_leaf=None,spread=1.0):
    R=random.Random(seed); wood=Batch(m_wood or mat('wood',.12,.9)); tips=[]
    def grow(p,d,l,r,n):
        q=p+d*l; wood.beam(p,q+d*.04*l,r*1.8)
        if n<=3: tips.append((q,l)); tips.append((p.lerp(q,.5),l))
        if n==0: return
        for i in range(3 if n>2 else R.choice((2,3))):
            a=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(.25,.6))).normalized(); grow(q,(d*.75+a*.75*spread).normalized(),l*R.uniform(.66,.84),r*.62,n-1)
    grow(Vector((0,0,0)),Vector((R.gauss(0,.05),R.gauss(0,.05),1)),h*.27,h*.022,5)
    v=[];f=[]
    for i in range(int(leaves*1.9)):
        c,l=R.choice(tips); c=c+Vector((R.gauss(0,.35),R.gauss(0,.35),R.gauss(0,.3)))*l
        a=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized(); b=a.orthogonal().normalized(); s=leaf*.72*R.uniform(.6,1.3); k=len(v)
        v+=[tuple(c-a*s),tuple(c+b*s*.5),tuple(c+a*s),tuple(c-b*s*.5)]; f.append((k,k+1,k+2,k+3))
    a=wood.done(); b=mesh('leaves',v,f,m_leaf or mat('leaf',.35,.7,noise_amt=.5,scale=.6)) if leaves else None
    for o in (a,b):
        if o: COL.objects.unlink(o)
    return [o.data for o in (a,b) if o]
def put(datas,p,s=1,rot=0):
    for d in datas:
        o=bpy.data.objects.new('i',d); COL.objects.link(o); o.location=p; o.scale=(s,s,s); o.rotation_euler=(0,0,rot)
