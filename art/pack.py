
import sys,glob,os,numpy as np
from PIL import Image
D=sys.argv[1]
for f in sorted(glob.glob('out/*.png')):
    a=np.asarray(Image.open(f)).astype(float); l,m=a[...,0],a[...,3]
    lo,hi=np.percentile(l[m>200],(1,98.5)); q=np.clip((l-lo)/(hi-lo),0,1)*255; q=np.where(m<4,255,q)
    o=np.dstack([q,q,q,m]).astype('uint8'); n=os.path.basename(f)[:-4]; Image.fromarray(o).save(f'{D}/{n}.webp',quality=72,method=6,alpha_quality=60,exact=True); print(n,o.shape,os.path.getsize(f'{D}/{n}.webp')//1024,'KB',round(lo),round(hi))
