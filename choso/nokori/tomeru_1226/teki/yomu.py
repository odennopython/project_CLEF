import json,sys
O=json.load(open(sys.argv[1]))
for k,b in O.items(): print(b['name'],b['n'],b['ms'],'遠い人だけ',b.get('toi'),b.get('kazu'),'見える',len(b['L']),'64先',sum(e[2]>64 for e in b['L']),'10点',[(e[0],e[1],e[2],e[4]) for e in b['L'] if e[3]>=.985 and e[4]>=10][:6])
