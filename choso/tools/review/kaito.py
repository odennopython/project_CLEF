#!/usr/bin/env python3
"""目隠しの答えを開く：python tools/review/kaito.py <置き場> <今の便> <版> [--kaku]
1. 見分ける力：わざと悪くした画の、悪くした印が、同じ場所の元の画より低いか。8割に届かない採点は捨てる（docs/29 甘さの検査）
2. 前の版との差：下がった所は「戻せ」の候補として挙げる
3. --kaku で docs/stage/saiten_<便>.json と sekai_<便>.json を書く（欠陥は前の便から引き継ぎ、状態は審査役が手で直す）"""
import json,sys,os,datetime
d,b,ver=sys.argv[1:4]; b=int(b); H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/stage/'); K=json.load(open(d.rstrip('/')+'_kagi.json')); A=json.load(open(d+'/答え.json')); M={'地面を貼る':['C1','C6'],'光を平らに':['C5'],'霞を消す':['C4','C5'],'引き伸ばす':['C6']}
g=lambda n:{k:v for k,v in (A.get(n,{}).get('点') or {}).items() if isinstance(v,(int,float))}; av=lambda x:sum(x.values())/len(x) if x else None
now={v[0]:n for n,v in K.items() if v[1]=='今' and not n.startswith('連')}; hit=[]; P=[]
for n,(i,t,k) in K.items():
    if t=='悪': a,c=g(n),g(now[i]); ok=any(m in a and m in c and a[m]<c[m] for m in M[k]) or bool(A.get(n,{}).get('悪くした画だと思うか')); hit.append(ok); print('悪',n,i,k,'見抜いた' if ok else '見抜けない',{m:(a.get(m),c.get(m)) for m in M[k]})
wr=[n for n,v in K.items() if v[1]!='悪' and A.get(n,{}).get('悪くした画だと思うか')]; r=sum(hit)/len(hit) if hit else 0
print(f'見分ける力 {sum(hit)}/{len(hit)}　元の画を悪くした画と間違えた {len(wr)}枚 {[K[n][0] for n in wr]}　→ {"採点を使う" if r>=.8 else "この採点は捨てる"}'); print('答えの無い画',[n for n in K if n not in A])
OL=json.load(open(H+f'saiten_{b-1}.json')) if os.path.exists(H+f'saiten_{b-1}.json') else None
for n,(i,t,k) in K.items():
    if t=='前' and not n.startswith('連') and i in now: a,c=g(n),g(now[i]); dn=[(m,a[m],c[m]) for m in a if m in c and c[m]<a[m]]; P.append((av(c)-av(a) if a and c else 0,i,round(av(a) or 0,2),round(av(c) or 0,2),dn))
for x in sorted(P): print('前と今',x[1],x[2],'→',x[3],'下がった印',x[4],'★戻せの候補' if x[0]<=-.3 else '')
G=lambda n:A.get(n,{}).get('行きたい物') or []
for t in('今','前'):
    L=[n for n,v in K.items() if v[1]==t and not n.startswith('連')]
    if L: print(f'{t}の版 行きたい物を指せた画 {sum(bool(G(n)) for n in L)}/{len(L)}　一枚あたり {sum(len(G(n)) for n in L)/len(L):.2f}')
for n,i in sorted((n,i) for i,n in now.items()): print('指した物',i,'｜','／'.join(x.get('名','') for x in G(n)) or '無し')
if '--kaku' in sys.argv and r>=.8:
    S={'便':b,'版':ver,'時刻':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d %H:%M JST'),'採点':{},'欠陥':OL['欠陥'] if OL else [],'覚え':[f'目隠しの採点。経緯を知らない採点役。見分ける力 {sum(hit)}/{len(hit)}']}; W={'便':b,'採点':{}}; YO={}
    for i,n in now.items():
        a=A.get(n,{})
        if i[0] in '①②③④⑤⑥⑦⑧⑨': p={f'C{j}':g(n).get(f'C{j}') for j in range(1,12)}; S['採点'][i[0]]={'点':p,'根拠':{m:f'{i} {t}' for m,t in (a.get('根拠') or {}).items()}}
        elif i[0]=='予' and 'C11' in g(n): YO[i]=g(n)['C11']
        elif 'C11' in g(n): W['採点'][i]={'点':g(n)['C11'],'根拠':(a.get('根拠') or {}).get('C11',''),'平均':round(av(g(n)),2),'行きたい物':[x.get('名','') for x in G(n)]}
    for n,(i,t,k) in K.items():
        if n.startswith('連') and t=='今' and i[0] in S['採点'] and 'C9' in g(n): S['採点'][i[0]]['点']['C9']=g(n)['C9']; S['採点'][i[0]]['根拠']['C9']=i+' の連続画 '+(A[n].get('根拠') or {}).get('C9','')
    if YO: a=[v['点'] for v in W['採点'].values()]; m1,m2=sum(a)/max(1,len(a)),sum(YO.values())/len(YO); W['予備']={'点数':len(YO),'平均':round(m2,2),'決まった30点の平均':round(m1,2)}; print(f'決まった地点 {m1:.2f}（{len(a)}点）　予備の地点 {m2:.2f}（{len(YO)}点）　差 {m1-m2:+.2f}', '★決まった地点に合わせ込んだ疑い' if m1-m2>.6 else '')
    json.dump(S,open(H+f'saiten_{b}.json','w'),ensure_ascii=False,indent=1); json.dump(W,open(H+f'sekai_{b}.json','w'),ensure_ascii=False,indent=1); print('書いた',b)
