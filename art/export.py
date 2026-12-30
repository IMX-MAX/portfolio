"""Saves the solid shapes of a scene for the flights (flight.js): python export.py subway ../assets/places
Same code as the pictures, so the two line up exactly. Leaves, grass and stones stay behind; trees are saved as spots to plant."""
import sys, types, os, struct, gzip, math
import common, bpy
from mathutils import Vector
NAME, OUT = sys.argv[1:3]
UNIT = {'valley': .03, 'ago': .015}.get(NAME, .005)
SKIP = {'bumps', 'grass', 'under'} | {'subway': {'end', 'over'}, 'valley': {'riv'}}.get(NAME, set())
tone, items, trees = {}, [], []          # material name -> (tone, kind); (object, material, boxes, faces); trees
known = {'con': (.42, 0), 'face': (.10, 2), 'gm': (.24, 2)}
def look(m):
    n = m.name.split('.')[0] if m else ''
    return tone.get(m.name if m else '', known.get(n, (.5, 0)))
C = types.ModuleType('common'); C.__dict__.update(common.__dict__)
def mat(name, c=.5, rough=.7, metal=0, emit=0, **k):
    m = common.mat(name, c, rough, metal, emit, **k)
    if m.name not in tone: tone[m.name] = (c, 1 if emit > .3 else 2 if rough < .11 else 0)   # 0 plain, 1 lit, 2 glass
    return m
def mesh(name, v, f, m=None, uv=None, smooth=False):
    o = common.mesh(name, v, f, m, uv, smooth)
    if name not in SKIP: items.append((o, m, None, (v, f)))
    return o
class Batch(common.Batch):
    def __init__(s, m): super().__init__(m); s.boxes = []; s.odd = []
    def pts(s, p): s.odd.append([tuple(q) for q in p]); s.v += p
    def box(s, *b): s.boxes.append(b); s.v += [(b[0], b[2], b[4])]
    def done(s, bevel=0):
        o = bpy.data.objects.new('batch', None); common.COL.objects.link(o)
        if NAME == 'subway' and s.m.name == 'bump': return o
        items.append((o, s.m, s.boxes, s.odd)); return o
def lathe(prof, c, m, n=64, smooth=True, shape=None):
    n = min(n, 20); v = []; f = []
    for r, z in prof:
        for i in range(n):
            a = 2*math.pi*i/n; q = r*(shape(a, z) if shape else 1); v.append((c[0]+q*math.cos(a), c[1]+q*math.sin(a), c[2]+z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    return mesh('lathe', v, f, m)
def tree_mesh(seed, h=9, *a, **k): return ['tree', h]
def put(d, p, s=1, rot=0): trees.append((*p, d[1]*s))
def render(*a): pass
C.mat, C.mesh, C.Batch, C.lathe, C.tree_mesh, C.put, C.render = mat, mesh, Batch, lathe, tree_mesh, put, render
sys.modules['common'] = C; here = os.path.dirname(os.path.abspath(__file__))
src = open(f'{here}/{NAME}.py').read()
src = src.replace('nx,ny=200,200', 'nx,ny=80,90')            # coarser valley floor
exec(compile(src, NAME, 'exec'), {'__file__': f'{here}/{NAME}.py', '__name__': 'scene'})
bpy.context.view_layer.update()
# The far end of the platform is built by flight code, so its middle stops there
gone = lambda x, y: NAME == 'subway' and y > 102 and abs(x) < 3.7
worst = [0]
def q(x):
    worst[0] = max(worst[0], abs(x)); return max(-32767, min(32767, round(x/UNIT)))
boxes, tris = {}, {}
def tri(key, P):
    if gone(sum(p[0] for p in P)/len(P), sum(p[1] for p in P)/len(P)): return
    for i in range(1, len(P)-1): tris.setdefault(key, []).extend(q(c) for p in (P[0], P[i], P[i+1]) for c in p)
for o, m, b, rest in items:
    key = look(m); M = o.matrix_world; still = M == M.Identity(4); T = (lambda p: p) if still else (lambda p: tuple(M @ Vector(p)))
    if b is not None:
        for x0, x1, y0, y1, z0, z1 in b:
            if still:
                x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1)); z0, z1 = sorted((z0, z1))
                if gone((x0+x1)/2, (y0+y1)/2): continue
                boxes.setdefault(key, []).extend((q((x0+x1)/2), q((y0+y1)/2), q(z0), max(1, q(x1-x0)), max(1, q(y1-y0)), max(1, q(z1-z0))))
            else: rest = rest + [[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]]
        for P in rest:
            P = [T(p) for p in P]
            for f in common.CUBE: tri(key, [P[i] for i in f])
    else:
        v, f = rest
        for face in f: tri(key, [T(v[i]) for i in face])
# File: unit; then groups of (kind of shape, tone, look, how many numbers) + whole numbers
raw = struct.pack('<ff', UNIT, 0); n = [0, 0]
for shape, groups in enumerate((boxes, tris)):
    for (c, kind), d in sorted(groups.items()):
        raw += struct.pack('<BBHI', shape, round(c*255), kind, len(d)) + struct.pack(f'<{len(d)}h', *d); raw += b'\0'*(-len(raw) % 4); n[shape] += len(d)//(6 if shape == 0 else 9)
d = [q(x) for t in trees for x in t]; raw += struct.pack('<BBHI', 2, 0, 0, len(d)) + struct.pack(f'<{len(d)}h', *d)
z = gzip.compress(raw, 9); open(f'{OUT}/{NAME}.bin', 'wb').write(z)
if worst[0] > 32767*UNIT: print('CUT OFF: reaches', worst[0], 'm')
print(NAME, 'boxes', n[0], 'triangles', n[1], 'trees', len(trees), 'groups', len(boxes)+len(tris), 'raw', len(raw)//1024, 'KB, saved', len(z)//1024, 'KB')
