"""村の束を設計へ書く（二度回しても同じ）。 python mura_sekkei.py <choso の道>
 design/regions/shima.json … 浮いていた物・埋まる物の高さ（sink・y）と、置き直した二つ・外した二つ
 design/fine/shima_mura.npz … 石段の下の地面（mura_sekkei.json の jimen：世界の升と、上げる幅）
 design/kit.json          … 石段を塞いでいた土留め五つの当たり"""
import sys,os,json,numpy as np
H=os.path.dirname(os.path.abspath(__file__));R=sys.argv[1];D=json.load(open(H+'/mura_sekkei.json'))
p=R+'/design/regions/shima.json';j=json.load(open(p,encoding='utf8'));n=[0,0];SI={s['id']:s for s in j['sites']}
for w in D['mono']:
    B=SI[w['site']]['build'];at=lambda x,z:[b for b in B if b['m']==w['m'] and 'x' in b and abs(b['x']-x)+abs(b['z']-z)<.012]
    b=at(w['x'],w['z'])
    if w.get('keshi'):
        for q in b: B.remove(q);n[1]+=1
        continue
    b=b or at(w['sa']['x'],w['sa']['z']);assert len(b)==1,(w,len(b))
    if any(b[0].get(k)!=v for k,v in w['sa'].items()): b[0].update(w['sa']);n[0]+=1
if sum(n): t=json.dumps(j,ensure_ascii=False,separators=(',',':'));open(p+'.tmp','w',encoding='utf8').write(t);os.replace(p+'.tmp',p)
p=R+'/design/fine/shima_mura.npz';z=dict(np.load(p));m=0
if 'ishi' not in z: z['ishi']=np.zeros(z['h'].shape,np.uint8)      # 焼いた後に石積みにする升（kind を変えると崖の彫りが変わるので、別の札にする。tools/fine.py が読む）
for x,zz,y0,y1,si in D['jimen']:
    i=round((x-float(z['x0']))*2);k=round((zz-float(z['z0']))*2);assert 0<=k<z['h'].shape[0] and 0<=i<z['h'].shape[1]
    if abs(z['h'][k,i]-y1)>.004: assert abs(z['h'][k,i]-y0)<.004,(x,zz,z['h'][k,i],y0);z['h'][k,i]=y1;m+=1
    z['ishi'][k,i]=si
if m: np.savez_compressed(p[:-4]+'.t.npz',**z);os.replace(p[:-4]+'.t.npz',p)
p=R+'/design/kit.json';t=open(p,encoding='utf8').read();t0=t;K=json.loads(t)['modules']
for a,c in D['col'].items():
    if K[a]['col']==c: continue
    i=t.index('\n  "'+a+'":')+1;e=t.index('\n',i);l=t[i:e];g=json.loads('{'+l.strip().rstrip(',')+'}')[a];g['col']=c;t=t[:i]+'  '+json.dumps(a)+':'+json.dumps(g,ensure_ascii=False,separators=(',',':'))+(',' if l.rstrip().endswith(',') else '')+t[e:]
if t!=t0: json.loads(t);open(p+'.tmp','w',encoding='utf8').write(t);os.replace(p+'.tmp',p)
print('設計：置き物の直し',n[0],'外し',n[1],'地面の升',m)
