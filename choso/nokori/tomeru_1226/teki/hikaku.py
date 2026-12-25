import json,sys,os
def L(v):
    B={}
    for i in range(4):
        p=f'r_{v}{i}.json'
        if os.path.exists(p): B.update(json.load(open(p)))
    return B
a,b=L('a'),L('b'); K=[k for k in a if k in b] if len(sys.argv)<2 else list((a if sys.argv[1]=='a' else b))
for n,B in(('今',a),('直した版',b)):
    X=[B[k] for k in K if k in B]
    if not X: continue
    N=len(X); 
    for th in(10,16): 
        c=[sum(e[3]>=.985 and e[4]>=th and e[2]<=150 for e in x['L']) for x in X]; print(n,f'{th}点',f"一人以上 {sum(q>0 for q in c)}/{N} {100*sum(q>0 for q in c)/N:.0f}%",'三人以上',sum(q>=3 for q in c),'中央',sorted(c)[N//2])
    m=sorted(x['ms'] for x in X); print('  一コマ 中央',m[N//2],'90%',m[int(N*.9)],'見えた体(64m先) 中央',sorted(sum(e[2]>64 for e in x['L']) for x in X)[N//2],'遠い人の分',sorted(x.get('toi') or 0 for x in X)[N//2],max(x.get('toi') or 0 for x in X))
