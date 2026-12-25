"""大聖堂の板戸2枚を、いつも内側へ開いた向きに（描画の班の束12 と組）。 python tobira.py <写しの根>   design/regions/shima.json と inst.bin の向き。二度回しても同じ"""
import sys,json,zlib,os,re,numpy as np
T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
MU={'iwa_tobira_l':1.63,'iwa_tobira_r':-1.63};p=T+'/design/regions/shima.json';s=open(p,encoding='utf-8').read()
for m,a in MU.items():
    L=re.findall(r'\{[^{}]*"m": ?"%s"[^{}]*\}'%m,s);assert len(L)==1,(m,len(L));o=L[0];n=re.sub(r'"a": ?-?[\d.]+',lambda _:re.match(r'"a": ?',_[0])[0]+str(a),o);assert '"a"' in o;s=s.replace(o,n)
json.loads(s);open(p+'.t','w',encoding='utf-8').write(s);os.replace(p+'.t',p)
W=T+'/game/assets/world/';kn=json.load(open(W+'index.json'))['kinds'];d=zlib.decompress(open(W+'inst.bin','rb').read(),-15);r=np.frombuffer(d[1604:],SK.D).copy();from scipy.spatial.transform import Rotation as Ro
for m,a in MU.items():
    w=np.where(r['k']==kn.index(m))[0];assert len(w)==1,(m,len(w));e=Ro.from_quat(r['q'][w[0]]/32767.).as_euler('YXZ');print(m,'向き',e.round(3),'→',a);r['q'][w[0]]=np.round(Ro.from_euler('YXZ',[a,e[1],e[2]]).as_quat()*32767)
c=zlib.compressobj(9,8,-15);open(W+'inst.bin.t','wb').write(c.compress(d[:1604]+r.tobytes())+c.flush());os.replace(W+'inst.bin.t',W+'inst.bin')
