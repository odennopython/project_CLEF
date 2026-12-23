"""高い所の旗の竿を、部品の立てる面か地面へ立て直す。okbase.py が場面の終わりに呼ぶ。
書き出した JSON を直す時：python tools/fill/okhata.py <地方…>（場面の芯からの差 x z y を直す。二度回しても同じ）"""
import json,math,os,sys
C=os.path.abspath(os.path.dirname(__file__)+'/../..'); K=json.load(open(C+'/design/kit.json'))['modules']
TACHI={'v_tower','watch_ruin','watch_wood','citywall','ro_entotsu','cityhouse_c','gantry','stilt_hut','seme_yagura','ookane','signal_fire'}   # 面と形がそろっている部品だけ。ほかは地面へ立てる
def tatenaosu(B,L,Y,setY,H,jimen=()):
    """B 置き物, L life, Y(b)→足もとの絶対の高さ, setY(b,絶対), H(x,z)→地面（どちらも芯からの差で渡す）。直した数を返す"""
    P=[]; n=0
    for b in B:
        if b['m'] not in TACHI: continue
        for p in K.get(b['m'],{}).get('plat') or []:
            k,a=b.get('s',1),b.get('a',0); x=b['x']+(p['x']*math.cos(a)+p['z']*math.sin(a))*k; z=b['z']+(-p['x']*math.sin(a)+p['z']*math.cos(a))*k; y=Y(b)+min(p['y0'],p['y1'])*k
            if y-H(x,z)>3 and not b.get('rx') and not b.get('rz'): P.append((x,z,y))
    for i_,b in enumerate(B):
        if b['m']!='beacon_mark': continue
        f=next((l for l in L if l['k']=='flag' and math.hypot(l['x']-b['x'],l['z']-b['z'])<.3),None); g=H(b['x'],b['z'])
        if Y(b)-g<1.2: continue
        q=min(((math.hypot(x-b['x'],z-b['z']),-y,x,z) for x,z,y in P if y>g+3),default=None); hh=f.get('h',1.6) if f else 1.6
        if q and q[0]<5 and i_ not in jimen: b['x'],b['z']=round(q[2],2),round(q[3],2); base=-q[1]; s=round((hh+1.6)/4.5,2)
        else: base=g; s=1.35
        b['s']=s; setY(b,base-.08); n+=1
        if f: f['x'],f['z']=b['x'],b['z']; f['y']=round(base-H(b['x'],b['z'])+s*4.5-.25,2)
    return n
if __name__=='__main__':
    R=[a for a in sys.argv[1:] if not a.endswith('.json')]; U={(q['拠点'],q['n']) for a in sys.argv[1:] if a.endswith('.json') for q in json.load(open(a)) if q['m']=='beacon_mark'}      # 二つ目に uki_json.py の出力を渡すと、まだ浮いている竿だけを地面へ
    sys.path[:0]=[C+'/tools',C+'/tools/fill']; sys.argv=['x']; import importlib.util; sp=importlib.util.spec_from_file_location('fill',C+'/tools/fill.py'); F=importlib.util.module_from_spec(sp); sys.modules['fill']=F; sp.loader.exec_module(F); W=F.World(C+'/game',False); F.ground_all(W.h,W.path)
    for r in R:
        f=f'{C}/design/regions/{r}_ume.json'; J=json.load(open(f)); n=0
        for s in J['sites']:
            y0=W.H(s['x'],s['z']); H=lambda x,z:float(W.H(s['x']+x,s['z']+z))
            n+=tatenaosu(s.get('build') or [],s.get('life') or [],lambda b:y0+b['y'] if 'y' in b else H(b['x'],b['z']),lambda b,v:b.update(y=round(float(v-y0),2)),H,{i for i in range(len(s.get('build') or [])) if (s['id'],i) in U}) if not U or any(q[0]==s['id'] for q in U) else 0
        json.dump(J,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f); print(r,'立て直した竿',n)
