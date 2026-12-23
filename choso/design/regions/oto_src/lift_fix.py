"""王都の丘を持ち上げた時（world.json の oto_lift）、拠点の置き物の高さ y（拠点の地面からの差）が、持ち上げる前の差のまま残っていた。
そのため、拠点の芯と別の段に在る物が、段の伸びた分だけ浮くか埋まる。ここで、その場の地面からの高さが元の設計どおりになるよう、y を直す。
  python lift_fix.py            数だけ見る
  python lift_fix.py --write    oto.json を書き換える（二度当てない印 lifted を拠点に付ける。前の版は build/oto_mae_lift.json）"""
import json,sys,os,math,collections,shutil; import numpy as np
C=os.path.abspath(os.path.dirname(__file__)+'/../../..'); P=C+'/design/regions/oto.json'; J=json.load(open(P))
KN=np.array(json.load(open(C+'/design/world.json'))['oto_lift'],float); lift=lambda v:float(np.interp(v,KN[:,0],KN[:,1])); inv=lambda v:float(np.interp(v,KN[:,1],KN[:,0]))
h=np.load(C+'/build/world.npz')['h']
def H(x,z):
    u,v=(x+2560)/2,(z+2560)/2; i,j=int(u),int(v); f,g=u-i,v-j; A,B,D_,E=h[j,i],h[j,i+1],h[j+1,i],h[j+1,i+1]; return float(A+(B-A)*f+(D_-A)*g if f+g<1 else E+(D_-E)*(1-f)+(B-E)*(1-g))
KEYS=('build','foes','items','gates','lights','life','mech')
def near(s,q):
    """その物の下の地面：拠点が載る面の差。芯だけでなく 1.5m 四方で、一番多い高さ"""
    return H(s['x']+q.get('x',0),s['z']+q.get('z',0))
if __name__=='__main__':
    st=collections.Counter(); big=collections.Counter(); mv=[]
    for s in J['sites']:
        if math.hypot(s['x'],s['z'])>880: continue
        y0=H(s['x'],s['z']); r0=inv(y0); V=collections.defaultdict(list)
        for k in KEYS:
            for q in s.get(k) or []:
                if not isinstance(q,dict) or q.get('y') is None: continue
                g=near(s,q); d=(g-y0)-(inv(g)-r0); now=y0+q['y']-g; raw=r0+q['y']-inv(g); V[q.get('v') or id(q)].append((k,q,d,now,raw))
        for v,L in V.items():
            d=float(np.median([a[2] for a in L]))
            for k,q,d1,now,raw in L:
                st[(k,'今 地に着く',abs(now)<.35)]+=1; st[(k,'直すと着く',abs(raw)<.35)]+=1
                if abs(d)>.05: mv.append((s['id'],k,q,round(d,2),round(now,1),round(raw,1)))
    for k,v in sorted(st.items(),key=str): print(k,v)
    print('動く物',len(mv),'1m超',sum(abs(m[3])>1 for m in mv),collections.Counter(m[0] for m in mv if abs(m[3])>1).most_common(25))
    print('今は着いているのに離れる物',[ (m[0],m[1],m[2].get('m') or m[2].get('k'),m[3:]) for m in mv if abs(m[4])<.35 and abs(m[5])>.8][:20],sum(abs(m[4])<.35 and abs(m[5])>.8 for m in mv))
    if '--write' in sys.argv:
        assert not J.get('lifted'),'もう直してある'
        n=0; shutil.copy(P,C+'/build/oto_mae_lift.json')
        for i,k,q,d,now,raw in mv:
            if abs(now)<.35 and abs(raw)>.8: continue
            q['y']=round(q['y']+d,2); n+=1
        J['lifted']=1; json.dump(J,open(P+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(P+'.t',P); print('書いた',n)
