"""目印の部品を、試しの世界へ直に置く。 python oku.py <game> <名（toride,kujira…）…>   設計（design/）へ書くのは kaku.py"""
import sys,os,json,zlib,math,collections,numpy as np
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T
sys.path[:0]=['/home/user/project_CLEF/choso/tools/fill',H];import sashikae as SK
import okiba as OB
def main(names):
    ip=T+'/assets/world/index.json';IX=json.load(open(ip));K=json.load(open(T+'/assets/kit.json'));kn=IX['kinds'];MJ=json.load(open(H+'/kitc/meta.json'));IX['materials'].update(MJ['mat']);SI={s['id']:s for s in IX['sites']};A=[];kills=[]
    for nm in names:
        O=OB.OKIBA[nm];s=SI[O['site']];KF=f'kit/me_{nm}.bin';b=b''
        for n in O['parts']:
            z=np.load(f'{H}/kitc/{n}.npz');P=z['P'];uv='U' in z.files;assert len(P)<65535,(n,len(P));g=json.loads(str(z['g']));q=P.tobytes()+z['N'].tobytes()+(z['U'].astype('<u2').tobytes() if uv else b'')+z['I'].astype('<u2').tobytes();q+=b'\0'*(-len(q)%4);p=MJ['part'][n]
            K[n]=dict(f=KF,mat=g[0][0],v=len(P),i=len(z['I']),o=len(b),r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g,**({'uv':1} if uv else {}));b+=q;bb=P.max(0)-P.min(0);IX['kit'][n]=dict(col=p['col'],plat=p['plat'],size=[round(float(v),1) for v in bb],r=K[n]['r'],cl=O.get('cl',1));n in kn or kn.append(n)
        open(T+'/assets/'+KF,'wb').write(b);print(nm,len(b)//1024,'KB')
        for n,x,y,z_,a,rx,rz,*t in O['put'](s): A.append((n,s['x']+x,y,s['z']+z_,a,1.,rx,rz,(t or [0])[0],(len(A)*37+11)%251))
        kills+=[(k,s['x']+x,s['z']+z_,r) for k,x,z_,r in O['kill']]
        if 'site_' in O: O['site_'](s)
    p=T+'/assets/world/inst.bin';d=zlib.decompress(open(p,'rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D).copy();t_=np.repeat(np.arange(400),np.diff(off));x=t_%20*256-2560+r['x']/65535*256;zz=t_//20*256-2560+r['z']/65535*256;kill=np.isin(r['k'],[kn.index(n) for nm in names for n in OB.OKIBA[nm]['parts']])
    for k,kx,kz,R in kills:
        w=(np.hypot(x-kx,zz-kz)<R)&((r['k']==kn.index(k)) if k!='*' else True)&~kill;print('外す',k,round(kx-0),round(kz-0),collections.Counter(kn[q] for q in r['k'][w]));kill|=w
    ra,ta=SK.rec(A,{k:n for n,k in enumerate(kn)});R=np.concatenate([r[~kill],ra]);UU=np.concatenate([t_[~kill],ta]);cx=np.clip(R['x']/65535*256//32,0,7).astype(int);cz=np.clip(R['z']/65535*256//32,0,7).astype(int);o=np.lexsort((R['k'],cz*8+cx,UU));R,UU=R[o],UU[o];n=np.searchsorted(UU,np.arange(401)).astype('<u4');c=zlib.compressobj(9,8,-15);open(p,'wb').write(c.compress(n.tobytes()+R.tobytes())+c.flush())
    json.dump(IX,open(ip,'w'),ensure_ascii=False,separators=(',',':'));json.dump(K,open(T+'/assets/kit.json','w'),ensure_ascii=False);print('置いた',len(A),'外した',int(kill.sum()))
main(sys.argv[2:])
