"""索引（world/index.json）から、遊びに使わない設計の文を外す。設計の文は design/regions/*.json に残る。 yase.py <index.json>"""
import json,sys
f=sys.argv[1]; I=json.load(open(f)); a=len(json.dumps(I,ensure_ascii=False).encode()); n=0
for s in I['sites']:
    for k in('beats','vignettes','entry','hazards','links','hook','idea','patterns','avoids','story','est_min'): n+=s.pop(k,None) is not None
    if isinstance(s.get('tide'),dict) and all(isinstance(v,str) for v in s['tide'].values()): s.pop('tide'); n+=1
t=json.dumps(I,ensure_ascii=False,separators=(',',':')); open(f,'w').write(t); print('索引 %d → %d KB（外した欄 %d）'%(a//1024,len(t.encode())//1024,n))
