"""石段の脇腹：段の石の外側で、石の底より地面が 30cm 以上低い所に、下から支える石積みを作る。 python soba.py <game> → kitc/v_soba_*.npz・soba.json"""
import os,sys,json,math,numpy as np
G=sys.argv[1];H0=os.path.dirname(os.path.abspath(__file__));sys.argv=['x',G];sys.path.insert(0,H0)
src=open(H0+'/uki.py').read();exec(src[:src.index("if __name__=='__main__':")]);E=src[src.index("    bf={};MS={}"):src.index("    m=np.flatnonzero")];exec('\n'.join(l[4:] for l in E.split('\n')))
OUT={};tot=0;ZEN=[]
for q in np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3])):
    n=kn[r['k'][q]]
    if not n.startswith('v_dan_'): continue
    Q,C,k,area=mesh(n);qq=r['q'][q].astype(float);Rm=Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix();s=r['s'][q]/8192;P=Q@Rm.T*s+[x[q],y[q],z[q]];BL=[]
    so_=np.argsort(C,kind="stable");P=P[so_];cut_=np.searchsorted(C[so_],np.arange(k+1))
    for c in range(k):
        p=P[cut_[c]:cut_[c+1]]
        if len(p)<12 or np.ptp(p,0).max()<.32 or np.ptp(p[:,1])<.10: continue
        ce=p.mean(0);h=p[:,[0,2]]-ce[[0,2]];w,v=np.linalg.eigh(h.T@h);L=v[:,1];D=v[:,0];a=h@L;b=h@D;la,lb=(a.min(),a.max()),(b.min(),b.max());bot=np.quantile(p[:,1],.04);top=p[:,1].max()
        for sg,e in((-1,la[0]),(1,la[1])):
            for off_ in(.14,):
                pts=[ce[[0,2]]+L*(e+sg*off_)+D*t for t in np.linspace(lb[0]+.03,lb[1]-.03,3)];gy=np.array([float(gr(np.array([u]),np.array([w_]))[0]) for u,w_ in pts]);
                if bot-gy.min()>.28: BL.append((ce,L*sg,D,abs(e),lb,bot,float(gy.min())))
    if not BL: continue
    na='v_soba'+n[5:];o=(float(x[q]),float(y[q]),float(z[q]));OUT[na]=dict(at=o,数=len(BL),最大=round(max(b[5]-b[6] for b in BL),2));tot+=len(BL)
    ZEN.append((na,n,BL,o,int(q)))
sys.path.insert(0,H0+'/../shiomon/kit');sys.argv=['x'];import ibara as I;from ibara import *
I.PART.clear();I.MAT.clear();I.HERE=H0;os.makedirs(H0+'/kitc',exist_ok=True)
if os.path.exists(H0+'/kitc/meta.json'): os.remove(H0+'/kitc/meta.json')
for na,n,BL,o,q in ZEN:
    fw=B.vn2(5,1.7);w1=lambda t,y_,c:.035*float(fw(A([c[0]+c[1]+t]),A([y_]))[0])
    def f(m,BL=BL,o=o,sd=len(n)*7+int(q)):
        r_=rng(sd)
        for ce,Lo,D,e,lb,bot,gy in BL:
            a0,a1=lb[0]-.05,lb[1]+.05;out=e-.03;lo=max(gy-.14,bot-4.6 if bot-gy<4.8 else bot-r_.uniform(1.3,1.9));c=ce[[0,2]];hi=bot+.035;nv=max(1,int(math.ceil((hi-lo)/.55)));tt=np.linspace(a0,a1,3);W=[];U=[]
            for j in range(nv+1):
                y_=lo+(hi-lo)*j/nv;ou=out-.05*(j/nv)+.045*(1-j/nv)                       # 下ほど、わずかに張り出す
                W.append([(c[0]+D[0]*t+Lo[0]*(ou+w1(t,y_,c))-o[0],y_-o[1],c[1]+D[1]*t+Lo[1]*(ou+w1(t,y_,c))-o[2]) for t in tt]);U.append([(((c@D)+t)/2.1%1.+1.+(t-a0)*0,(-(y_)/2.1)%1.+3.) for t in tt])
            # 絵の座標は、面の中では続くように取り直す
            u0=((c@D)+a0)/2.1%1.+1.;v0=(-lo/2.1)%1.+4.;U=[[(u0+(t-a0)/2.1,v0-(hi-lo)*j/nv/2.1) for t in tt] for j in range(nv+1)]
            W=A(W);nn=np.cross(W[1,0]-W[0,0],W[0,1]-W[0,0]);grid(m,'v_rubble',W,U,flip=int(nn@A([Lo[0],0,Lo[1]])<0))
            for t in(0,2):      # 両端の返し
                E_=W[:,t];Bk=E_-A([Lo[0],0,Lo[1]])*.34;Q_=np.stack([E_,Bk],1);nn=np.cross(Q_[1,0]-Q_[0,0],Q_[0,1]-Q_[0,0]);sg=-1 if t==0 else 1;grid(m,'v_rubble',Q_,[[(u0+k*.16,v0-(hi-lo)*j/nv/2.1) for k in(0,1)] for j in range(nv+1)],flip=int(nn@A([D[0]*sg,0,D[1]*sg])<0))
        return m,dict(aod=.45,rays=22)
    I.PART[na]=dict(f=f,size=(20,14,20),desc='石段の脇腹の石積み：'+n,col=[],plat=[])
print('脇の空いた段の石',tot,json.dumps({k:(v['数'],v['最大']) for k,v in OUT.items()},ensure_ascii=False))
I.meta();[I.bake(k) for k in I.PART];json.dump(OUT,open(H0+'/soba.json','w'),ensure_ascii=False)
