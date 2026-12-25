"""村の全部：形の塊ごとに、地面か、地面につながる物に触れているか。 python uki.py [game] [x0,z0,x1,z1] [出す json]
塊＝一つの部品の中で、頂点がつながった三角の集まり。面の上に点を撒き、別の塊や地面まで 7cm 以内なら触れているとみなす。地面から辿れない塊が、宙に浮いた物"""
import json,zlib,sys,os,numpy as np;from scipy.spatial import cKDTree;from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc;from scipy.spatial.transform import Rotation as Ro
G=sys.argv[1] if len(sys.argv)>1 else '/home/user/project_CLEF/choso/game';B=list(map(float,(sys.argv[2] if len(sys.argv)>2 else '-1192,1928,-1108,2030').split(',')));OUT=sys.argv[3] if len(sys.argv)>3 else 'uki.json'
sys.argv=['x'];sys.path[:0]=['/home/user/project_CLEF/choso/tools/fill','/tmp/claude-0/s/678062605581/scratchpad/tomo/saka'];import sashikae as SK;from fine_yomi import F
A=G+'/assets/';IX=json.load(open(A+'world/index.json'));K=json.load(open(A+'kit.json'));kn=IX['kinds'];d=zlib.decompress(open(A+'world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64
f=F(A+'world/fine.bin');b=np.frombuffer(zlib.decompress(open(A+'world/height.bin','rb').read(),-15),np.uint8);n2=2561*2561;zz=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);dd=(zz>>1)^-(zz&1);HC=(np.cumsum(np.cumsum(dd.reshape(2561,2561),0),1)&65535)*640/65535-64
xs,zs,H,M=f.grid(B[0]-4,B[1]-4,B[2]+4,B[3]+4)
gx,gz=np.meshgrid(xs,zs);u=(gx+2560)/2;v=(gz+2560)/2;i=u.astype(int);j=v.astype(int);a=u-i;c=v-j;co=np.where(a+c<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*a+(HC[j+1,i]-HC[j,i])*c,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-a)+(HC[j,i+1]-HC[j+1,i+1])*(1-c));H=np.where(np.isnan(H),co,H)
def gr(px,pz):
    u=np.clip((px-xs[0])*2,0,len(xs)-1.001);v=np.clip((pz-zs[0])*2,0,len(zs)-1.001);i=u.astype(int);j=v.astype(int);a=u-i;c=v-j;return np.where(a+c<1,H[j,i]+(H[j,i+1]-H[j,i])*a+(H[j+1,i]-H[j,i])*c,H[j+1,i+1]+(H[j+1,i]-H[j+1,i+1])*(1-a)+(H[j,i+1]-H[j+1,i+1])*(1-c))
if __name__=='__main__':
    bf={};MS={};VC={};R=np.random.default_rng(1)
    def mesh(n):
        if n in MS: return MS[n]
        e=K[n];b=bf.setdefault(e['f'],open(A+e['f'],'rb').read());P=np.frombuffer(b,'<f4',e['v']*3,e['o']).reshape(-1,3).astype(float);sz=20 if e.get('uv') else 16;T=np.frombuffer(b,'<u2',e['i'],e['o']+e['v']*sz).reshape(-1,3).astype(int)
        _,w=np.unique(np.round(P/.004).astype(np.int64),axis=0,return_inverse=True);w=w.ravel();W=w[T];m=w.max()+1;L=cc(coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(m,m)),directed=False)[1];ct=L[W[:,0]];ids,ct=np.unique(ct,return_inverse=True)
        a,b_,c_=P[T[:,0]],P[T[:,1]],P[T[:,2]];ar=np.linalg.norm(np.cross(b_-a,c_-a),axis=1)/2;num=np.maximum(1,np.ceil(ar/.006)).astype(int).clip(1,400);k=np.repeat(np.arange(len(T)),num);p=R.random((len(k),2));fl=p.sum(1)>1;p[fl]=1-p[fl];Q=a[k]+(b_[k]-a[k])*p[:,:1]+(c_[k]-a[k])*p[:,1:];Q=np.concatenate([Q,P[T].reshape(-1,3)]);vc=np.full(len(P),-1);vc[T.reshape(-1)]=np.repeat(ct,3);VC[n]=vc;MS[n]=(Q,np.concatenate([ct[k],np.repeat(ct,3)]),len(ids),np.bincount(ct,ar));return MS[n]
    m=np.flatnonzero((x>B[0])&(x<B[2])&(z>B[1])&(z<B[3]));PT=[];ND=[];INF=[];nd=0
    for q in m:
        n=kn[r['k'][q]]
        if n not in K: continue
        Q,C,k,area=mesh(n);qq=r['q'][q].astype(float);Rm=Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix();s=r['s'][q]/8192;PT.append(Q@Rm.T*s+[x[q],y[q],z[q]]);ND.append(C+nd);INF+=[(int(q),n,c,float(area[c]*s*s)) for c in range(k)];nd+=k
    P=np.concatenate(PT);N=np.concatenate(ND);print('部品',len(m),'塊',nd,'点',len(P),flush=True)
    on=np.zeros(nd,bool);np.logical_or.at(on,N,P[:,1]<gr(P[:,0],P[:,2])+.07)
    key=np.floor(P/.07).astype(np.int64);u_,ix=np.unique(np.c_[key,N],axis=0,return_index=True);Pu,Nu=P[ix],N[ix];T=cKDTree(Pu);pr=T.query_pairs(.075,output_type='ndarray');e=np.c_[Nu[pr[:,0]],Nu[pr[:,1]]];e=e[e[:,0]!=e[:,1]];e=np.unique(np.sort(e,1),axis=0)
    g=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(nd,nd)),directed=False)[1];ok=np.zeros(g.max()+1,bool);ok[g[on]]=1;bad=~ok[g];o=[];good=cKDTree(Pu[~bad[Nu]])
    for grp in np.unique(g[bad]):
        c=np.flatnonzero(g==grp);pp=Pu[np.isin(Nu,c)];dist=float(good.query(pp[::max(1,len(pp)//4000)])[0].min());cx=pp.mean(0);o.append(dict(at=[round(float(v),2) for v in cx],底=round(float(pp[:,1].min()),2),大=[round(float(v),2) for v in np.ptp(pp,0)],面=round(sum(INF[i][3] for i in c),3),隙=round(dist,3),地=round(float(pp[:,1].min()-gr(cx[:1],cx[2:3])[0]),2),部品=sorted({f'{INF[i][1]}#{INF[i][0]}' for i in c})[:4],塊=len(c)))
    if os.environ.get('NAOSU'):
        # 直し：落ちる物は真下の物まで、張り付く物は一番近い面まで動かす。部品の一部なら形（kit）を、丸ごとなら置き場所を
        O=os.environ['NAOSU'];os.makedirs(O+'/kit',exist_ok=True);SH={};IS=[];te=[];use=np.bincount(r['k'],minlength=len(kn));ncomp={};[ncomp.__setitem__(q_,ncomp.get(q_,0)+1) for q_,*_ in INF];Pg=Pu[~bad[Nu]];bn=np.floor(Pg[:,[0,2]]/.05).astype(np.int64);kb=(bn[:,0]<<32)+bn[:,1];so=np.argsort(kb);kb=kb[so];yb=Pg[so,1]
        for grp in np.unique(g[bad]):
            c=np.flatnonzero(g==grp);pp=Pu[np.isin(Nu,c)];cx=pp.mean(0)
            if min(cx[0]-B[0],B[2]-cx[0],cx[2]-B[1],B[3]-cx[2])<6: continue
            q_=np.floor(pp[:,[0,2]]/.05).astype(np.int64);kq=(q_[:,0]<<32)+q_[:,1];gap=(pp[:,1]-gr(pp[:,0],pp[:,2])).min()
            for l_,h_,y_ in zip(np.searchsorted(kb,kq),np.searchsorted(kb,kq,'right'),pp[:,1]):
                w=yb[l_:h_];w=w[w<y_]
                if len(w): gap=min(gap,y_-w.max())
            d_,ii=good.query(pp);j=int(d_.argmin());v_=Pg_[ii[j]]-pp[j] if 0 else good.data[ii[j]]-pp[j];big=np.ptp(pp,0).max()
            vec=np.array([0,-(gap+.012),0]) if gap<=max(.26,d_[j]*1.35) and gap<.6 else v_*(1+.02/max(d_[j],1e-3)) if d_[j]<.32 else None
            by={}
            for k in c: by.setdefault(INF[k][0],[]).append(INF[k][2])
            if vec is None: te.append((np.round(cx,1).tolist(),round(float(d_[j]),2),[INF[k][1] for k in c][:3]));continue
            for q_,cs in by.items():
                n=kn[r['k'][q_]]
                if len(cs)>=.98*ncomp[q_]: IS.append((q_,n,vec.tolist()));continue
                if use[r['k'][q_]]>2 and n.startswith(('v_kiwa_','iwa_dan_kake')): IS.append((q_,n,[0.,-min(.14,float(np.linalg.norm(vec))),0.]));continue
                if use[r['k'][q_]]>2: te.append((np.round(cx,1).tolist(),'同じ部品が他にも',n,round(float(np.linalg.norm(vec)),2)));continue
                qq=r['q'][q_].astype(float);Rm=Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix();lv=Rm.T@vec/(r['s'][q_]/8192)
                for k in cs: SH.setdefault(n,{})[k]=lv
        fs={K[n]['f'] for n in SH}
        for fn in fs:
            buf=bytearray(open(A+fn,'rb').read())
            for n in SH:
                e=K[n]
                if e['f']!=fn: continue
                P_=np.frombuffer(bytes(buf[e['o']:e['o']+e['v']*12]),'<f4').reshape(-1,3).copy();CL=VC[n]
                for k,lv in SH[n].items(): P_[CL==k]+=lv
                buf[e['o']:e['o']+e['v']*12]=P_.astype('<f4').tobytes()
            open(O+'/'+fn,'wb').write(buf)
        json.dump(dict(IS=IS,KIT=sorted(fs),部品={n:len(v) for n,v in SH.items()},手で=te),open(O+'/naoshi.json','w'),ensure_ascii=False,indent=0);print('動かした塊',sum(len(v) for v in SH.values()),'部品',len(SH),'置き場所',len(IS),'手で見る',len(te));[print('  手',t_) for t_ in te[:30]];[print('  置',t_) for t_ in IS]
    o.sort(key=lambda q:-q['面']);json.dump(o,open(OUT,'w'),ensure_ascii=False,indent=0);print('浮いた塊の集まり',len(o),'うち面 0.02㎡以上',sum(q['面']>.02 for q in o),'隙間10cm以上',sum(q['隙']>.1 for q in o))
    for q in o[:45]: print(q['at'],'底',q['底'],'大',q['大'],'面',q['面'],'隙',q['隙'],'地',q['地'],q['部品'])
