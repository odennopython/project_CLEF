import json,sys,collections
def rows(fs):
    R=[];S=[]
    for f in fs:
        J=json.load(open(f));R+=J['REC'];S+=J['SL']
    return R,S
def tab(R,key):
    G=collections.OrderedDict()
    for r in R: G.setdefault(key(r),[]).append(r)
    print('区分\t秒\t半分以上隠れる%\t(地形)\t(置物)\t(敵)\t全部隠れる%\t体の半分が画の外%\t目まで中央m\t2m未満%')
    for k,L in G.items():
        n=len(L);h=lambda f:round(100*sum(1 for r in L if f(r))/n,1);D=sorted(r[7] for r in L)
        print(k,n/10,h(lambda r:r[3]+r[4]+r[5]>=5),h(lambda r:r[3]>=5),h(lambda r:r[4]>=5),h(lambda r:r[5]>=5),h(lambda r:r[3]+r[4]+r[5]+r[6]>=9),h(lambda r:r[6]>=5),D[n//2],h(lambda r:r[7]<2),sep='\t')
R,S=rows(['s_h7.json','s_h21.json']);tab(R,lambda r:(r[0],'登り中' if r[2] else '注視' if r[1] else '歩き'))
print();O,SO=rows(['s_o.json']);
def kyori(r): d=r[12]; return 'オルドレク '+('0' if d==0 else '3m未満' if d<3 else '3〜5m' if d<5 else '5m以上')
tab(O,kyori);tab(O,lambda r:'オルドレク 全部')
print('\n足の滑り');G=collections.OrderedDict()
for s in S+SO: G.setdefault((s[1]),[]).append(s)
for k,L in sorted(G.items(),key=lambda q:-sum(1 for s in q[1] if s[2]>30)):
    M=sorted(s[2] for s in L);n=len(M);print(k,n,'中央',M[n//2],'9割',M[int(n*.9)],'最大',M[-1],'30mm超',sum(m>30 for m in M),'埋まり50mm超',sum(s[3]>50 for s in L))
