import json,math,statistics as st
F='/tmp/claude-0/s/678062605581/scratchpad/foes/tooku/'; B={}
for i in (0,1): B.update(json.load(open(F+f'k{i}.json')))
K=1180/(2*math.tan(math.radians(25)))
CR=None
TH=10
def far(k,j): return 130 if j in('hammer','dig','chop') else 64
def mov(L,th=TH,big=0,job=0,lim=None,ray=.985):
    n=0
    for k,j,D,v,m,s,w,sl in L:
        if ray and v<ray: continue
        if D>(lim or far(k,j)): continue
        if m<0: continue
        a=m
        if big and s>=3: a=max(a,1.4)
        if job and j: a=max(a,1.2)
        if a*K/max(D,3)>=th or w>3: n+=1
    return n
def rate(**q): 
    c=[mov(b['L'],**q) for b in B.values()]; return sum(x>0 for x in c),st.median(c),sum(x>=3 for x in c)
if __name__=='__main__':
    print('鐘',len(B),'未測定の敵',sum(1 for b in B.values() for e in b['L'] if e[4]<0),'/',sum(len(b['L']) for b in B.values()),'tiles',min(b['tiles'] for b in B.values()))
    for th in(10,16):
        print('しきい',th); 
        for n,q in {'今(64m)':{},'今・遮りなし':dict(ray=0),'100mまで描く':dict(lim=100),'150mまで描く':dict(lim=150),'+①大きい':dict(lim=150,big=1),'+②仕事':dict(lim=150,job=1),'+①②':dict(lim=150,big=1,job=1),'①②だけ(64m)':dict(big=1,job=1)}.items(): r=rate(th=th,**q); print(f'  {n:14} 一人以上 {r[0]}/140 {r[0]/1.4:.0f}%  中央 {r[1]}  三人以上 {r[2]}')
    A=[sum(1 for e in b['L']) for b in B.values()]; Q=[sum(1 for e in b['L'] if 64<e[2]<=150) for b in B.values()]; V=[sum(1 for e in b['L'] if 64<e[2]<=150 and e[3]>=.985) for b in B.values()]
    for n,a in(('150m内の敵',A),('64〜150m',Q),('うち見える',V)): a=sorted(a); print(n,'中央',a[70],'90%',a[126],'最大',a[-1])
    bad=[(b['name'],b['region'],sum(e[3]>=.985 for e in b['L']),len(b['L'])) for b in B.values() if mov(b['L'],lim=150,big=1,job=1)==0]; print('①②の後も居ない',len(bad),bad)
