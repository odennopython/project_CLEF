import collections,statistics as S
D=collections.defaultdict(list)
for l in open('/home/user/w/c9.txt'):
    q=l.split()
    if len(q)>8:D[q[0],q[1]].append((int(q[2]),int(q[5])))
for k,v in D.items():print(*k,'5秒',[a for a,_ in v],'中央',S.median([a for a,_ in v]),'最長',[b for _,b in v])
