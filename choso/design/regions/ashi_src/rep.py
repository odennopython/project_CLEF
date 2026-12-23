import json,collections
d=json.load(open('root/build/audit.json')); ex={}
for f in d['findings']:
    if f['region'] not in('ashi',None): continue
    ex.setdefault((f['severity'],f['check']),[]).append(f)
for k,v in sorted(ex.items(),key=lambda x:(['止める','高','中','低'].index(x[0][0]),-len(x[1]))): print(k,len(v),'|',' ; '.join(f"{(e['site'] or '').replace('ashi_','')}:{str(e['value'])[:70]}{e.get('at','')}" for e in v[:14]))
print([l for l in open('root/build/audit.md') if l.startswith('| 葦の沈み森 | **')][0])
