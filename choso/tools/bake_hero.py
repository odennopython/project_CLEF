"""主役の人物を造る：人体の下地（Blender Studio Human Base Meshes, CC0）に、部品ごとに組んだ装束を着せ、
高密度の形を焼き、写真素材（Poly Haven, CC0）で質感を重ねて書き出す。
  準備: CHOSO_HERO=<作業置き場> python hero/extract.py <human_base_meshes_bundle.blend> ; python hero/heat.py ; python hero/scans.py
  実行: CHOSO_HERO=<作業置き場> python bake_hero.py player|soldier|boss [--tex 2048] [--aa 2] [--out DIR] [--geo 形だけ] [--pass j 光線をj番目のずらしで焼くだけ] [--mats 保存した形と焼きから質感と書き出し]
  記憶を抑えるため、--geo → --pass 0 → --pass 1 → --mats を別々の処理で順に動かす。--gb（既定4）を超えたら自分で止まる
出力は char.js の並び（bin / json / color・orm・normal の webp）と、遠景用 _l1 _l2。"""
import sys, os, time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'hero'))
import importlib, pickle, bpy, threading
from tex import *
def guard(gb):
    pk=[0]
    def f():
        while 1:
            r=int(open('/proc/self/statm').read().split()[1])*4096/1e9; pk[0]=max(pk[0],r)
            if r>gb: print(f'記憶が上限 {gb}GB を超えたので止める（{r:.1f}GB）',flush=True); os._exit(9)
            time.sleep(.2)
    threading.Thread(target=f,daemon=True).start(); return pk
def main():
    a=sys.argv[1:]; opt=lambda k,d:a[a.index(k)+1] if k in a else d
    name=a[0]; T=0; AA=int(opt('--aa','2')); mem=guard(float(opt('--gb','4'))); OUT=opt('--out',H+'/out'); os.makedirs(OUT,exist_ok=True); t0=time.time(); pk=H+f'/c/kit_{name}.pkl'
    bpy.ops.wm.read_factory_settings(use_empty=True); mod=importlib.import_module(name); T=int(opt('--tex',getattr(mod,'TEX',2048))); PK=getattr(mod,'PACK',False)
    if ('--mats' in a or '--pass' in a) and os.path.exists(pk): K=pickle.load(open(pk,'rb'))
    else:
        K=mod.make(); [d.pop('P',None) for d in K.p]; bad=[d['name'] for d in K.p if not np.isfinite(d['hv']).all() or not np.isfinite(d['lv']).all()]
        if bad: raise SystemExit(f'数が壊れた部品 {bad}')
        fk=[]
        for d in K.p:
            if callable(d['w']): d['lw']=d['w'](d['lv']); d['w']={'hips':1.}
            d['hv']=d['hv'].astype(np.float32); d['hq']=d['hq'].astype(np.int32)
        pickle.dump(K,open(pk,'wb'))
    n=sum(tris(K).values()); VR=getattr(mod,'VAR',None); VR and print({n2:sum(tris(K,v).values()) for v,n2 in VR.items()}); print(name,'部品',len(K.p),'三角形',n,'高密度',sum(len(d['hq']) for d in K.p),round(time.time()-t0,1),flush=True)
    say=lambda k:print(k,'最大メモリ %.2fGB'%mem[0],round(time.time()-t0,1),flush=True)
    if '--geo' in a: return say('形')
    old=lambda j:not os.path.exists(bakef(name,T,j)) or os.path.getmtime(bakef(name,T,j))<os.path.getmtime(pk)
    get=lambda j:bake(K,name,T,force=old(j),j=j,ao=None if j==0 else np.load(bakef(name,T,0))['ao'])
    if '--pass' in a: get(int(opt('--pass','0'))); return say('光線')
    R=get(0); VR=getattr(mod,'VAR',None)
    if VR: [export(K,R,n2,OUT,var=v,tex=name,pack=PK) for v,n2 in VR.items()]
    else: export(K,R,name,OUT,pack=PK)
    acc=None
    for j in range(AA): # ずらして焼いた組を一つずつ重ね、平均する（粗さは二乗で）
        if j: R=get(j)
        x=list(compose(K,R,getattr(K,'cfg',None) or mod.CFG,T)); x[1][...,1]**=2; del R; acc=x if acc is None else [p+q for p,q in zip(acc,x)]; del x
    col,orm,nr=[x/AA for x in acc]; orm[...,1]=np.sqrt(orm[...,1]); by=save(col,orm,nr,f'{OUT}/{name}',min(T,2048),**(dict(Q=(80,76,84)) if PK is True else {})); print(name,'質感',by,'byte'); say('書き出し')
if __name__=='__main__': main()
