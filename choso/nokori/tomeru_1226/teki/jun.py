from matome import *
G=['chop','dig','cairn','watch','loot','haul','net']
def ok(L,jobs=(),big=0,lim=150,wh=0,th=10):
    n=0; vis=0
    for k,j,D,v,m,s,w,sl in L:
        if v<.985 or D>150: continue
        vis+=1
        if D>(lim or far(k,j)) or m<0: continue
        a=max(m,1.4 if big and s>=3 and not sl else 0,1.2 if j in jobs else 0)
        if a*K/max(D,3)>=th or w>3: n+=1
    return n,vis
def R(**q): c=[ok(b['L'],**q)[0] for b in B.values()]; return f"{sum(x>0 for x in c)}/140 {sum(x>0 for x in c)/1.4:.0f}%  三人以上 {sum(x>=3 for x in c)}  中央 {sorted(c)[70]}"
print('今',R(lim=None)); print('A 150mまで',R()); print('A+①',R(big=1))
J=[]; 
for _ in G:
    best=max((g for g in G if g not in J),key=lambda g:(sum(ok(b['L'],J+[g],1)[0]>0 for b in B.values()),sum(ok(b['L'],J+[g],1)[0] for b in B.values()))); J.append(best); print(' +②',best,R(jobs=J,big=1))
print('①無し②全部',R(jobs=J)); print('①②だけ、64mのまま',R(jobs=J,big=1,lim=None))
bad=[b for b in B.values() if ok(b['L'],J,1)[0]==0]; print('残り',len(bad),'見える敵が居る',sum(ok(b['L'],J,1)[1]>0 for b in bad),'一人も見えない',[b['name'] for b in bad if ok(b['L'],J,1)[1]==0])
bA=[b for b in B.values() if ok(b['L'])[0]==0]; print('Aだけの後に③で直すなら',len(bA),'うち見える敵が居る',sum(ok(b['L'])[1]>0 for b in bA))
print('16点: 今',R(lim=None,th=16),'A',R(th=16),'全部',R(jobs=J,big=1,th=16))
un={}
for b in B.values():
    for e in b['L']:
        if e[4]<0 and e[3]>=.985: un[e[0]]=un.get(e[0],0)+1
print('測れていないが見える',sum(un.values()),sorted(un.items(),key=lambda q:-q[1])[:14])
