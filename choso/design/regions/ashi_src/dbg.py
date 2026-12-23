import sys; sys.argv=['root/tools/audit_world.py','--only','ashi','--root','root']
s=open('root/tools/audit_world.py').read(); i=s.index("if Z is not None and gates and reach is not None:"); src=s[:i].replace("os.path.dirname(os.path.abspath(__file__))+'/..'","'root'")
exec(src)
from PIL import Image
S0=next(s for s in S if s['id']=='ashi_miya')
import inspect
z=zones(S0,True)
# lab を取り直す
code=src[src.index('def zones(s,strict):'):]; code=code.replace("return dict(lb=lb","globals().update(LAB=lab,EDGE=set(map(int,edge[ok&(edge>0)])),FREE=free); return dict(lb=lb"); exec(code)
for st in(True,False):
    z=zones(S0,st); L=LAB; ed=EDGE; print(st,'縁の区画',len(ed)); 
    im=np.zeros(L.shape+(3,),np.uint8); im[L>0]=(120,120,120); im[np.isin(L,list(ed))]=(60,200,90)
    for o,g in gates:
        if o is S0: x,zz=world(o,g); R=min(S0['r']+30,150); a,b=int((zz-S0['z']+R)*2),int((x-S0['x']+R)*2); im[a-3:a+4,b-3:b+4]=(255,0,255)
    Image.fromarray(im).save(f'miya_{st}.png'); print([ (g['id'],f,b) for o,g,f,b in z['gates']])
