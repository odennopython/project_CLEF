import re,collections,sys
for f in sys.argv[1:]:
    D=collections.defaultdict(list)
    for l in open(f):
        m=re.match(r'(\S+) (\S+) 気づいてから (\d+)秒 顔が出るまで (\S+) 被弾 (\d+)',l)
        if m: D[m[1]].append((m[2],int(m[3]),int(m[5])))
    for k,L in D.items():
        w=sorted(x[1] for x in L if x[0] in('葬った','倒した')); print(f.split('/')[-1],k,len(L),'回 葬',sum(x[0]=='葬った' for x in L),'倒',sum(x[0]=='倒した' for x in L),'負',sum(x[0]=='負け' for x in L),'切れ',sum(x[0]=='時間切れ' for x in L),'勝つ秒',w[:1],w[len(w)//2:len(w)//2+1],w[-1:],'被弾',round(sum(x[2] for x in L)/len(L),1))
