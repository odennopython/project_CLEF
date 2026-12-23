"""箱を入れた下見（本番の画を待つ間の確かめ用）。prev.py 出力 番号… """
import sys,ctypes; import numpy as np; import boxes as BX; from boxes import *; from PIL import Image
COLR=dict(timber=(.46,.34,.22),timber_grey=(.45,.41,.35),timber_tar=(.20,.16,.13),thatch=(.60,.52,.31),weed=(.42,.50,.24),moss=(.28,.40,.17),bone=(.75,.72,.62),linen=(.72,.68,.58),burlap=(.50,.42,.28),slate=(.34,.35,.38),stone=(.55,.52,.46),masonry=(.52,.49,.44),bark=(.30,.25,.20),iron=(.2,.2,.21))
F_=ctypes.c_float; fp=lambda a:a.ctypes.data_as(ctypes.POINTER(F_)); lib=ctypes.CDLL('./rast.so'); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN)
def tris():
    T=[];C_=[]
    for k,x_,y_,z_,a,t in PUT:
        ca,sa=math.cos(a),math.sin(a); R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])
        for m,L_ in MODS[k].P.items():
            V=np.array([[q[0],q[1],q[2]] for q in L_]); V=V@R.T+np.array([x_,y_,z_]); nn=np.array([q[3] for q in L_])@R.T; s=.42+.75*np.clip(nn@SUN,0,1)+.12*nn[:,1]; T.append(V.reshape(-1,9)); C_.append(np.array(COLR.get(m,(.5,.5,.5)))[None]*s[:,None])
    return np.vstack(T),np.vstack(C_)
def ground(G,x0,z0,st,skip=None):
    h_,w_=G.shape; X,Z=np.meshgrid(x0+np.arange(w_)*st,z0+np.arange(h_)*st); V=np.stack([X,G,Z],-1); A,B,C2,D2=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; T=np.concatenate([np.stack([A,C2,B],2).reshape(-1,3,3),np.stack([B,C2,D2],2).reshape(-1,3,3)]); 
    if skip is not None: c=T.mean(1); T=T[~skip(c[:,0],c[:,2])]
    n_=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n_/=np.linalg.norm(n_,axis=1)[:,None]+1e-9; y=T[:,:,1].mean(1); c=np.where((n_[:,1]>.75)[:,None],np.array([.36,.36,.24]),np.array([.56,.53,.47])*(.9+.1*np.sin(y*1.1))[:,None]); c=np.where(((y<1.35)&(n_[:,1]>.5))[:,None],np.array([.30,.27,.22]),c); s=.35+.8*np.clip(n_@SUN,0,1)+.1*n_[:,1]; return T.reshape(-1,9),c*s[:,None]
def scene(outer=None):
    T1,C1=tris(); T2,C2=ground(FU,-1760.,830.,D); W_=np.load('base2.npy'); i0,j0=int((-2150+2560)/2),int((560+2560)/2); G=W_[j0:j0+560,i0:i0+620]; T3,C3=ground(G,-2150.,560.,2.,lambda a,b:(a>-1760)&(a<-1260)&(b>830)&(b<1262)); W2=W_[::4,::4]; T4,C4=ground(W2,-2560.,-2560.,8.,lambda a,b:((a>-2150)&(a<-910)&(b>560)&(b<1680))|(b<-900)|(a>400))
    return np.ascontiguousarray(np.vstack([T1,T2,T3,T4]).astype('f4')),np.ascontiguousarray(np.vstack([C1,C2,C3,C4]).astype('f4'))
def shot(TT,CC,e,yaw,pit,sea,w=960,h=540,fov=1.0,fog=.003):
    zb=np.zeros((h,w),'f4'); o=np.zeros((h,w,3),'f4'); t=np.arange(h)/h; o[:]=np.stack([.42+.40*t,.52+.30*t,.64+.18*t],-1)[:,None]; W4=np.array([[-2500,sea,-900,400,sea,-900,-2500,sea,2500],[400,sea,-900,400,sea,2500,-2500,sea,2500]],'f4'); lib.rast(fp(TT),fp(CC),len(TT),fp(np.array(e,'f4')),F_(yaw),F_(pit),F_(fov),w,h,F_(fog),F_(14.),fp(zb),fp(o)); wc=np.array([[.17,.24,.28]]*2,'f4'); lib.rast(fp(W4),fp(np.ascontiguousarray(wc)),2,fp(np.array(e,'f4')),F_(yaw),F_(pit),F_(fov),w,h,F_(fog*.5),F_(14.),fp(zb),fp(o)); return Image.fromarray((np.clip(o,0,1)**.85*255).astype('u1'))
if __name__=='__main__':
    from stations2 import ST; from PIL import ImageDraw,ImageFont; TT,CC=scene(); print(len(TT),'三角'); Q=[s for s in ST if len(sys.argv)<3 or s[0] in sys.argv[2:]]; N_=3; im=Image.new('RGB',(N_*660,-(-len(Q)//N_)*400),(20,20,20)); d=ImageDraw.Draw(im); F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',20)
    for i,s in enumerate(Q): e,to,pit=s[3],s[4],s[5]; a=shot(TT,CC,e,float(np.arctan2(to[0]-e[0],to[1]-e[2])),pit,s[2]); im.paste(a.resize((654,368)),(i%N_*660,i//N_*400)); d.text((i%N_*660+6,i//N_*400+372),s[0]+' '+s[1]+' '+s[6],font=F,fill=(255,255,255))
    im.save(sys.argv[1],quality=85)
