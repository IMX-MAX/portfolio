# Lists every box in skyline.py for the opening flight: python city.py ../assets/places/city.json
import sys,json,os
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1]; sys.argv=['x']; src=open(HERE+'/skyline.py').read()
sys.path.insert(0,HERE)
src=src.replace("render('skyline'","None and render('skyline'").replace("roof.done()\n","DUMP()\nroof.done()\n",1)
def DUMP():
    out=[]
    for i,b in enumerate(G['bat']+[G['roof']]):
        for k in range(0,len(b.v),8):
            p=b.v[k:k+8]; lo=[min(q[a] for q in p) for a in range(3)]; hi=[max(q[a] for q in p) for a in range(3)]
            out.append([i]+[round(v) for a,v in enumerate(lo)]+[max(1,round(h-l)) for h,l in zip(hi,lo)])
    print('N',len(out)); json.dump(out,open(OUT,'w'),separators=(',',':'))
G={'DUMP':DUMP,'__name__':'m','__file__':HERE+'/skyline.py'}
exec(compile(src,'s','exec'),G)
