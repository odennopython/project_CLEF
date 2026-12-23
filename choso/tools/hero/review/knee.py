import bpy
import sys,os,pickle; os.environ['CHOSO_HERO']=os.getcwd(); sys.path.insert(0,'/home/user/project_CLEF/choso/tools/hero')
import numpy as np
from geo import *
from scipy.spatial import cKDTree
K=pickle.load(open('c/kit_player.pkl','rb')); J={k:np.array(v,float) for k,v in K.J.items()}; B=BONES.index
sk=[d for d in K.p if d['name'].startswith('skirt')]; kn=[d for d in K.p if d['name'][:3] in('pol','plL','plR','kwL','kwR','ksL','ksR') or d['name'][:4]=='cuis']
def W0(d): return d['lw'] if d.get('lw') is not None else sum(np.eye(len(BONES))[B(k)]*w for k,w in d['w'].items())[None].repeat(len(d['lv']),0)
def pose(v,W,n,a,ab,k):
    s=1 if n=='L' else -1; T=rotv([0,0,1],s*ab)@rotv([1,0,0],-a); S=T@rotv([1,0,0],k); t=J['thigh'+n]; h=J['shin'+n]; hp=T@(h-t)+t
    o=v*(1-W[:,[B('thigh'+n),B('shin'+n),B('foot'+n),B('toe'+n)]].sum(1))[:,None]; return o+W[:,[B('thigh'+n)]]*((v-t)@T.T+t)+W[:,[B('shin'+n),]]*((v-h)@S.T+hp)
def skirt(P,hi,lo,smax,wd,top=1.02,k=.82):
    W=np.zeros((len(P),len(BONES))); t=ss(top,top-.24,P[:,1])*min(k*1.17,1.); l=ss(-wd,wd,P[:,0]); s=ss(hi,lo,P[:,1])*smax; W[:,B('hips')]=1-t
    for n,a in(('L',l),('R',1-l)): W[:,B('thigh'+n)]=t*a*(1-s); W[:,B('shin'+n)]=t*a*s
    return W
from mathutils.bvhtree import BVHTree
def out(f):
    r=[]
    for n in 'LR':
        nm=lambda d:d['name'].rstrip('0123456789')[-1]
        P=np.concatenate([d['lv'] for d in kn if nm(d)==n]); Wp=np.concatenate([W0(d) for d in kn if nm(d)==n]); s=1 if n=='L' else -1
        for a,ab,k in((1.0,.15,.9),(1.0,.35,.5),(1.3,.1,1.6),(.6,.3,.9),(.5,.1,.2)):
            p=pose(P,Wp,n,a,ab,k); V=[];Q=[];o=0
            for d in sk: x=pose(d['lv'],f(d['lv']),n,a,ab,k); V.append(x); Q.append(d['lq']+o); o+=len(x)
            bv=BVHTree.FromPolygons([tuple(x) for x in np.concatenate(V)],[tuple(x) if x[2]!=x[3] else tuple(x[:3]) for x in np.concatenate(Q).tolist()])
            T=rotv([0,0,1],s*ab)@rotv([1,0,0],-a); A=J['thigh'+n]; H=T@(J['shin'+n]-A)+A; ax=nz(H-A); L=np.linalg.norm(H-A); c=A+np.clip((p-A)@ax,0,L)[:,None]*ax; m=[0]*4; cnt=0
            for q,c_,p0 in zip(p[::2],c[::2],P[::2]):
                e=q-c_; l=np.linalg.norm(e); h=bv.ray_cast(tuple(c_),tuple(e/l),.4)
                if h[0] is not None and h[3]<l: b_=min(3,int(np.searchsorted([.52,.62,.72],p0[1]))); m[b_]=max(m[b_],round((l-h[3])*1000)); cnt+=1
            r.append(m)
    return r
print('段: 膝下/膝/腿下/腿上 (mm)')
for a in((.40,.2,.3,.045),(.38,.18,.2,.045),(.34,.16,.2,.045)): print(a,[x[1] for x in out(lambda P:skirt(P,*a,top=1.03,k=.90))])
