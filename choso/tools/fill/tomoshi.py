#!/usr/bin/env python3
"""灯持ち（kaname:akari）を付け直す。立ち所は tomoshi.mjs が本編の地形と当たりで選んだ候補から。敵は増やさない。shirushi.py（旗）と tachi.mjs の後、焼く前に回す。
  python tools/fill/tomoshi.py hazusu <design/regions の道> [元の regions の道]      今の灯持ちを全部外す（元を渡すと、外した灯の光を元の場面から戻す）
  python tools/fill/tomoshi.py tsukeru <design/regions の道> <候補.json>… [--max 10] [--tameshi 結果.json]    間 150m 以上（旗とも）で付ける
  python tools/fill/tomoshi.py atarashii <design/regions の道> <候補.json> <地方> [--max 7]    人の居ない所へ三人の灯の番を組む
順：hazusu → node tomoshi.mjs（SOLO=1 で、二人以下の所へ人を呼ぶ事も試す）→ tsukeru。選んだ所の始まりと道は <道>/../tomoshi.json に残す（実演と審査の用）"""
import sys,os,json,glob,math,collections
def save(f,J): json.dump(J,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
def hazusu(D,moto=None):
    n=0
    for f in sorted(glob.glob(D+'/*_ume.json')):
        J=json.load(open(f)); c=0; A={s['id']:s for s in json.load(open(moto+'/'+os.path.basename(f)))['sites']} if moto else {}
        for s in J['sites']:
            for e in s.get('foes') or []:
                if e.get('kaname')=='akari':
                    del e['kaname']; c+=1; o=A.get(s['id'],{}).get('lights') or []
                    if len(o)>len(s.get('lights') or []): s['lights']=o
        if c: save(f,J); n+=c
    print('外した灯',n)
def tsukeru(D,files,mx,bad):
    J={f:json.load(open(D+'/'+f)) for f in os.listdir(D) if f.endswith('_ume.json')}; S={(f,s['id']):s for f,j in J.items() for s in j['sites']}; M=[(s['x']+e['x'],s['z']+e['z']) for s in S.values() for e in s.get('foes') or [] if e.get('kaname')]; L=[o for f in files for o in json.load(open(f))]; used=set(); out=[]; c=collections.Counter(); rem=[]
    # 元から三人の組を先に、次に道へ着く所、よく見える所
    for o in sorted(L,key=lambda o:(o['yobi'],-o['road'],-min(o['see'],40),o['len'])):
        k=[(o['f'],o['s'],o['n'])]+[(q['f'],q['s'],q['n']) for q in o['call']]
        if c[o['reg']]>=mx or o['s']+'/'+str(round(o['x'])) in bad or any(q['at'] is None for q in o['call']) or used&set(k) or any(math.hypot(o['x']-a,o['z']-b)<150 for a,b in M): continue
        used|=set(k); c[o['reg']]+=1; M.append((o['x'],o['z'])); t=S[tuple(o['to'])]
        for i,(q,(x,z)) in enumerate(zip(k,[(o['x'],o['z'])]+[q['at'] for q in o['call']])):
            e=S[q[:2]]['foes'][q[2]]
            if S[q[:2]] is not t: rem.append((q[:2],e)); t['foes'].append(e)
            e.update(x=round(x-t['x'],2),z=round(z-t['z'],2),a=o['a'] if i==0 else round(math.atan2(o['A'][0]-x,o['A'][1]-z),2)); e.pop('job',None); e.pop('pose',None)
            if i==0: e['kaname']='akari'; e['role']='灯を掲げて道を照らす番。灯が落ちると、周りの仲間が乱れる'
            else: e['role']='灯の番の相棒。灯の届く所だけを見ている'
        if t.get('lights'):      # 地面を照らす灯は、持ち手の分を空ける
            t['lights']=[l for l in t['lights'] if math.hypot(t['x']+l['x']-o['x'],t['z']+l['z']-o['z'])>=7]
        out.append(dict(o,site=o['to'][1]))
    for k,e in rem: S[k]['foes']=[q for q in S[k]['foes'] if q is not e]
    for f,j in J.items():
        if json.dumps(j)!=json.dumps(json.load(open(D+'/'+f))): save(D+'/'+f,j)
    json.dump(out,open(os.path.dirname(D.rstrip('/'))+'/tomoshi.json','w'),ensure_ascii=False); print('付けた灯',dict(c),'呼んだ人',sum(o['yobi'] for o in out),'道へ着く',sum(o['road'] for o in out))
KUMI=[('橇を下ろした灯の番','sledge',[('firepan',-1.6,1.8),('stool_pair',1.9,1.6),('sack_stack',2.6,-1.2)]),('幕の前の灯の番','tent',[('campfire',0,2.6),('stool_pair',1.7,3.),('pack',-1.9,1.6)]),('石を積む灯の番','cairn',[('stone_row',1.9,.9),('stool_pair',-1.6,1.4),('firewood',2.4,-1.4)]),('道を塞ぐ灯の番','barricade',[('barricade',3.6,1.2),('firepan',-2.4,.6),('crates',1.,-2.4)]),('棺を待つ灯の番','bier',[('coffin',1.8,.6),('candles',-1.3,1.2),('stool_pair',.4,2.6)]),('風見の下の灯の番','wind_mark_b',[('rope_coil',1.3,.7),('stool_pair',-1.7,1.5),('trunk',2.2,-1.)]),('網小屋の灯の番','net_rack',[('net_mend',1.9,1.1),('creels',-1.8,.9),('stool_pair',.5,2.4)])]
def atarashii(D,f,r,mx,bad):
    """人の居ない所へ、三人の灯の番を新しく組む（ATARA=2 で tomoshi.mjs を回した候補）。敵は、同じ土地の混んだ場面（三人以上・印なし）から呼ぶ。同じ顔ぶれの場面は作らない"""
    import numpy as np
    J={g:json.load(open(D+'/'+g)) for g in sorted(os.listdir(D)) if g.endswith('_ume.json') and '_tomo_' not in g}; pin=lambda s:(lambda t:t[:1]=='k' and t[1:].isdigit())(s['id'].rsplit('_',1)[-1]); S=[s for g,j in J.items() if g.startswith(r+'_') and '_michi_' not in g for s in j['sites'] if not pin(s)]; P=np.array([(s['x']+e['x'],s['z']+e['z']) for j in J.values() for s in j['sites'] for e in s.get('foes') or []]); M=[(s['x']+e['x'],s['z']+e['z']) for j in J.values() for s in j['sites'] for e in s.get('foes') or [] if e.get('kaname')]; T=[]; out=[]; log=[]
    def yobu(k,n0=3,alt=0):
        c=[(int((np.hypot(P[:,0]-s['x'],P[:,1]-s['z'])<75).sum()),s['id'],e,s) for s in S for e in s.get('foes') or [] if (e['k'] in('axe','spear','elite','resident','knight') if alt else e['k']==k) and len(s['foes'])>=n0 and not any(q in e for q in('y','perch','tide','name','who','named','room','path','kaname')) and not (isinstance(e.get('job'),dict) and e['job']['k'] in('march','haul')) and not any(q.get('kaname') for q in s['foes'])]
        if not c: return yobu(k,2,alt) if n0>2 else yobu(k,3,1)      # その顔が居なければ、ほかの人の兵を
        n,i,e,s=max(c,key=lambda t:t[:2]); s['foes'].remove(e); log.append(f"{e['k']}←{i}({n})"); return e['k']
    for o in sorted(json.load(open(f)),key=lambda o:(-o['road'],-min(o['see'],40))):
        if o['reg']!=r or len(out)>=mx or o['s'] in bad or any(math.hypot(o['x']-a,o['z']-b)<150 for a,b in M): continue
        x,z=o['x'],o['z']; q0=o['from']; w=math.atan2(q0[0]-x,q0[1]-z) if math.hypot(q0[0]-x,q0[1]-z)>1 else o['a']+math.pi; sc,m,B=KUMI[len(out)%len(KUMI)]; ro=lambda a,b:(round(a*math.cos(w)+b*math.sin(w)+4.6*math.sin(w),2),round(-a*math.sin(w)+b*math.cos(w)+4.6*math.cos(w),2)); M.append((x,z)); bl=[dict(m=k,x=ro(a,b)[0],z=ro(a,b)[1],a=round((w+a)%6.283,3),s=1.) for k,a,b in [(m,0,0)]+B]
        out.append(dict(id=f'tomo_{r}_{len(out)}',kind='fill',sc=sc,x=round(x,2),z=round(z,2),r=10,level=min(S,key=lambda s:math.hypot(s['x']-x,s['z']-z))['level'],build=bl,foes=[dict(k=yobu('axe'),x=0,z=0,a=o['a'],kaname='akari',role='灯を掲げて道を照らす番。灯が落ちると、周りの仲間が乱れる'),dict(k=yobu('spear'),x=ro(3.1,-1.2)[0],z=ro(3.1,-1.2)[1],a=round((o['a']+.6)%6.283,2),role='灯の番の相棒。灯の届く所だけを見ている'),dict(k=yobu('resident'),x=ro(-2.7,3.2)[0],z=ro(-2.7,3.2)[1],a=round((o['a']+2.6)%6.283,2),role='火と荷の番。道には背を向けている')],items=[],life=[],nushi=[m])); T.append(dict(o,site=out[-1]['id']))
    save(D+f'/{r}_tomo_ume.json',dict(id=r,fill=1,note='tools/fill/tomoshi.py atarashii が書く。手で直さない',ground=[],sites=out)); [save(D+'/'+g,j) for g,j in J.items() if json.dumps(j)!=json.dumps(json.load(open(D+'/'+g)))]; json.dump(T,open(os.path.dirname(D.rstrip('/'))+'/tomoshi.json','w'),ensure_ascii=False); print('新しい灯の番',len(out),log)
if __name__=='__main__':
    A=sys.argv[1:]; g=lambda k,d:next((b for a,b in zip(A,A[1:]) if a==k),d)
    if A[0]=='atarashii': atarashii(A[1],A[2],A[3],int(g('--max',7)),set(json.load(open(g('--tameshi',None)))) if g('--tameshi',None) else set())
    elif A[0]=='hazusu': hazusu(A[1],A[2] if len(A)>2 else None)
    else: tsukeru(A[1],[a for a in A[2:] if a.endswith('.json') and a!=g('--tameshi','')],int(g('--max',10)),set(json.load(open(g('--tameshi',None)))) if g('--tameshi',None) else set())
