"""村の小さな束を組む。 python tsukuru.py <元の game> <出す根>   出す物：assets/world/{fine,height,inst}.bin・index.json、assets/kit/*、henko.json（設計へ書く変更）"""
import sys,os,json,zlib,shutil,numpy as np
from scipy.spatial.transform import Rotation as Ro
G,O=map(os.path.abspath,sys.argv[1:3]);H=os.path.dirname(os.path.abspath(__file__));sys.argv=['x'];sys.path[:0]=[H,'/home/user/project_CLEF/choso/tools/fill'];import sashikae as SK,uki_yuka,fine_kaku;from soroeru import soroeru
A=G+'/assets/';OA=O+'/assets/';shutil.rmtree(O) if os.path.exists(O) and O.endswith('/saka/out') else None;os.makedirs(OA+'world',exist_ok=True);os.makedirs(OA+'kit',exist_ok=True);kn=json.load(open(A+'world/index.json'))['kinds'];N=json.load(open(H+'/nk0/naoshi.json'))
up=[(x,z,y) for x,z,y,*_ in json.load(open(H+'/jimen.json'))];fine_kaku.kaku(A,OA,up);ishi=[]
for x_,z_,y_ in up:      # 高い崖（4.6m より）に掛かる升は岩のまま。石積みにすると、崖に細い石積みの筋が立つ
    if y_-min(uki_yuka.yuka(OA,[x_-.5,x_+.5,x_,x_],[z_,z_,z_-.5,z_+.5]))<=4.6: ishi.append((x_,z_))
json.dump(ishi,open(H+'/ishi.json','w'));uki_yuka._[0]=None;print('石積みにする升',len(ishi),'/',len(up),'地面：細かい升・粗い升・[石積みへ,岩へ,元の食い違い]',fine_kaku.kaku(A,OA,up,soroeru,ishi))
d=zlib.decompress(open(A+'world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D).copy();t=np.repeat(np.arange(400),np.diff(off));P0=lambda q:(float(t[q]%20*256-2560+r['x'][q]/65535*256),float(t[q]//20*256-2560+r['z'][q]/65535*256),float(r['y'][q]/65535*640-64))
sh={};old={}
for q,n,v in N['IS']: assert kn[r['k'][q]]==n;sh[q]=min(sh.get(q,0),v[1])
for q,n,v in json.load(open(H+'/kiwa.json')): assert kn[r['k'][q]]==n;sh[q]=sh.get(q,0)+v
U=json.load(open(H+'/ugoki2.json'));yaw={}
for q in set(sh)|{u[0] for u in U['ugoki']}|set(U['keshi']): old[q]=P0(q)
for q,v in sh.items(): r['y'][q]=round(float(r['y'][q])+v/640*65535)
for q,dx,dz,yw,dw in U['ugoki']:
    X,Z,_=P0(q);g=uki_yuka.yuka(A,[X,X+dx],[Z,Z+dz]);r['x'][q]=round(float(r['x'][q])+dx/256*65535);r['z'][q]=round(float(r['z'][q])+dz/256*65535);r['y'][q]=round(float(r['y'][q])+(g[1]-g[0]-dw)/640*65535);v=r['q'][q].astype(float);r['q'][q]=np.round((Ro.from_euler('y',yw)*Ro.from_quat(v/np.linalg.norm(v))).as_quat()*32767);yaw[q]=yw
uki_yuka._[0]=None;os.symlink(A+'world/height.bin',OA+'world/h_') if 0 else None;ch=[]
for q in sorted(old):
    n=kn[r['k'][q]];o=old[q]
    if q in U['keshi']: ch.append(dict(m=n,x=round(o[0],2),z=round(o[1],2),keshi=1));continue
    p=P0(q);ch.append(dict(m=n,x=round(o[0],2),z=round(o[1],2),dx=round(p[0]-o[0],3) if q in yaw else 0,dz=round(p[1]-o[1],3) if q in yaw else 0,da=yaw.get(q,0),dy=round(p[2]-o[2],3),sink=round(float(uki_yuka.yuka(OA,[p[0]],[p[1]])[0])-p[2],3)))
ke=np.ones(len(r),bool);ke[U['keshi']]=0;r=r[ke];t=t[ke];n_=np.searchsorted(t,np.arange(401)).astype('<u4');open(OA+'world/inst.bin','wb').write(fine_kaku.pack(n_.tobytes()+r.tobytes()))
for f in N['KIT']: shutil.copy(H+'/nk0/'+f,OA+f)
N1=sorted(os.listdir(H+'/nk1/kit'));[shutil.copy(H+'/nk1/kit/'+f,OA+'kit/'+f) for f in N1];IX=json.load(open(A+'world/index.json'));CO=json.load(open(H+'/col.json'))
for n,c in CO.items(): IX['kit'][n]['col']=c
json.dump(IX,open(OA+'world/index.json','w'),ensure_ascii=False,separators=(',',':'));print('段を塞いでいた土留め',len(CO),N1)
json.dump(ch,open(O+'/henko.json','w'),ensure_ascii=False);print('置き物の直し',len(ch),'形の直し',len(N['KIT']),'部品の数',len(r))
