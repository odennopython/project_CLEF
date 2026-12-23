"""写しの世界へ入れる： put.py <写し> 。fine（0.5m）・land（2m）・roads.json・箱。land は build_world.py の最後の重ねと同じ式で world.npz にも写す（全体の作り直しを省く）"""
import sys,os,json,shutil,subprocess,numpy as np
import land as L
from scipy.ndimage import map_coordinates
W=os.path.realpath(sys.argv[1]); subprocess.run([L.HERE+'/../../../../tools/guard.sh','cp',W+'/design',W+'/build',W+'/game'],check=True)
def export(R):
    os.makedirs(R+'/design/fine',exist_ok=True); os.makedirs(R+'/design/land',exist_ok=True); g=np.hypot(*np.gradient(L.h,L.S)); K=np.zeros(L.h.shape,'u1'); M=L.MAN
    K[M==1]=2; K[M==2]=5; K[M==3]=10; K[M==4]=1; K[M==5]=1; K[M==6]=3; K[(M==0)&(g>1.0)]=6; K[(M==0)&(g<=1.0)&(L.h<-14.3)&(L.h>-43)]=6; K[(M==0)&(L.h<=-43)]=13; K[(M==1)&(L.Z<-846)&(L.h<-11)]=10; K[(M==1)&(L.h<-14)&(L.X<-1150)]=7
    wet=np.zeros(L.h.shape,'u1'); wet[(L.h<-12.6)]=120; wet[L.h<-36]=170; wet[M==6]=210
    for a,b,r in L.POOL: wet[np.hypot(L.X-a,(L.Z-b)*1.3)<r]=230
    w=L.sm(0,14,L.EDG); np.savez_compressed(R+'/design/fine/sake_kudari.npz',h=L.h.astype('f4'),x0=float(L.X0),z0=float(L.Z0),step=.5,w=w.astype('f4'),kind=K,wet=wet)
    e=np.minimum(np.minimum(np.arange(L.WIDE.shape[1])[None],np.arange(L.WIDE.shape[1])[::-1][None]),np.minimum(np.arange(L.WIDE.shape[0])[:,None],np.arange(L.WIDE.shape[0])[::-1][:,None]))*2.; ww=L.sm(0,60,e); ww=np.where(np.abs(L.WIDE-L.AH)<.02,0,ww); np.savez_compressed(R+'/design/land/sake_kudari.npz',h=L.WIDE.astype('f4'),x0=int(L.AX),z0=int(L.AZ),w=ww.astype('f4')); return ww
if __name__=='__main__':
    ww=export(W); f=W+'/build/world.npz'; base=f.replace('world.npz','world_base.npz'); os.path.exists(base) and os.path.getmtime(base)>=os.path.getmtime(f)-1e9 or shutil.copy(f,base); z=dict(np.load(base)); i,j=int(L.AZ+2560)//2,int(L.AX+2560)//2; s=(slice(i,i+ww.shape[0]),slice(j,j+ww.shape[1])); z['h'][s]=z['h'][s]*(1-ww)+L.WIDE*ww; np.savez(f,**z)
    json.dump(dict(r6='そのまま。（-1158,-706）で五つ折れの道が分かれる',r8_start=[[q[0],q[1]] for q in L.CART],paths=[dict(id='sake_p_itsutsu',w=3.4,p=[[q[0],q[1]] for q in L.RIMR]),dict(id='sake_p_ware',w=2.5,p=[[q[0],q[1]] for q in L.CLEFT+L.LOOK[1:]]),dict(id='sake_p_miyako',w=3.2,p=[[q[0],q[1]] for q in L.RIME[:-1]+L.RIME2[1:]]),dict(id='sake_p_tana',w=3.,p=[list(q) for q in L.WAYS['棚の表道']]),dict(id='sake_p_ushio',w=2.2,p=[[q[0],q[1]] for q in L.STAIR['潮の段']+L.STAIR['潮の段下']]+[list(q) for q in L.WAYS['底の道'][1:]])]),open(L.HERE+'/roads.json','w'),ensure_ascii=False,indent=1)
    import boxes; boxes.main(W); c=W+'/tools/cliff.py'; t=open(c).read(); a='AREAS=[(-1300,1750,-1030,2060,1.15)]'; a in t and open(c,'w').write(t.replace(a,'AREAS=[(-1300,1750,-1030,2060,1.15),(-1230,-1020,-880,-600,1.15)]'))
