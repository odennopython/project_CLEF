#!/usr/bin/env python3
"""品の多い場面から、品の無い場面へ、武器と護符を一つずつ移す（数は増やさない）。書き置きと残響は、その場面の話なので動かさない。
  python tools/fill/kubaru.py <design/regions の道> [地方…]       この後に miseba.mjs を回して、見える面へ置き直す
・出す場面：品が二つ以上（一つは必ず残す）。合格した場面（_k数字）からは出さない　・もらう場面：品が無く、敵か物がある埋め草。道しるべ（_michi_）は除く
・もらう順：一番近い品から遠い所から。32m 以内に品がある所へは入れない　・段の差は1まで、800m 以内の一番近い所から"""
import sys,os,json,glob,math,collections; import numpy as np
def main(D,regs):
    J={f:json.load(open(f)) for f in sorted(glob.glob(D+'/*.json'))}; J={f:j for f,j in J.items() if isinstance(j,dict)}; IT=[[s['x']+i['x'],s['z']+i['z']] for j in J.values() for s in j.get('sites',[]) for i in s.get('items') or []]; pin=lambda s:(lambda t:t[:1]=='k' and t[1:].isdigit())(s['id'].rsplit('_',1)[-1])
    for r in regs:
        S=[s for f,j in J.items() if os.path.basename(f).startswith(r+'_') and f.endswith('_ume.json') and '_michi_' not in f or os.path.basename(f)==r+'_ume.json' for s in j['sites'] if not pin(s)]; G=[s for s in S if sum(i['kind'] in('weapon','charm') for i in s.get('items') or []) and len(s['items'])>=2]; R=[s for s in S if not s.get('items') and (s.get('foes') or s.get('build'))]; n=0; dd=[]
        while R:
            A=np.array(IT); d=[float(np.min(np.hypot(A[:,0]-s['x'],A[:,1]-s['z']))) for s in R]; k=int(np.argmax(d)); s=R.pop(k)
            if d[k]<32: break
            g=[q for q in G if abs(q['level']-s['level'])<=1 and math.hypot(q['x']-s['x'],q['z']-s['z'])<800 and len(q['items'])>=2 and any(i['kind'] in('weapon','charm') for i in q['items'])]
            if not g: continue
            q=min(g,key=lambda q:math.hypot(q['x']-s['x'],q['z']-s['z'])-60*(len(q['items'])-2)); i=[i for i in q['items'] if i['kind'] in('weapon','charm')][-1]; IT.remove([q['x']+i['x'],q['z']+i['z']]); q['items']=[o for o in q['items'] if o is not i]; i.pop('y',None); b=max(s.get('build') or [dict(x=0,z=0,s=0)],key=lambda b:b.get('s',1)); a=math.atan2(-b.get('x',0),-b.get('z',0)); i['x']=round(b.get('x',0)+1.6*math.sin(a),2); i['z']=round(b.get('z',0)+1.6*math.cos(a),2); s['items']=[i]; IT.append([s['x']+i['x'],s['z']+i['z']]); n+=1; dd.append(math.hypot(q['x']-s['x'],q['z']-s['z']))
        print(r,'移した品',n,'元の場面からの道のり（真ん中）',round(float(np.median(dd))) if dd else 0,'m')
    for f,j in J.items():
        if json.dumps(j)!=json.dumps(json.load(open(f))): json.dump(j,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
if __name__=='__main__': main(sys.argv[1],[a for a in sys.argv[2:]] or ['shio','ashi','oto','kuro','sake','shimo'])
