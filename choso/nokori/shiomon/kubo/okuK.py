"""窪地の壁の部品（棺・根）を、部品・索引・置き物・設計・元の道具へ。墓掘りは輪の真ん中へ。 python okuK.py <choso の写し>   二度回しても同じ"""
import sys,os,json,zlib,shutil,subprocess,numpy as np
H=os.path.dirname(os.path.abspath(__file__));N=H+'/tane/';T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T+'/';sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
def wr(p,s): open(p+'.t','wb' if isinstance(s,bytes) else 'w',**({} if isinstance(s,bytes) else dict(encoding='utf-8'))).write(s);os.replace(p+'.t',p)
dump=lambda raw,o:json.dumps(o,ensure_ascii=False,**(dict(indent=1) if raw[:4].count('\n') else {} if ', "' in raw[:300] else dict(separators=(',',':'))))
J=json.load(open(N+'hama_kit.json'));PUT=json.load(open(N+'suna.json'));W=T+'/game/assets/world/';ip=W+'index.json';ir=open(ip).read();IX=json.loads(ir);s=[x for x in IX['sites'] if x['id']=='shima_beach'][0];kn=IX['kinds'];sn=lambda n:n.startswith('hama_suna_');NAI=('mura_ita_3',)      # 窪地の上に浮く板（空は開けておく）
wr(T+'/game/assets/hama_suna.bin',open(N+'hama_suna.bin','rb').read())
p=T+'/game/assets/kit.json';raw=open(p).read();K=json.loads(raw);[K.pop(k) for k in list(K) if sn(k)];K.update(J['kit']);wr(p,dump(raw,K))
[IX['kit'].pop(k) for k in list(IX['kit']) if sn(k)]
for n,m in J['modules'].items(): IX['kit'][n]=dict(col=[],plat=[],size=m['size'],r=J['kit'][n]['r'],cl=2.14);n in kn or kn.append(n)
IN=dict(x=2.5,z=9.1,w=17.,d=17.,a=0,k='dirt',bn='hama');s['inside']=[q for q in s['inside'] if q.get('w')!=17.]+[IN];wr(ip,json.dumps(IX,ensure_ascii=False,separators=(',',':')))
d=zlib.decompress(open(W+'inst.bin','rb').read(),-15);off=np.frombuffer(d,'<u4',401);r=np.frombuffer(d,SK.D,int(off[-1]),1604).copy();U=np.repeat(np.arange(400),np.diff(off));m=~np.isin(r['k'],[i for i,k in enumerate(kn) if sn(k) or k in NAI]);ra,ta=SK.rec([(b['m'],b['x'],b['y'],b['z'],0.,1.,0.,0.,0,(i*37+11)%251) for i,b in enumerate(PUT)],{k:n for n,k in enumerate(kn)})
R=np.concatenate([r[m],ra]);V=np.concatenate([U[m],ta]);cx=np.clip(R['x']/65535*256//32,0,7).astype(int);cz=np.clip(R['z']/65535*256//32,0,7).astype(int);o=np.lexsort((R['k'],cz*8+cx,V));R,V=R[o],V[o];c=zlib.compressobj(9,8,-15);wr(W+'inst.bin',c.compress(np.searchsorted(V,np.arange(401)).astype('<u4').tobytes()+R.tobytes())+c.flush())
p=T+'/design/regions/shima.json';raw=open(p).read();g=json.loads(raw);q=[x for x in g['sites'] if x['id']=='shima_beach'][0];r3=lambda v:round(float(v),3)
for z in g['sites']: z['build']=[b for b in z.get('build',[]) if b['m'] not in NAI]
q['build']=[b for b in q['build'] if not sn(b['m'])]+[dict(m=b['m'],x=r3(b['x']-q['x']),y=r3(b['y']-s['y']),z=r3(b['z']-q['z']),a=0,bn='hama') for b in PUT];q['inside']=[e for e in q['inside'] if e.get('w')!=17.]+[IN];wr(p,dump(raw,g))
p=T+'/design/kit.json';raw=open(p).read();g=json.loads(raw);[g['modules'].pop(k) for k in list(g['modules']) if sn(k)];g['modules'].update(J['modules']);wr(p,dump(raw,g))
D=T+'/design/regions/shima_src/'
for f in('hama.py','suna.py','suna.json'): shutil.copy(N+f,D+'hama/'+f)
for f in('hama_kit.json','hama_suna.bin'): shutil.copy(N+f,D+'bin/'+f)
p=D+'bin/hama.json';raw=open(p).read();g=json.loads(raw);b=g['add']['shima_beach'];b['build']=PUT+[e for e in b['build'] if not sn(e['m'])];wr(p,dump(raw,g))
for f in os.listdir(D+'bin'):
    if not f.endswith('.json') or f.endswith('_kit.json'): continue
    raw=open(D+'bin/'+f).read()
    if not any(n in raw for n in NAI): continue
    g=json.loads(raw)
    for a in g.get('add',{}).values():
        if 'build' in a: a['build']=[b for b in a['build'] if b['m'] not in NAI]
    wr(D+'bin/'+f,dump(raw,g))
p=D+'mura/boxes.py';t=open(p).read();k='    for si,(ds,hh) in enumerate(Hm.STRAKES):\n';assert t.count(k)==1
if "Hm,'NASHI'" not in t: wr(p,t.replace(k,k+"        if si in getattr(Hm,'NASHI',()): continue\n"))
print('壁の部品',len(PUT),'置き物',len(r),'→',len(R));subprocess.run([sys.executable,next(f for f in(H+'/../hori.py',H+'/../mejirushi/hori.py') if os.path.exists(f)),T],check=True)
