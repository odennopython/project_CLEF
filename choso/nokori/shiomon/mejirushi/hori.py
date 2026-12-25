"""最初の一人（浜の墓掘り）を、砂の谷の真ん中へ出す。墓掘り・棺・土の山・灯。 python hori.py <写しの根>   設計・元の道具・索引・置き物。二度回しても同じ"""
import sys,json,zlib,os,math,numpy as np
T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
from scipy.spatial.transform import Rotation as Ro
X0,Z0,Y0=-1147.,2165.,None
HITO=(5.2,9.6,1.25);OKI={'coffin_open':(6.253,11.499,.658,4.965),'soil_mound':(5.087,7.895,-3.033,5.23),'lantern_ground':(5.117,11.314,2.55,5.14)};TOU=(5.117,11.314)   # x,z,向き,地面の高さ（世界）。仕事場から見た棺・土・灯の並びは、前のまま丸ごと回した（shizume.js の hitsugi が、仕事場の右手の棺へ向かせる）
KUBO='kubo' in np.load(T+'/design/fine/shima_hama.npz')          # 窪地が在れば、並びを丸ごと輪の真ん中へずらし、地面の高さを測り直す
if KUBO:
    from scipy.ndimage import map_coordinates as _mc
    _z=np.load(T+'/design/fine/shima_hama.npz');_g=lambda x,z:float(_mc(_z['h'].astype(float),[[(z+Z0-float(_z['z0']))*2],[(x+X0-float(_z['x0']))*2]],order=1)[0]);DX,DZ=2.5-5.2,9.1-9.6
    HITO=(2.5,9.1,1.25);OKI={m:(round(x+DX,3),round(z+DZ,3),a,round(_g(x+DX,z+DZ)-(.03 if m!='soil_mound' else .02),3)) for m,(x,z,a,y) in OKI.items()};TOU=(round(TOU[0]+DX,3),round(TOU[1]+DZ,3))
SUTERU=()
if KUBO: OKI.pop('soil_mound');SUTERU=('soil_mound',)      # 土の山は、砂の山（hama_suna_11）に替わる
ROLE=('砂の窪地' if KUBO else '砂の谷')+'の真ん中で、壁から引き出した棺の墓を掘る墓掘り。船の側から来る者と向かい合う'
r3=lambda v:round(float(v),3);AT=[r3(HITO[0]+math.sin(HITO[2])*.75),r3(HITO[1]+math.cos(HITO[2])*.75),HITO[2]]
def wr(p,s): open(p+'.t','w',encoding='utf-8').write(s);os.replace(p+'.t',p)
def foe(f,ox=0,oz=0): f.update(x=r3(HITO[0]+ox),z=r3(HITO[1]+oz),a=HITO[2],role=ROLE);f['job']['at']=AT
def dump(raw,o): return json.dumps(o,ensure_ascii=False,**(dict(indent=1) if raw[:4].count('\n') else dict(separators=(',',':'))))
# 一つ目：設計
p=T+'/design/regions/shima.json';raw=open(p,encoding='utf-8').read();g=json.loads(raw);s=[x for x in g['sites'] if x['id']=='shima_beach'][0];assert (s['x'],s['z'])==(X0,Z0)
def oku(s,ox,oz):
    foe([f for f in s['foes'] if f.get('who',{}).get('id')=='hama_hori'][0],ox,oz)
    s['build']=[b for b in s['build'] if not(b['m'] in SUTERU and math.hypot(b['x']-ox-3.5,b['z']-oz-10.5)<5)]
    for m,(x,z,a,y) in OKI.items():
        q=[b for b in s['build'] if b['m']==m and math.hypot(b['x']-ox-3.5,b['z']-oz-10.5)<5];assert len(q)==1,(m,len(q));q[0].update(x=r3(x+ox),z=r3(z+oz),a=a,**({'rx':.058} if m=='coffin_open' else {}))
    q=[l for l in s['lights'] if math.hypot(l['x']-ox-3,l['z']-oz-10)<4];assert len(q)==1;q[0].update(x=r3(TOU[0]+ox),z=r3(TOU[1]+oz));return q[0]
oku(s,0,0);wr(p,dump(raw,g))
# 二つ目：便の元
p=T+'/design/regions/shima_src/bin/hama.json';raw=open(p,encoding='utf-8').read();j=json.loads(raw);l=oku(j['add']['shima_beach'],X0,Z0);l['y']=round(OKI['lantern_ground'][3]+.45,2);wr(p,dump(raw,j))
p=T+'/design/regions/shima_src/hama/tsumi.py';c=open(p,encoding='utf-8').read()
if 1:
    a=c.index('# 墓掘りは谷の真ん中') if '# 墓掘りは谷の真ん中' in c else c.index('DV,DS=39.5,0');b=c.index('INS=[]');assert b-a<2500
    c=c[:a]+f'''# 墓掘りは谷の真ん中（村の班 hori.py。拠点からの差）。船の側から来る遊び手と、谷の長い向きで向かい合う
_s=lambda x,z:(x+SB[0],z+SB[1]); (dx_,dz_),da=_s({HITO[0]},{HITO[1]}),{HITO[2]}
B+=[{','.join(f"P('{m}',*_s({x},{z}),{a}"+(',.9,rx=.058)' if m=='coffin_open' else ',.9)' if m=='soil_mound' else ')') for m,(x,z,a,y) in OKI.items())}]
L1=_s(*{TOU})
FO=[dict(k='resident',x=W_(dx_,dz_)[0],z=W_(dx_,dz_)[1],a=da,job=dict(k='dig',at=[round(dx_-SB[0]+math.sin(da)*.75,3),round(dz_-SB[1]+math.cos(da)*.75,3),da]),role='{ROLE}',who=dict(id='hama_hori',see='砂を掘るもの',who='墓掘り',name='〔仮〕'))]
'''+c[b:];c=c.replace('# 窪みの墓掘り：崩れた壁から、棺を引き出している。遊び手へ背を向ける\n','');wr(p,c)
# 三つ目：索引（敵と灯）
W=T+'/game/assets/world/';p=W+'index.json';I=json.load(open(p));s=[x for x in I['sites'] if x['id']=='shima_beach'][0];foe([f for f in s['foes'] if f.get('who',{}).get('id')=='hama_hori'][0])
q=[l for l in I['lights'] if math.hypot(l[0]-X0-3,l[2]-Z0-10)<4];assert len(q)==2,q
gy=OKI['lantern_ground'][3]
for l in q: l[0],l[1],l[2]=round(X0+TOU[0],2),round(gy+(.2 if l[6]==11 else .45),2),round(Z0+TOU[1],2)
wr(p,json.dumps(I,ensure_ascii=False,separators=(',',':')))
# 四つ目：置き物
kn=I['kinds'];d=zlib.decompress(open(W+'inst.bin','rb').read(),-15);off=np.frombuffer(d,'<u4',401);r=np.frombuffer(d,SK.D,int(off[-1]),1604).copy();ato=d[1604+len(r)*SK.D.itemsize:];U=np.repeat(np.arange(400),np.diff(off));t0=18*20+5
if SUTERU:
    _x=U%20*256-2560+r['x']/65535*256-X0;_z=U//20*256-2560+r['z']/65535*256-Z0;_m=~(np.isin(r['k'],[kn.index(m) for m in SUTERU])&(np.hypot(_x-3.5,_z-10.5)<5));r=r[_m].copy();U=U[_m];off=np.searchsorted(U,np.arange(401)).astype('<u4')
wx=lambda r:(U%20*256-2560+r['x']/65535*256,U//20*256-2560+r['z']/65535*256);X,Z=wx(r)
for m,(x,z,a,y) in OKI.items():
    w=np.where((r['k']==kn.index(m))&(np.hypot(X-X0-3.5,Z-Z0-10.5)<5))[0];assert len(w)==1 and U[w[0]]==t0,(m,len(w));i=w[0];print(m,'(%.2f,%.2f)→(%.2f,%.2f)'%(X[i]-X0,Z[i]-Z0,x,z))
    r['x'][i]=round((X0+x+2560-5*256)/256*65535);r['z'][i]=round((Z0+z+2560-18*256)/256*65535);r['y'][i]=round((y+64)/640*65535);r['q'][i]=np.round(Ro.from_euler('YXZ',[a,.058 if m=='coffin_open' else 0,0]).as_quat()*32767)
w=slice(int(off[t0]),int(off[t0+1]));R=r[w];cx=np.clip(R['x']/65535*256//32,0,7).astype(int);cz=np.clip(R['z']/65535*256//32,0,7).astype(int);r[w]=R[np.lexsort((R['k'],cz*8+cx))]
c=zlib.compressobj(9,8,-15);open(W+'inst.bin.t','wb').write(c.compress(off.astype('<u4').tobytes()+r.tobytes()+ato)+c.flush());os.replace(W+'inst.bin.t',W+'inst.bin')
