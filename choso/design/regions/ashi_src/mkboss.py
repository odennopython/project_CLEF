import json,re
from natives import NAT
OUT=json.load(open('sites_boss.json')) if __import__('os').path.exists('sites_boss.json') else {}
TY={'strike':'叩き','sweep':'薙ぎ','thrust':'突き','grab':'掴み','shot':'飛び道具','area':'帯・面','ring':'輪','bite':'噛み','call':'呼び'}
B=[]; c=None
for l in open('boss.txt'):
    l=l.rstrip('\n')
    if not l: continue
    if l[0]=='@':
        i,n,b,s,sil,ask=l[1:].split('|'); c=dict(id='boss_ashi_'+i,name=n,site=OUT.get('boss_ashi_'+i),unique=True,body=b,size=float(s),silhouette=sil,asks=ask,attacks=[]); B.append(c); continue
    k,v=l[0],l[2:]
    if k=='S': q=v.split('|'); c['signature']=dict(name=q[0],verb=q[1],desc=q[2],answer=q[3])
    elif k=='a':
        q=v.split('|'); a=dict(name=q[0],type=q[1],wind=float(q[2]),aim=float(q[3]),act=float(q[4]),rec=float(q[5]),dmg=int(q[6]),shape=q[7],tell=q[8],answer=q[9]); fl=q[10] if len(q)>10 else ''
        if 'c' in fl: a['chain']=True
        if 'b' in fl: a['rec']=max(a['rec'],2.1)
        if a['dmg']>=36 and not a.get('chain'): a['rec']=max(a['rec'],2.1)
        a['track_end']=round(a['wind']-a['aim'],2); c['attacks'].append(a)
    else: c[{'2':'phase2','A':'arena','T':'tide','W':'window','P':'prelude','O':'story'}.get(k,'drops')]=v.split('・') if k=='D' else v
VERB='chase trade hide bind build break tide count sound carry split climb feed mirror light rhythm weight mercy'.split()
for b in B:
    assert b['signature']['verb'] in VERB,b['id']; assert 6<=len(b['attacks'])<=8,b['id']; assert all(k in b for k in('phase2','arena','tide','window','prelude','story','drops')),b['id']
d=dict(region='ashi',note='主の書式は design/bosses/_system.json。wind=初手の溜め（秒）、aim=追尾の終わりから判定まで、track_end=追尾の終わる時刻、act=判定の長さ、rec=隙、shape=判定の形。native_foes は図鑑（design/bestiary.json）に無い葦の固有種の提案',bosses=B,native_foes=NAT)
json.dump(d,open('/home/user/project_CLEF/choso/design/bosses/ashi.json','w'),ensure_ascii=False,indent=1); print(len(B),'体')
from collections import Counter; print(Counter(b['body'] for b in B),len(set(b['signature']['verb'] for b in B)))
