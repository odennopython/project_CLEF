"""軽い下見：四角の面を点で埋めて陰影を描く（Blender を使わない）"""
import numpy as np
from PIL import Image
def shot(V,Q,cen,w=.3,az=0,el=0,S=560,C=None,light=(-.5,.7,.6)):
    a,e=np.radians(az),np.radians(el); f=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); r=np.array([np.cos(a),0,-np.sin(a)]); u=np.cross(f,r); L=np.array(light)/np.linalg.norm(light); L=r*L[0]+u*L[1]+f*L[2]
    P=V-np.array(cen); s=S/w; B=np.stack([P@r*s+S/2,S/2-P@u*s,P@f],1); q=Q; k=(np.abs(B[q].mean(1)[:,0]-S/2)<S*.6)&(np.abs(B[q].mean(1)[:,1]-S/2)<S*.6); q=q[k]
    N=np.zeros_like(V); fn=np.cross(V[q[:,2]]-V[q[:,0]],V[q[:,3]]-V[q[:,1]]); [np.add.at(N,q[:,i],fn) for i in range(4)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    im=np.zeros((S*S,3)); z=np.full(S*S,-9.); ln=np.abs(B[q[:,2]]-B[q[:,0]])[:,:2].max(1)+np.abs(B[q[:,3]]-B[q[:,1]])[:,:2].max(1); 
    for lo,hi,n in((0,1.5,2),(1.5,4,4),(4,10,9),(10,30,24),(30,1e9,60)):
        m=(ln>=lo)&(ln<hi)
        if not m.any(): continue
        qq=q[m]; g=(np.arange(n)+.5)/n
        for i in g:
            for j in g:
                w4=((1-i)*(1-j),i*(1-j),i*j,(1-i)*j); p=sum(w4[c]*B[qq[:,c]] for c in range(4)); nn=sum(w4[c]*N[qq[:,c]] for c in range(4)); x=p[:,0].astype(int); y=p[:,1].astype(int); o=(x>=0)&(x<S)&(y>=0)&(y<S); id_=(y*S+x)[o]; d=p[o,2]; sh=(.10+.9*np.clip(nn[o]@L,0,1)+.15*np.clip(nn[o]@f,0,1)); c=np.ones((o.sum(),3))*.8 if C is None else sum(w4[c_]*C[qq[:,c_]] for c_ in range(4))[o]
                od=np.argsort(d); id_,d,sh,c=id_[od],d[od],sh[od],c[od]; up=d>=z[id_]; z[id_[up]]=d[up]; id_,d,sh,c=id_[up],d[up],sh[up],c[up]; e_=d>=z[id_]-1e-6; im[id_[e_]]=c[e_]*sh[e_,None]
    return Image.fromarray((np.clip(im,0,1)**.8*255).astype(np.uint8).reshape(S,S,3))
def sheet(L,out):
    W=sum(i.size[0] for i in L); o=Image.new('RGB',(W,L[0].size[1])); x=0
    for i in L: o.paste(i,(x,0)); x+=i.size[0]
    o.save(out,quality=90)
