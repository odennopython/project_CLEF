"""主役の人物を造る：人体の下地（Blender Studio Human Base Meshes, CC0）に、部品ごとに組んだ装束を着せ、
高密度の形を焼き、写真素材（Poly Haven, CC0）で質感を重ねて書き出す。
  準備: CHOSO_HERO=<作業置き場> python hero/extract.py <human_base_meshes_bundle.blend> ; python hero/heat.py ; python hero/scans.py
  実行: CHOSO_HERO=<作業置き場> python bake_hero.py player|soldier|boss [--tex 4096] [--out DIR] [--mats 質感だけやり直す] [--geo 形だけ]
出力は char.js の並び（bin / json / color・orm・normal の webp）と、遠景用 _l1 _l2。"""
import sys, os, time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'hero'))
import importlib, pickle, bpy
from tex import *
def main():
    a=sys.argv[1:]; opt=lambda k,d:a[a.index(k)+1] if k in a else d
    name=a[0]; T=int(opt('--tex','4096')); OUT=opt('--out',H+'/out'); os.makedirs(OUT,exist_ok=True); t0=time.time(); pk=H+f'/c/kit_{name}.pkl'
    bpy.ops.wm.read_factory_settings(use_empty=True); mod=importlib.import_module(name)
    if '--mats' in a and os.path.exists(pk): K=pickle.load(open(pk,'rb'))
    else:
        K=mod.make(); [d.pop('P',None) for d in K.p]; bad=[d['name'] for d in K.p if not np.isfinite(d['hv']).all() or not np.isfinite(d['lv']).all()]
        if bad: raise SystemExit(f'数が壊れた部品 {bad}')
        fk=[]
        for d in K.p:
            if callable(d['w']): d['lw']=d['w'](d['lv']); d['w']={'hips':1.}
        pickle.dump(K,open(pk,'wb'))
    n=sum(tris(K).values()); print(name,'部品',len(K.p),'三角形',n,'高密度',sum(len(d['hq']) for d in K.p),round(time.time()-t0,1),flush=True)
    if '--geo' in a: return
    R=bake(K,name,T,force='--mats' not in a); info=export(K,R,name,OUT)
    col,orm,nr=compose(K,R,mod.CFG,T); by=save(col,orm,nr,f'{OUT}/{name}',min(T,2048)); print(name,'質感',by,'byte',round(time.time()-t0,1))
if __name__=='__main__': main()
