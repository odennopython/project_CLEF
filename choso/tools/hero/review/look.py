"""保存した形の軽い下見：python look.py 名前 出力 [lo|hi] [nocrust]"""
import bpy,os,sys,pickle; os.environ.setdefault('CHOSO_HERO',os.getcwd()); sys.path.insert(0,'/home/user/project_CLEF/choso/tools/hero')
from geo import *; from sp import shot as S,sheet as Sh
n,out,a=sys.argv[1],sys.argv[2],sys.argv[3:]; K=pickle.load(open(f'c/kit_{n}.pkl','rb')); hi='hi' in a; pal=dict(steel=(.7,.7,.75),brass=(.8,.6,.3),leather=(.5,.3,.2),wool=(.35,.42,.52),linen=(.75,.68,.5),skin=(.8,.6,.5),flesh=(.85,.62,.5),quilt=(.45,.4,.33),crust=(.85,.84,.8),barnacle=(1,.97,.9),weed=(.25,.32,.12),rope=(.65,.5,.3),hair=(.18,.16,.14),eyeball=(1,1,1),bone=(.9,.85,.7),wood=(.5,.35,.2))
def get(f):
    V=[];Q=[];Cc=[];o=0
    for d in K.p:
        if not f(d): continue
        v,q=(d['hv'],d['hq']) if hi else (d['lv'],d['lq']); V.append(v); Q.append(q+o); Cc.append(np.tile(pal.get(d['mat'],(.7,.7,.7)),(len(v),1))); o+=len(v)
    return np.concatenate(V),np.concatenate(Q),np.concatenate(Cc)
A=get(lambda d:True); B=get(lambda d:not (d.get('part') or '').startswith('crust')); H=K.J['head']; L=[]
if 'face' in a: L=[S(*[B[0],B[1]],H+V(0,-.0,.03),.34,z,0,620,B[2]) for z in(0,40,-60)]
elif 'hand' in a: L=[S(B[0],B[1],K.J['handL']+V(.03,-.05,0),.26,z,0,620,B[2]) for z in(30,100)]+[S(B[0],B[1],K.J['handR']+V(-.03,-.05,0),.26,z,0,620,B[2]) for z in(-30,-100)]
else: L=[S(X[0],X[1],(0,.93,0),1.95,z,0,560,X[2]) for X,z in((A,20),(A,-70),(A,180),(B,20),(B,-70))]
Sh(L,out)
from collections import Counter; c=Counter(); [c.update({(d.get('part') or 'body'):tris1}) for d in K.p for tris1 in [int((d['lq'][:,2]!=d['lq'][:,3]).sum()*2+(d['lq'][:,2]==d['lq'][:,3]).sum())]]; print(dict(c))
